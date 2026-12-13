/**
 * ROOFTOP FLOW - the collision world.
 *
 * The player is a VERTICAL CYLINDER: feet at (x, y, z), radius r, height h - not
 * a box and not a capsule. World geometry is a list of boxes that may be
 * yaw-rotated. Because the only rotation is about Y, a vertical cylinder stays a
 * vertical cylinder when it is transformed into a box's local frame, so every
 * test below is EXACT - no conservative AABB padding anywhere:
 *
 *   world -> local:  l = Rot(-rotY) * (p - centre)
 *   local -> world:  p = Rot(rotY) * l + centre
 *
 * With the Three.js yaw convention Rot(a) = [[cos,0,sin],[0,1,0],[-sin,0,cos]]
 * (so the collider matches what Level.ts renders with `mesh.rotation.y = rotY`):
 *
 *   lx =  cos*dx - sin*dz          wx =  cos*lx + sin*lz
 *   lz =  sin*dx + cos*dz          wz = -sin*lx + cos*lz
 *
 * In local space the box is the axis-aligned rectangle [-hx,hx] x [-hz,hz] in XZ
 * plus the interval [cy-hy, cy+hy] in Y (yaw leaves Y alone), so the cylinder
 * test factors into "circle vs rectangle in XZ" AND "interval overlap in Y", and
 * a push-out computed in local XZ rotates straight back to world space.
 *
 * Three-free and DOM-free by contract (SPEC 0.6) - this module runs under Node's
 * type-stripping for the headless physics tests.
 */

import type { Brush, CollisionBox, CollisionResult, LedgeHit, WallHit } from '../core/Types.ts';

/* ------------------------------------------------------------------ *
 * Solver tuning. These describe the solver, not the game feel, which is
 * why they live here and not in Constants.ts.
 * ------------------------------------------------------------------ */

/** Uniform XZ spatial-hash cell size, metres (SPEC 3.2 asks for ~6 m). */
const CELL_SIZE = 6;
/** Cap on grid cells; the cell size doubles until a pathological level fits. */
const MAX_CELLS = 1 << 18;
/** A substep may never advance further than radius * this. */
const SUBSTEP_FRACTION = 0.5;
/** Hard cap on substeps inside one move() call. */
const MAX_SUBSTEPS = 16;
/** Depenetration sweeps per phase; inside corners need more than one. */
const DEPEN_PASSES = 4;
/**
 * Contact skin. A cylinder whose feet rest exactly on a face, or whose head just
 * touches a ceiling, must NOT count as overlapping: otherwise standing still
 * would jitter and every stand-up headroom check would fail.
 */
const SKIN = 1e-4;
/**
 * The XZ counterpart of SKIN. The horizontal phase pushes the cylinder out to
 * *exactly* radius from a face, so every other test that asks "is my footprint
 * on this box" shrinks the radius by this first. Without it, float noise at that
 * tangent decides whether the vertical phase thinks the player is standing on a
 * wall - and a 1e-17 overlap would lift them onto its top or drop them through
 * its underside.
 */
const CONTACT_SLACK = 1e-3;
/** groundBelow() also looks this far above the feet (SPEC 3.2: "y + 0.05"). */
const GROUND_PROBE_UP = 0.05;
/** probeWall(): how far outside a box's vertical span the feet may sit. */
const WALL_SPAN_TOL = 0.1;
/** probeWall(): a runnable face must reach at least this fraction of the body. */
const WALL_MIN_COVER = 0.5;
/** probeLedge(): spacing of the forward march, metres. */
const LEDGE_STEP = 0.18;
/** probeLedge(): tops within this of the first hit count as the same obstacle. */
const LEDGE_MERGE_TOL = 0.25;

/**
 * A reusable broad-phase result list. Three of these exist so that a query which
 * runs *inside* another query (move() -> overlaps(), probeLedge() -> overlaps())
 * cannot clobber the list its caller is still iterating.
 */
interface QueryBuf {
  idx: Int32Array;
  n: number;
}

function makeBuf(): QueryBuf {
  return { idx: new Int32Array(128), n: 0 };
}

/** Append one box index, growing the backing store only when it is really full. */
function pushHit(buf: QueryBuf, i: number): void {
  if (buf.n === buf.idx.length) {
    const grown = new Int32Array(buf.idx.length * 2);
    grown.set(buf.idx);
    buf.idx = grown;
  }
  buf.idx[buf.n++] = i;
}

export class CollisionWorld {
  readonly boxes: readonly CollisionBox[];

  /** World-space AABB per box, 6 floats each: minX maxX minY maxY minZ maxZ. */
  private readonly _aabb: Float64Array;

  /* Uniform XZ grid, stored CSR-style: _items[_start[c] .. _start[c+1]). */
  private readonly _cell: number;
  private readonly _originCX: number;
  private readonly _originCZ: number;
  private readonly _cols: number;
  private readonly _rows: number;
  private readonly _start: Int32Array;
  private readonly _items: Int32Array;

  /* Broad-phase scratch. Never reallocated per query. */
  private readonly _mark: Int32Array;
  private _marker: number;
  private readonly _bufMove: QueryBuf;
  private readonly _bufProbe: QueryBuf;
  private readonly _bufCheck: QueryBuf;

  /* Narrow-phase scratch (single-threaded, always read straight after the call). */
  private _pnx: number;
  private _pnz: number;
  private _pdepth: number;
  private _tEnter: number;
  private _tExit: number;
  private _sampleTop: number;

  constructor(brushes: Brush[]) {
    const boxes: CollisionBox[] = [];
    for (let i = 0; i < brushes.length; i++) {
      const br = brushes[i];
      if (br.solid === false) continue; // decoration: never collides
      const rotY = br.rotY ?? 0;
      boxes.push({
        cx: br.pos[0],
        cy: br.pos[1],
        cz: br.pos[2],
        hx: Math.abs(br.size[0]) * 0.5,
        hy: Math.abs(br.size[1]) * 0.5,
        hz: Math.abs(br.size[2]) * 0.5,
        rotY,
        cos: Math.cos(rotY),
        sin: Math.sin(rotY),
        wallrun: br.wallrun === true,
        vault: br.vault === true,
        // Index into this.boxes, so `world.boxes[id]` is always the box an id
        // refers to (groundId, WallHit.id, LedgeHit.id).
        id: boxes.length,
        tag: br.tag ?? '',
      });
    }
    this.boxes = boxes;

    const n = boxes.length;
    const aabb = new Float64Array(n * 6);
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < n; i++) {
      const b = boxes[i];
      // Rotated half-extents: the world X reach of the rotated rectangle is the
      // largest |cos*lx + sin*lz| over its corners, i.e. |cos|*hx + |sin|*hz.
      const ex = Math.abs(b.cos) * b.hx + Math.abs(b.sin) * b.hz;
      const ez = Math.abs(b.sin) * b.hx + Math.abs(b.cos) * b.hz;
      const a = i * 6;
      aabb[a] = b.cx - ex;
      aabb[a + 1] = b.cx + ex;
      aabb[a + 2] = b.cy - b.hy;
      aabb[a + 3] = b.cy + b.hy;
      aabb[a + 4] = b.cz - ez;
      aabb[a + 5] = b.cz + ez;
      if (aabb[a] < minX) minX = aabb[a];
      if (aabb[a + 1] > maxX) maxX = aabb[a + 1];
      if (aabb[a + 4] < minZ) minZ = aabb[a + 4];
      if (aabb[a + 5] > maxZ) maxZ = aabb[a + 5];
    }
    this._aabb = aabb;

    // Size the grid. A level this game's size is ~250 x 120 m -> ~900 cells; the
    // doubling loop only ever fires for absurd coordinates.
    let cell = CELL_SIZE;
    let originCX = 0;
    let originCZ = 0;
    let cols = 1;
    let rows = 1;
    if (n > 0) {
      for (;;) {
        originCX = Math.floor(minX / cell);
        originCZ = Math.floor(minZ / cell);
        cols = Math.floor(maxX / cell) - originCX + 1;
        rows = Math.floor(maxZ / cell) - originCZ + 1;
        if (cols * rows <= MAX_CELLS) break;
        cell *= 2;
      }
    }
    this._cell = cell;
    this._originCX = originCX;
    this._originCZ = originCZ;
    this._cols = cols;
    this._rows = rows;

    // CSR build: count per cell, prefix-sum, then fill.
    const cellCount = cols * rows;
    const start = new Int32Array(cellCount + 1);
    for (let i = 0; i < n; i++) {
      const a = i * 6;
      const x0 = Math.floor(aabb[a] / cell) - originCX;
      const x1 = Math.floor(aabb[a + 1] / cell) - originCX;
      const z0 = Math.floor(aabb[a + 4] / cell) - originCZ;
      const z1 = Math.floor(aabb[a + 5] / cell) - originCZ;
      for (let cz = z0; cz <= z1; cz++) {
        const row = cz * cols;
        for (let cx = x0; cx <= x1; cx++) start[row + cx + 1]++;
      }
    }
    for (let c = 0; c < cellCount; c++) start[c + 1] += start[c];
    const items = new Int32Array(start[cellCount]);
    const cursor = new Int32Array(cellCount);
    for (let i = 0; i < n; i++) {
      const a = i * 6;
      const x0 = Math.floor(aabb[a] / cell) - originCX;
      const x1 = Math.floor(aabb[a + 1] / cell) - originCX;
      const z0 = Math.floor(aabb[a + 4] / cell) - originCZ;
      const z1 = Math.floor(aabb[a + 5] / cell) - originCZ;
      for (let cz = z0; cz <= z1; cz++) {
        const row = cz * cols;
        for (let cx = x0; cx <= x1; cx++) {
          const c = row + cx;
          items[start[c] + cursor[c]] = i;
          cursor[c]++;
        }
      }
    }
    this._start = start;
    this._items = items;

    this._mark = new Int32Array(n);
    this._marker = 0;
    this._bufMove = makeBuf();
    this._bufProbe = makeBuf();
    this._bufCheck = makeBuf();

    this._pnx = 0;
    this._pnz = 0;
    this._pdepth = 0;
    this._tEnter = 0;
    this._tExit = 0;
    this._sampleTop = 0;
  }

  /** Debug/analysis helper: total solid box count. */
  get size(): number {
    return this.boxes.length;
  }

  /**
   * Move the cylinder by (dx,dy,dz) with collision response.
   *
   * Each substep runs a HORIZONTAL phase (advance x,z, then depenetrate using
   * only XZ, with a step-up for small ledges) followed by a VERTICAL phase
   * (advance y, then resolve only along Y). Splitting the axes is what stops a
   * wall from ever launching the player upwards, and what makes "landed on a top
   * face" unambiguous.
   *
   * Writes into and returns `out`.
   */
  move(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    radius: number,
    height: number,
    stepHeight: number,
    wasGrounded: boolean,
    out: CollisionResult,
  ): CollisionResult {
    let px = x;
    let py = y;
    let pz = z;
    out.grounded = false;
    out.ceiling = false;
    out.wall = false;
    out.groundId = -1;

    const boxes = this.boxes;
    if (boxes.length === 0) {
      out.x = px + dx;
      out.y = py + dy;
      out.z = pz + dz;
      return out;
    }

    // Substep sizing: no substep advances further than half the radius, so even
    // a 30 m/s player (0.25 m per 120 Hz step, 0.17 m per substep at r = 0.34)
    // cannot tunnel through a 0.3 m thick wall.
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const limit = radius * SUBSTEP_FRACTION;
    let steps = limit > 1e-6 ? Math.ceil(dist / limit) : MAX_SUBSTEPS;
    if (!(steps >= 1)) steps = 1; // also catches NaN
    if (steps > MAX_SUBSTEPS) steps = MAX_SUBSTEPS;
    const sx = dx / steps;
    const sy = dy / steps;
    const sz = dz / steps;

    // Footprint radius for the vertical phase: see CONTACT_SLACK. Resting
    // against a wall must never read as standing on it.
    const rFoot = this._bodyRadius(radius);
    const buf = this._bufMove;

    for (let step = 0; step < steps; step++) {
      /* ----------------- horizontal phase ----------------- */
      px += sx;
      pz += sz;
      for (let pass = 0; pass < DEPEN_PASSES; pass++) {
        this._gather(px - radius, px + radius, py, py + height, pz - radius, pz + radius, buf);
        let resolved = false;
        for (let k = 0; k < buf.n; k++) {
          const b = boxes[buf.idx[k]];
          if (!this._spanOverlap(b, py, height)) continue;
          const ddx = px - b.cx;
          const ddz = pz - b.cz;
          const lx = b.cos * ddx - b.sin * ddz;
          const lz = b.sin * ddx + b.cos * ddz;
          if (!this._penetrateLocal(b, lx, lz, radius)) continue;

          // Step-up first: a grounded player walks over a 0.2 m roof kerb instead
          // of being stopped dead by it. The destination has to be free, which is
          // exactly a cylinder check with the feet on the box's top face.
          const top = b.cy + b.hy;
          const rise = top - py;
          if (
            stepHeight > 0 &&
            wasGrounded &&
            rise > 0 &&
            rise <= stepHeight + 1e-6 &&
            !this.overlaps(px, top, pz, radius, height)
          ) {
            py = top;
            resolved = true; // re-test the remaining boxes against the raised feet
            continue;
          }

          // Push straight out of the face. The push-out was computed in local
          // space, so rotate it back with the forward yaw matrix.
          const depth = this._pdepth;
          const wnx = b.cos * this._pnx + b.sin * this._pnz;
          const wnz = -b.sin * this._pnx + b.cos * this._pnz;
          px += wnx * depth;
          pz += wnz * depth;
          out.wall = true;
          // Resting contact re-detects a ~1e-17 overlap every substep; that is a
          // real wall touch but not a reason to run another whole pass.
          if (depth > 1e-9) resolved = true;
        }
        if (!resolved) break;
      }

      /* ------------------ vertical phase ------------------ */
      const yStart = py;
      py += sy;

      if (sy < 0) {
        // Swept landing: catch every top face the feet crossed during this
        // substep, so a thin plank is never tunnelled and touchdown is detected
        // at any frame rate. The highest crossed top wins.
        this._gather(px - radius, px + radius, py, yStart, pz - radius, pz + radius, buf);
        let bestTop = -Infinity;
        let bestId = -1;
        for (let k = 0; k < buf.n; k++) {
          const b = boxes[buf.idx[k]];
          const top = b.cy + b.hy;
          if (top <= py || top > yStart + SKIN) continue; // not crossed from above
          if (top <= bestTop) continue;
          if (!this._footprintOverlap(b, px, pz, rFoot)) continue;
          bestTop = top;
          bestId = b.id;
        }
        if (bestId >= 0) {
          py = bestTop;
          out.grounded = true;
          out.groundId = bestId;
        }
      } else if (sy > 0) {
        // Swept head bump: the lowest underside the head crossed stops the rise.
        this._gather(
          px - radius,
          px + radius,
          yStart + height,
          py + height,
          pz - radius,
          pz + radius,
          buf,
        );
        let bestBottom = Infinity;
        let hit = false;
        for (let k = 0; k < buf.n; k++) {
          const b = boxes[buf.idx[k]];
          const bottom = b.cy - b.hy;
          if (bottom >= py + height || bottom < yStart + height - SKIN) continue;
          if (bottom >= bestBottom) continue;
          if (!this._footprintOverlap(b, px, pz, rFoot)) continue;
          bestBottom = bottom;
          hit = true;
        }
        if (hit) {
          py = bestBottom - height;
          out.ceiling = true; // the caller zeroes the upward velocity
        }
      }

      // Y-only depenetration for anything still overlapping: deep penetration, a
      // respawn inside geometry, or a substep with no vertical motion at all.
      for (let pass = 0; pass < DEPEN_PASSES; pass++) {
        this._gather(px - radius, px + radius, py, py + height, pz - radius, pz + radius, buf);
        let resolved = false;
        for (let k = 0; k < buf.n; k++) {
          const b = boxes[buf.idx[k]];
          if (!this._spanOverlap(b, py, height)) continue;
          if (!this._footprintOverlap(b, px, pz, rFoot)) continue;
          const top = b.cy + b.hy;
          const bottom = b.cy - b.hy;
          const upDepth = top - py; // cost of lifting the feet onto the top
          const downDepth = py + height - bottom; // cost of dropping the head clear
          if (upDepth <= downDepth) {
            py = top;
            if (sy <= 0) {
              out.grounded = true;
              out.groundId = b.id;
            }
          } else {
            py = bottom - height;
            if (sy > 0) out.ceiling = true;
          }
          resolved = true;
        }
        if (!resolved) break;
      }
    }

    out.x = px;
    out.y = py;
    out.z = pz;
    return out;
  }

  /** Any solid overlapping this cylinder? Used for stand-up headroom checks. */
  overlaps(x: number, y: number, z: number, radius: number, height: number): boolean {
    // Grazing contact must not read as an overlap, or a player standing with a
    // shoulder against a wall could never stand up out of a slide.
    const r = this._bodyRadius(radius);
    const buf = this._bufCheck;
    this._gather(x - radius, x + radius, y, y + height, z - radius, z + radius, buf);
    for (let k = 0; k < buf.n; k++) {
      const b = this.boxes[buf.idx[k]];
      if (!this._spanOverlap(b, y, height)) continue;
      if (this._footprintOverlap(b, x, z, r)) return true;
    }
    return false;
  }

  /**
   * Highest solid top surface whose XZ footprint the cylinder overlaps, within
   * [y - maxDrop, y + 0.05]. Returns y = -Infinity and id = -1 when none.
   *
   * The footprint test is the full rotated circle-vs-rectangle overlap, not a
   * centre point: a cylinder hanging half over a roof edge is still standing on
   * that roof, which is exactly how move() grounds it.
   */
  groundBelow(
    x: number,
    y: number,
    z: number,
    radius: number,
    maxDrop: number,
  ): { y: number; id: number } {
    const lo = y - maxDrop;
    const hi = y + GROUND_PROBE_UP;
    const r = this._bodyRadius(radius); // same footprint rule move() grounds with
    const buf = this._bufCheck;
    this._gather(x - radius, x + radius, lo, hi, z - radius, z + radius, buf);
    let bestY = -Infinity;
    let bestId = -1;
    for (let k = 0; k < buf.n; k++) {
      const b = this.boxes[buf.idx[k]];
      const top = b.cy + b.hy;
      if (top < lo || top > hi) continue;
      if (top <= bestY) continue;
      if (!this._footprintOverlap(b, x, z, r)) continue;
      bestY = top;
      bestId = b.id;
    }
    // The signature has no out-parameter, and a shared mutable result would alias
    // across calls; this is a per-frame query, never a per-substep one.
    return { y: bestY, id: bestId };
  }

  /** Lowest solid underside above `y`, within maxRise. +Infinity when none. */
  ceilingAbove(x: number, y: number, z: number, radius: number, maxRise: number): number {
    const hi = y + maxRise;
    const r = this._bodyRadius(radius);
    const buf = this._bufCheck;
    this._gather(x - radius, x + radius, y, hi, z - radius, z + radius, buf);
    let best = Infinity;
    for (let k = 0; k < buf.n; k++) {
      const b = this.boxes[buf.idx[k]];
      const bottom = b.cy - b.hy;
      if (bottom <= y || bottom > hi) continue;
      if (bottom >= best) continue;
      if (!this._footprintOverlap(b, x, z, r)) continue;
      best = bottom;
    }
    return best;
  }

  /**
   * Look for a wall-runnable vertical face beside the player.
   *
   * (sx, sz) is the unit side direction to probe towards. Only `wallrun` boxes
   * count, the feet must lie inside the box's vertical span (within a small
   * tolerance), and the face must be a genuine wall rather than a kerb.
   *
   * Face choice: the player probes INTO the wall, so the outward normal of the
   * face they meet is the local axis that best opposes the probe direction. By
   * construction that is always one of the four SIDE faces - the top and bottom
   * faces can never be selected - and a yaw-only rotation keeps side faces
   * exactly vertical, which is the near-vertical requirement.
   *
   * Returns the OUTWARD normal (pointing from the wall towards the player).
   * Writes into and returns `out`.
   */
  probeWall(
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    sx: number,
    sz: number,
    maxDist: number,
    out: WallHit,
  ): WallHit | null {
    const sl = Math.sqrt(sx * sx + sz * sz);
    if (sl < 1e-6) return null;
    const ux = sx / sl;
    const uz = sz / sl;
    const range = radius + maxDist;
    const buf = this._bufCheck;
    // The AABB Y filter [y - tol, y + tol] is precisely the "feet inside the
    // box's vertical span" rule: that band meets [bottom, top] if and only if
    // bottom - tol <= y <= top + tol.
    this._gather(
      x - range,
      x + range,
      y - WALL_SPAN_TOL,
      y + WALL_SPAN_TOL,
      z - range,
      z + range,
      buf,
    );

    let bestDist = Infinity;
    let found = false;
    for (let k = 0; k < buf.n; k++) {
      const b = this.boxes[buf.idx[k]];
      if (!b.wallrun) continue;
      const top = b.cy + b.hy;
      const bottom = b.cy - b.hy;
      if (y < bottom - WALL_SPAN_TOL || y > top + WALL_SPAN_TOL) continue;
      // A runnable face has to be a wall, not a kerb: it must reach at least the
      // middle of the player. This also rejects the box being stood on.
      if (top < y + height * WALL_MIN_COVER) continue;

      // Probe direction and player centre in box-local space.
      const slx = b.cos * ux - b.sin * uz;
      const slz = b.sin * ux + b.cos * uz;
      const ddx = x - b.cx;
      const ddz = z - b.cz;
      const lx = b.cos * ddx - b.sin * ddz;
      const lz = b.sin * ddx + b.cos * ddz;

      let nlx = 0;
      let nlz = 0;
      let sd = 0; // signed distance from the centre out past the face plane
      let lateral = 0; // position of the centre along the face
      let halfLateral = 0; // half length of that face
      if (Math.abs(slx) >= Math.abs(slz)) {
        nlx = slx >= 0 ? -1 : 1; // probing towards +X means meeting the -X face
        sd = nlx * lx - b.hx;
        lateral = lz;
        halfLateral = b.hz;
      } else {
        nlz = slz >= 0 ? -1 : 1;
        sd = nlz * lz - b.hz;
        lateral = lx;
        halfLateral = b.hx;
      }

      if (sd > maxDist + radius) continue; // too far to the side to latch
      if (sd < -radius) continue; // centre is deep inside, or past this face
      if (Math.abs(lateral) > halfLateral + radius) continue; // past the end of the face

      const surfaceDist = sd - radius > 0 ? sd - radius : 0;
      if (surfaceDist >= bestDist) continue;
      bestDist = surfaceDist;
      out.nx = b.cos * nlx + b.sin * nlz;
      out.nz = -b.sin * nlx + b.cos * nlz;
      out.distance = surfaceDist;
      out.id = b.id;
      found = true;
    }
    return found ? out : null;
  }

  /**
   * Scan forward along (dx,dz) for an obstacle whose top lies in
   * [y + minHeight, y + maxHeight] and has clear air above it. Used by both the
   * vault and the mantle. Returns the nearest such hit.
   *
   * The march uses overlapping sample discs (radius = half the spacing) so a
   * thin railing can never slip between two samples, then refines the near and
   * far faces analytically by intersecting the probe ray with the box's rotated
   * rectangle. Boxes taller than the band block the probe - you cannot vault
   * "through" a wall onto a ledge behind it.
   *
   * Writes into and returns `out`.
   */
  probeLedge(
    x: number,
    y: number,
    z: number,
    radius: number,
    dx: number,
    dz: number,
    reach: number,
    minHeight: number,
    maxHeight: number,
    clearance: number,
    out: LedgeHit,
  ): LedgeHit | null {
    const dl = Math.sqrt(dx * dx + dz * dz);
    if (dl < 1e-6) return null;
    const ux = dx / dl;
    const uz = dz / dl;
    const maxT = reach + radius;
    if (maxT <= 0) return null;
    const bandLo = y + minHeight;
    const bandHi = y + maxHeight;
    if (bandHi < bandLo) return null;

    const samples = Math.max(1, Math.ceil(maxT / LEDGE_STEP));
    const stepT = maxT / samples;
    const sr = stepT * 0.5 + 1e-6; // discs just overlap -> no gap along the ray

    /* Phase 1: the first sample that finds a top inside the band. */
    let primary = -1;
    let topY = 0;
    let si = 1;
    for (; si <= samples; si++) {
      const t = stepT * si;
      const hit = this._sampleBand(x + ux * t, z + uz * t, sr, bandLo, bandHi);
      if (hit >= 0) {
        primary = hit;
        topY = this._sampleTop;
        break;
      }
      if (hit === -2) return null; // a wall stands in the way
    }
    if (primary < 0) return null;

    /* Exact near and far faces of the hit box. A rotation preserves the
     * direction's length, so the ray parameter t is still metres. The sampled
     * extent is the fallback for an obstacle the centre ray just misses. */
    const pb = this.boxes[primary];
    const tHit = stepT * si;
    let nearDist = tHit - sr > 0 ? tHit - sr : 0;
    let farDist = tHit + sr;
    if (this._slabLocal(pb, x, z, ux, uz)) {
      nearDist = this._tEnter > 0 ? this._tEnter : 0;
      farDist = this._tExit;
    }
    // Clamp to the probe extent: a mantle hits whole rooftops, whose true far
    // face can be 40 m away, and the caller turns farDist into a destination.
    if (farDist > maxT) farDist = maxT;

    /* Phase 2: keep marching to find where the obstacle really ends, so a prop
     * built from several boxes (cabinet body + louvre face) reads as one. */
    for (si = si + 1; si <= samples; si++) {
      const t = stepT * si;
      if (t <= farDist) continue; // still over the known extent
      const hit = this._sampleBand(x + ux * t, z + uz * t, sr, bandLo, bandHi);
      if (hit < 0) break; // air, or something taller: the obstacle ended
      if (Math.abs(this._sampleTop - topY) > LEDGE_MERGE_TOL) break; // a different thing
      let end = t + sr;
      if (this._slabLocal(this.boxes[hit], x, z, ux, uz)) end = this._tExit;
      if (end > farDist) farDist = end > maxT ? maxT : end;
    }

    /* Clearance: a cylinder of the requested height, standing on that top one
     * radius past the near face (but never past the far face), must hit nothing. */
    let tc = nearDist + radius;
    if (tc > farDist) tc = farDist;
    if (clearance > 0 && this.overlaps(x + ux * tc, topY, z + uz * tc, radius, clearance)) {
      return null;
    }

    out.topY = topY;
    out.nearDist = nearDist;
    out.farDist = farDist;
    out.vault = pb.vault;
    out.id = pb.id;
    return out;
  }

  /* ---------------------------------------------------------------- *
   * Broad phase
   * ---------------------------------------------------------------- */

  /**
   * Collect every box whose world AABB meets the query AABB into `buf`.
   * A monotonically increasing mark stamps each box, so one spanning several
   * cells is reported once. Allocation-free once the buffer has warmed up.
   */
  private _gather(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    buf: QueryBuf,
  ): void {
    buf.n = 0;
    const items = this._items;
    if (items.length === 0) return;

    const cell = this._cell;
    const cols = this._cols;
    let cx0 = Math.floor(minX / cell) - this._originCX;
    let cx1 = Math.floor(maxX / cell) - this._originCX;
    let cz0 = Math.floor(minZ / cell) - this._originCZ;
    let cz1 = Math.floor(maxZ / cell) - this._originCZ;
    if (cx0 < 0) cx0 = 0;
    if (cz0 < 0) cz0 = 0;
    if (cx1 > cols - 1) cx1 = cols - 1;
    if (cz1 > this._rows - 1) cz1 = this._rows - 1;
    if (cx0 > cx1 || cz0 > cz1) return;

    if (this._marker >= 0x7ffffffe) {
      this._mark.fill(0);
      this._marker = 0;
    }
    const marker = ++this._marker;
    const mark = this._mark;
    const start = this._start;
    const aabb = this._aabb;

    for (let cz = cz0; cz <= cz1; cz++) {
      const row = cz * cols;
      for (let cx = cx0; cx <= cx1; cx++) {
        const c = row + cx;
        const end = start[c + 1];
        for (let k = start[c]; k < end; k++) {
          const bi = items[k];
          if (mark[bi] === marker) continue;
          mark[bi] = marker;
          const a = bi * 6;
          if (aabb[a] > maxX || aabb[a + 1] < minX) continue;
          if (aabb[a + 2] > maxY || aabb[a + 3] < minY) continue;
          if (aabb[a + 4] > maxZ || aabb[a + 5] < minZ) continue;
          pushHit(buf, bi);
        }
      }
    }
  }

  /* ---------------------------------------------------------------- *
   * Narrow phase
   * ---------------------------------------------------------------- */

  /**
   * Footprint radius used by every "am I touching this box" test, one
   * CONTACT_SLACK inside the radius the horizontal push-out resolves to.
   */
  private _bodyRadius(radius: number): number {
    return radius > CONTACT_SLACK ? radius - CONTACT_SLACK : radius;
  }

  /** Do the cylinder's [y, y+height] span and the box's Y interval overlap? */
  private _spanOverlap(b: CollisionBox, y: number, height: number): boolean {
    return y + SKIN < b.cy + b.hy && y + height - SKIN > b.cy - b.hy;
  }

  /** Does the cylinder's XZ footprint overlap the box's rotated rectangle? */
  private _footprintOverlap(b: CollisionBox, x: number, z: number, radius: number): boolean {
    const dx = x - b.cx;
    const dz = z - b.cz;
    const lx = b.cos * dx - b.sin * dz;
    const lz = b.sin * dx + b.cos * dz;
    const qx = lx < -b.hx ? -b.hx : lx > b.hx ? b.hx : lx;
    const qz = lz < -b.hz ? -b.hz : lz > b.hz ? b.hz : lz;
    const ex = lx - qx;
    const ez = lz - qz;
    return ex * ex + ez * ez < radius * radius;
  }

  /**
   * Circle vs rectangle penetration in box-local XZ. On a hit this writes the
   * unit push-out direction (_pnx,_pnz - still in LOCAL space) and the depth
   * (_pdepth) needed to separate them.
   *
   * Outside case: the closest point on the rectangle is the clamped centre, the
   * direction is (centre - closest) normalised and the depth is r - |centre-closest|.
   * Inside case: the clamp degenerates (the centre IS the closest point), so pick
   * the nearest of the four faces and push out through it by that distance plus a
   * whole radius. Without the inside case, a player who ends up deep inside
   * geometry gets ejected through the far side of the wall.
   */
  private _penetrateLocal(b: CollisionBox, lx: number, lz: number, radius: number): boolean {
    const qx = lx < -b.hx ? -b.hx : lx > b.hx ? b.hx : lx;
    const qz = lz < -b.hz ? -b.hz : lz > b.hz ? b.hz : lz;
    const ex = lx - qx;
    const ez = lz - qz;
    const d2 = ex * ex + ez * ez;
    if (d2 > 1e-18) {
      if (d2 >= radius * radius) return false;
      const d = Math.sqrt(d2);
      const inv = 1 / d;
      this._pnx = ex * inv;
      this._pnz = ez * inv;
      this._pdepth = radius - d;
      return true;
    }
    // Centre inside the rectangle: the nearest of the four side faces wins.
    let best = b.hx - lx; // +X face
    let nx = 1;
    let nz = 0;
    const toNegX = lx + b.hx;
    if (toNegX < best) {
      best = toNegX;
      nx = -1;
      nz = 0;
    }
    const toPosZ = b.hz - lz;
    if (toPosZ < best) {
      best = toPosZ;
      nx = 0;
      nz = 1;
    }
    const toNegZ = lz + b.hz;
    if (toNegZ < best) {
      best = toNegZ;
      nx = 0;
      nz = -1;
    }
    this._pnx = nx;
    this._pnz = nz;
    this._pdepth = best + radius; // clear the face by a whole radius
    return true;
  }

  /**
   * Intersect the world-space ray (ox,oz) + t*(ux,uz) with the box's rotated
   * rectangle using a 2D slab test in box-local space. Writes _tEnter/_tExit in
   * metres, because a rotation preserves the direction's length.
   */
  private _slabLocal(b: CollisionBox, ox: number, oz: number, ux: number, uz: number): boolean {
    const dx = ox - b.cx;
    const dz = oz - b.cz;
    const lox = b.cos * dx - b.sin * dz;
    const loz = b.sin * dx + b.cos * dz;
    const lux = b.cos * ux - b.sin * uz;
    const luz = b.sin * ux + b.cos * uz;

    let tmin = -Infinity;
    let tmax = Infinity;
    if (Math.abs(lux) > 1e-9) {
      const inv = 1 / lux;
      let t1 = (-b.hx - lox) * inv;
      let t2 = (b.hx - lox) * inv;
      if (t1 > t2) {
        const swap = t1;
        t1 = t2;
        t2 = swap;
      }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
    } else if (lox < -b.hx || lox > b.hx) {
      return false; // parallel to the X slab and outside it
    }
    if (Math.abs(luz) > 1e-9) {
      const inv = 1 / luz;
      let t1 = (-b.hz - loz) * inv;
      let t2 = (b.hz - loz) * inv;
      if (t1 > t2) {
        const swap = t1;
        t1 = t2;
        t2 = swap;
      }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
    } else if (loz < -b.hz || loz > b.hz) {
      return false;
    }
    if (tmax <= tmin || tmax <= 0) return false;
    this._tEnter = tmin;
    this._tExit = tmax;
    return true;
  }

  /**
   * One probeLedge sample. Returns the index of the box owning the highest top
   * inside [bandLo, bandHi] at this sample (with _sampleTop set to that top), -1
   * when the sample is clear, or -2 when something taller than the band blocks
   * it. A ledge beats a blocker at the same sample; the clearance test then
   * decides whether there is actually room up there.
   */
  private _sampleBand(sx: number, sz: number, sr: number, bandLo: number, bandHi: number): number {
    const buf = this._bufProbe;
    this._gather(sx - sr, sx + sr, bandLo, bandHi, sz - sr, sz + sr, buf);
    let best = -1;
    let bestTop = -Infinity;
    let blocked = false;
    for (let k = 0; k < buf.n; k++) {
      const bi = buf.idx[k];
      const b = this.boxes[bi];
      if (!this._footprintOverlap(b, sx, sz, sr)) continue;
      const top = b.cy + b.hy;
      if (top > bandHi) {
        // Taller than the band: a wall, not a ledge. It only blocks the probe if
        // its body actually reaches down into the band.
        if (b.cy - b.hy < bandHi) blocked = true;
        continue;
      }
      if (top < bandLo) continue; // a kerb the player simply walks over
      if (top > bestTop) {
        bestTop = top;
        best = bi;
      }
    }
    this._sampleTop = bestTop;
    if (best >= 0) return best;
    return blocked ? -2 : -1;
  }
}
