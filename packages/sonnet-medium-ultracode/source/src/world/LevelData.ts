/**
 * LevelData - the declarative description of the ROOFTOP FLOW level.
 *
 * This file is deliberately free of any Three.js dependency: it only emits
 * boxes (with a material key), collision flags, checkpoints, hint volumes and
 * the finish trigger. `Level.ts` turns the boxes into meshes and
 * `CollisionWorld` turns the colliding ones into physics.
 *
 * Coordinates: +Y up, the route runs towards -Z (yaw 0 looks down -Z).
 *
 * Jump feasibility (see player/Config.ts): a sprint jump covers ~6.6 m on the
 * flat (plus ~0.6 m from the body half-widths and up to ~1.1 m of coyote time).
 * Ordinary gaps are 3.5 - 5.5 m. The two wall-run gaps (13 m and 9.5 m) cannot be
 * crossed without wall-running. All of this is verified by the headless
 * route test (scripts are kept out of the deliverable, see README).
 */

export type MatKey =
  | 'concrete' | 'facade' | 'glass' | 'red' | 'ac' | 'duct' | 'grate'
  | 'trim' | 'rail' | 'door' | 'mark' | 'wall';

export type V3 = [number, number, number];

export interface SolidDef {
  lo: V3;
  hi: V3;
  mat: MatKey;
  /** adds the box to the collision world */
  collide: boolean;
  /** draws the box */
  visual: boolean;
  runnable?: boolean;
  tag?: string;
}

export interface CylDef {
  x: number; y: number; z: number;
  r: number; len: number;
  axis: 'x' | 'y' | 'z';
  mat: MatKey;
}

export interface CheckpointDef {
  id: number;
  name: string;
  pos: V3; // feet position where the player respawns
  yaw: number;
  lo: V3; hi: V3; // trigger volume
}

export interface HintDef {
  id: string;
  text: string;
  lo: V3; hi: V3;
}

export interface RoofRect {
  x0: number; x1: number; z0: number; z1: number; top: number;
}

export interface LevelData {
  solids: SolidDef[];
  cyls: CylDef[];
  checkpoints: CheckpointDef[];
  hints: HintDef[];
  roofs: RoofRect[];
  spawn: { pos: V3; yaw: number };
  finish: { lo: V3; hi: V3; z: number; x0: number; x1: number; top: number };
  killY: number;
}

type SideKind = 'rail' | 'parapet' | 'none';

interface RoofOpts {
  name: string;
  cx: number;
  zNear: number; // larger z (arrival edge)
  zFar: number; // smaller z (launch edge)
  w: number;
  top: number;
  facade?: 'facade' | 'glass';
  left?: SideKind;
  right?: SideKind;
  near?: SideKind;
  far?: SideKind;
  /** which sides may receive AC units etc. */
  clutter?: ('left' | 'right')[];
  /** mark the launch edge with a red stripe */
  mark?: boolean;
  seed?: number;
}

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Builder {
  solids: SolidDef[] = [];
  cyls: CylDef[] = [];
  checkpoints: CheckpointDef[] = [];
  hints: HintDef[] = [];
  roofs: RoofRect[] = [];

  solid(lo: V3, hi: V3, mat: MatKey, o: { collide?: boolean; visual?: boolean; runnable?: boolean; tag?: string } = {}): void {
    this.solids.push({
      lo, hi, mat,
      collide: o.collide ?? true,
      visual: o.visual ?? true,
      runnable: o.runnable,
      tag: o.tag,
    });
  }

  deco(lo: V3, hi: V3, mat: MatKey): void {
    this.solid(lo, hi, mat, { collide: false });
  }

  cyl(x: number, y: number, z: number, r: number, len: number, axis: 'x' | 'y' | 'z', mat: MatKey): void {
    this.cyls.push({ x, y, z, r, len, axis, mat });
  }

  /** A whole rooftop: collider body, visual facade, roof cap, edges and clutter. */
  roof(o: RoofOpts): RoofRect {
    const x0 = o.cx - o.w / 2, x1 = o.cx + o.w / 2;
    const zN = o.zNear, zF = o.zFar, top = o.top;
    const rect: RoofRect = { x0, x1, z0: zF, z1: zN, top };
    this.roofs.push(rect);

    // collision body from street to roof surface
    this.solid([x0, 0, zF], [x1, top, zN], 'facade', { collide: true, visual: false, tag: o.name });
    // visuals: facade + roof cap
    this.solid([x0, 0, zF], [x1, top - 0.6, zN], o.facade ?? 'facade', { collide: false });
    this.solid([x0, top - 0.6, zF], [x1, top, zN], 'concrete', { collide: false });
    // a few "floors" of dark trim to give the facade rhythm
    if ((o.facade ?? 'facade') === 'facade') {
      for (let y = top - 7; y > 6; y -= 9) {
        this.deco([x0 - 0.05, y, zF - 0.05], [x1 + 0.05, y + 0.35, zN + 0.05], 'trim');
      }
    }

    const sides = { left: o.left ?? 'none', right: o.right ?? 'none', near: o.near ?? 'none', far: o.far ?? 'none' };
    this.edge('left', sides.left, x0, zF, x0, zN, top);
    this.edge('right', sides.right, x1, zF, x1, zN, top);
    this.edge('near', sides.near, x0, zN, x1, zN, top);
    this.edge('far', sides.far, x0, zF, x1, zF, top);

    if (o.mark) {
      // red stripe on the launch edge: "jump here"
      this.deco([x0 + 0.0, top + 0.005, zF], [x1, top + 0.03, zF + 0.55], 'mark');
    }

    this.clutter(o, rect);
    return rect;
  }

  /** Parapet or railing along an edge. Runs from (ax,az) to (bx,bz) on the roof boundary. */
  private edge(side: string, kind: SideKind, ax: number, az: number, bx: number, bz: number, top: number): void {
    if (kind === 'none') return;
    const alongX = Math.abs(bz - az) < 1e-6;
    const t = kind === 'parapet' ? 0.35 : 0.1;
    const inX = side === 'left' ? 1 : side === 'right' ? -1 : 0;
    const inZ = side === 'near' ? -1 : side === 'far' ? 1 : 0;
    // box thickness occupies the inside of the edge
    const lo: V3 = [Math.min(ax, bx), top, Math.min(az, bz)];
    const hi: V3 = [Math.max(ax, bx), top, Math.max(az, bz)];
    if (alongX) {
      if (inZ > 0) hi[2] += t; else lo[2] -= t;
    } else {
      if (inX > 0) hi[0] += t; else lo[0] -= t;
    }
    if (kind === 'parapet') {
      hi[1] = top + 0.55;
      this.solid(lo, hi, 'concrete');
      // coping stone
      const c0: V3 = [lo[0] - 0.04, top + 0.55, lo[2] - 0.04];
      const c1: V3 = [hi[0] + 0.04, top + 0.62, hi[2] + 0.04];
      this.solid(c0, c1, 'trim', { collide: false });
      return;
    }
    // railing: collider is a thin 1.1 m wall, visuals are posts and two bars
    hi[1] = top + 1.1;
    this.solid(lo, hi, 'rail', { visual: false });
    const len = alongX ? hi[0] - lo[0] : hi[2] - lo[2];
    const posts = Math.max(2, Math.round(len / 2.2) + 1);
    for (let i = 0; i < posts; i++) {
      const u = i / (posts - 1);
      if (alongX) {
        const x = lo[0] + u * len;
        this.deco([x - 0.05, top, lo[2]], [x + 0.05, top + 1.1, hi[2]], 'rail');
      } else {
        const z = lo[2] + u * len;
        this.deco([lo[0], top, z - 0.05], [hi[0], top + 1.1, z + 0.05], 'rail');
      }
    }
    for (const y of [0.55, 1.05]) {
      this.deco([lo[0] - (alongX ? 0 : 0.01), top + y, lo[2] - (alongX ? 0.01 : 0)], [hi[0] + (alongX ? 0 : 0.01), top + y + 0.06, hi[2] + (alongX ? 0.01 : 0)], 'rail');
    }
  }

  private clutter(o: RoofOpts, r: RoofRect): void {
    const rng = mulberry32(o.seed ?? 1);
    const sides = o.clutter ?? ['left', 'right'];
    const zMin = r.z0 + 4.5, zMax = r.z1 - 4.5;
    if (zMax - zMin < 3) return;
    const top = r.top;
    for (const side of sides) {
      let z = zMax - rng() * 2;
      let count = 0;
      while (z > zMin && count < 3) {
        const kind = rng();
        const wx = 1.4 + rng() * 0.8, wz = 1.2 + rng() * 1.0, h = 0.9 + rng() * 0.6;
        const x = side === 'left' ? r.x0 + 0.5 + wx / 2 + rng() * 0.6 : r.x1 - 0.5 - wx / 2 - rng() * 0.6;
        if (kind < 0.6) {
          // AC unit with a dark fan grille on top
          this.solid([x - wx / 2, top, z - wz / 2], [x + wx / 2, top + h, z + wz / 2], 'ac');
          this.deco([x - wx / 2 + 0.2, top + h, z - wz / 2 + 0.2], [x + wx / 2 - 0.2, top + h + 0.04, z + wz / 2 - 0.2], 'grate');
        } else if (kind < 0.85) {
          // low pipe run (decoration only, flush with the edge)
          const len = 3 + rng() * 3;
          const px = side === 'left' ? r.x0 + 0.35 : r.x1 - 0.35;
          this.cyl(px, top + 0.14, z - len / 2, 0.12, len, 'z', 'red');
        } else {
          // grate panel on the roof
          this.deco([x - 0.9, top, z - 0.9], [x + 0.9, top + 0.05, z + 0.9], 'grate');
        }
        z -= 6 + rng() * 5;
        count++;
      }
    }
  }

  /** Access-stair housing with a red door in the back corner of a roof. */
  stairHousing(r: RoofRect, side: 'left' | 'right'): void {
    const wx = 3.2, wz = 3.0;
    const x0 = side === 'left' ? r.x0 + 0.4 : r.x1 - 0.4 - wx;
    const z1 = r.z1 - 1.0;
    this.solid([x0, r.top, z1 - wz], [x0 + wx, r.top + 2.8, z1], 'concrete');
    this.deco([x0 - 0.05, r.top + 2.8, z1 - wz - 0.05], [x0 + wx + 0.05, r.top + 2.95, z1 + 0.05], 'trim');
    // red door faces the incoming runner (towards +z)
    this.deco([x0 + wx / 2 - 0.55, r.top, z1], [x0 + wx / 2 + 0.55, r.top + 2.1, z1 + 0.06], 'door');
  }

  /** Low red vault obstacle spanning [x0,x1] at depth z. */
  crate(x0: number, x1: number, z: number, depth: number, top: number, h: number): void {
    this.solid([x0, top, z - depth], [x1, top + h, z], 'red', { tag: 'vault' });
    // white stripe on top so it reads against the red face
    this.deco([x0, top + h, z - depth], [x1, top + h + 0.03, z], 'trim');
  }

  /**
   * A ventilation stack that spans the roof width with a 1.15 m opening at the
   * bottom: the player has to slide underneath. Red band marks the opening.
   */
  slideGate(x0: number, x1: number, zNear: number, depth: number, top: number): void {
    const clearance = 1.15;
    const zF = zNear - depth;
    this.solid([x0, top + clearance, zF], [x1, top + 3.9, zNear], 'duct', { tag: 'gate' });
    // red band along the bottom edge on both faces and underneath
    this.deco([x0, top + clearance, zNear], [x1, top + clearance + 0.38, zNear + 0.05], 'red');
    this.deco([x0, top + clearance, zF - 0.05], [x1, top + clearance + 0.38, zF], 'red');
    this.deco([x0, top + clearance - 0.03, zF], [x1, top + clearance, zNear], 'red');
    // red louvre panel up high so the stack reads as ventilation
    this.deco([x0 + 1.0, top + 2.3, zNear], [x0 + 3.4, top + 3.5, zNear + 0.06], 'red');
  }

  /** Tall runnable wall along a roof side (the red band marks the run surface). */
  runWall(face: 'left' | 'right', xFace: number, zNear: number, zFar: number, yBase: number, height: number): void {
    const thick = 2.0;
    const lo: V3 = face === 'right' ? [xFace, yBase - 6, zFar] : [xFace - thick, yBase - 6, zFar];
    const hi: V3 = face === 'right' ? [xFace + thick, yBase + height, zNear] : [xFace, yBase + height, zNear];
    this.solid(lo, hi, 'wall', { runnable: true, tag: 'runwall' });
    // red run band + guide stripes on the face
    const bx0 = face === 'right' ? xFace - 0.05 : xFace;
    const bx1 = face === 'right' ? xFace : xFace + 0.05;
    this.deco([bx0, yBase + 1.0, zFar], [bx1, yBase + 2.5, zNear], 'red');
    this.deco([bx0, yBase + height - 0.5, zFar], [bx1, yBase + height, zNear], 'red');
    // red stripe on the roof floor that points at the wall
    const fx0 = face === 'right' ? xFace - 1.1 : xFace;
    const fx1 = face === 'right' ? xFace : xFace + 1.1;
    this.deco([fx0, yBase + 0.005, zNear - 4.0], [fx1, yBase + 0.03, zNear - 4.4], 'mark');
  }

  checkpoint(id: number, name: string, cx: number, z: number, top: number, w: number): void {
    this.checkpoints.push({
      id, name, pos: [cx, top, z], yaw: 0,
      lo: [cx - w / 2, top - 0.5, z - 2.5], hi: [cx + w / 2, top + 5, z + 2.5],
    });
  }

  hint(id: string, text: string, cx: number, w: number, zA: number, zB: number, top: number): void {
    this.hints.push({
      id, text,
      lo: [cx - w / 2, top - 1, Math.min(zA, zB)], hi: [cx + w / 2, top + 6, Math.max(zA, zB)],
    });
  }
}

export function buildLevelData(): LevelData {
  const b = new Builder();

  // ---------------------------------------------------------------- Section 1: movement tutorial
  const R0 = b.roof({ name: 'start', cx: 0, zNear: 24, zFar: -30, w: 14, top: 40, left: 'rail', right: 'rail', near: 'parapet', mark: true, seed: 11, clutter: ['left'] });
  b.crate(-3, 3, 7, 0.9, 40, 0.9); // small vault obstacle
  b.slideGate(R0.x0, R0.x1, -9, 1.8, 40); // first slide
  b.stairHousing(R0, 'right');

  // short gap (3.5 m)
  b.roof({ name: 'r1', cx: 0, zNear: -33.5, zFar: -48, w: 12, top: 40, left: 'rail', right: 'rail', mark: true, seed: 12 });

  // ---------------------------------------------------------------- Section 2: rooftop jumps
  b.roof({ name: 'r2', cx: 1, zNear: -52.5, zFar: -66, w: 12, top: 41, facade: 'glass', mark: true, seed: 13 });
  b.roof({ name: 'r3', cx: 3, zNear: -71, zFar: -85, w: 12, top: 39, left: 'rail', mark: true, seed: 14 });

  // narrow bridge (thin slab, red curbs on both sides)
  const bx0 = 1.4, bx1 = 4.6, bzN = -89, bzF = -111, bTop = 39;
  b.roofs.push({ x0: bx0, x1: bx1, z0: bzF, z1: bzN, top: bTop });
  b.solid([bx0, bTop - 0.6, bzF], [bx1, bTop, bzN], 'concrete', { tag: 'bridge' });
  b.solid([bx0, bTop, bzF], [bx0 + 0.25, bTop + 0.2, bzN], 'red');
  b.solid([bx1 - 0.25, bTop, bzF], [bx1, bTop + 0.2, bzN], 'red');
  for (let z = bzN - 1.5; z > bzF; z -= 4.2) { // under-bridge truss (decoration)
    b.deco([bx0, bTop - 3.2, z - 0.12], [bx1, bTop - 0.6, z + 0.12], 'rail');
  }
  b.deco([bx0, bTop - 0.8, bzF], [bx0 + 0.18, bTop - 0.6, bzN], 'rail');
  b.deco([bx1 - 0.18, bTop - 0.8, bzF], [bx1, bTop - 0.6, bzN], 'rail');
  b.deco([bx0 + 0.3, bTop + 0.005, bzF], [bx1 - 0.3, bTop + 0.03, bzF + 0.55], 'mark');

  const R5 = b.roof({ name: 'r5', cx: 3, zNear: -115, zFar: -135, w: 14, top: 40, left: 'rail', right: 'rail', mark: true, seed: 15, facade: 'glass' });
  b.stairHousing(R5, 'left');
  b.checkpoint(1, 'Checkpoint 1', 3, -121, 40, 14);

  // ---------------------------------------------------------------- Section 3: sliding challenge
  const R6 = b.roof({ name: 'r6', cx: 3, zNear: -138.5, zFar: -182, w: 14, top: 40, left: 'rail', right: 'rail', mark: true, seed: 16, clutter: [] });
  const sx0 = R6.x0, sx1 = R6.x1;
  b.slideGate(sx0, sx1, -147, 2.0, 40);
  b.crate(sx0, sx1, -157, 0.9, 40, 1.0);
  b.slideGate(sx0, sx1, -163, 5.5, 40); // long tunnel
  b.slideGate(sx0, sx1, -172, 2.0, 40);
  b.slideGate(sx0, sx1, -177, 2.0, 40);

  // ---------------------------------------------------------------- Section 4: wall run (13 m gap)
  const R7 = b.roof({ name: 'r7', cx: 3, zNear: -186, zFar: -208, w: 14, top: 40, left: 'rail', mark: true, seed: 17, clutter: ['left'], facade: 'glass' });
  b.checkpoint(2, 'Checkpoint 2', 3, -191, 40, 14);
  b.roof({ name: 'r8', cx: 3, zNear: -221, zFar: -246, w: 14, top: 39, left: 'rail', mark: true, seed: 18, clutter: ['left'] });
  b.runWall('right', R7.x1, -204, -240, 40, 14);
  b.checkpoint(3, 'Checkpoint 3', 3, -228, 39, 14);

  // ---------------------------------------------------------------- Section 5: parkour combination
  const R9 = b.roof({ name: 'r9', cx: 3, zNear: -250, zFar: -275, w: 14, top: 39.5, left: 'rail', right: 'rail', mark: true, seed: 19, facade: 'glass', clutter: [] });
  b.crate(R9.x0, R9.x1, -257, 0.9, 39.5, 1.0); // vault
  b.slideGate(R9.x0, R9.x1, -265, 2.2, 39.5); // slide
  // high roof: needs a jump + ledge grab (mantle)
  const R10 = b.roof({ name: 'r10', cx: 3, zNear: -280.5, zFar: -305, w: 14, top: 41.3, left: 'none', right: 'rail', mark: true, seed: 20, clutter: ['right'] });
  // red ledge marker on the face of the high roof
  b.deco([R10.x0, 41.3 - 0.45, -280.5], [R10.x1, 41.3, -280.5 + 0.06], 'red');
  const R11 = b.roof({ name: 'r11', cx: 3, zNear: -314.5, zFar: -335, w: 14, top: 40.5, left: 'none', right: 'rail', mark: true, seed: 21, clutter: ['right'] });
  b.runWall('left', R10.x0, -299, -325, 41.3, 13);
  b.crate(R11.x0, R11.x1, -322.5, 0.9, 40.5, 1.1);
  b.slideGate(R11.x0, R11.x1, -328, 2.0, 40.5);

  b.roof({ name: 'r12', cx: 3, zNear: -339.5, zFar: -358, w: 14, top: 40.5, left: 'rail', right: 'rail', mark: true, seed: 22, facade: 'glass' });
  b.checkpoint(4, 'Checkpoint 4', 3, -345, 40.5, 14);

  // ---------------------------------------------------------------- Section 6: final sprint
  b.roof({ name: 'r13', cx: 0, zNear: -363, zFar: -378, w: 10, top: 40, mark: true, seed: 23, clutter: ['left'] });
  b.roof({ name: 'r14', cx: 5, zNear: -383.5, zFar: -397.5, w: 10, top: 39, mark: true, seed: 24, facade: 'glass', clutter: ['right'] });
  b.roof({ name: 'r15', cx: 1, zNear: -403, zFar: -415, w: 8, top: 37.5, mark: true, seed: 25, clutter: [] });
  const FIN = b.roof({ name: 'finish', cx: 0, zNear: -420, zFar: -462, w: 18, top: 36.5, left: 'rail', right: 'rail', seed: 26, clutter: ['left'] });
  const fz = -448;
  // finish gate: red pillars at the sides, red beam, red floor band
  b.solid([FIN.x0 + 0.2, 36.5, fz - 0.4], [FIN.x0 + 1.0, 36.5 + 6.2, fz + 0.4], 'red');
  b.solid([FIN.x1 - 1.0, 36.5, fz - 0.4], [FIN.x1 - 0.2, 36.5 + 6.2, fz + 0.4], 'red');
  b.deco([FIN.x0 + 0.2, 36.5 + 5.4, fz - 0.45], [FIN.x1 - 0.2, 36.5 + 6.2, fz + 0.45], 'red');
  b.deco([FIN.x0, 36.5 + 0.005, fz - 0.6], [FIN.x1, 36.5 + 0.03, fz + 0.6], 'mark');
  b.hint('fin-hint', 'Cross the red line!', 0, 18, fz + 22, fz + 14, 36.5);

  // ---------------------------------------------------------------- hints (contextual controls)
  b.hint('h-move', 'WASD move  ·  hold SHIFT to sprint', 0, 14, 24, 15, 40);
  b.hint('h-jump', 'SPACE jump (hold for height)  ·  E vault', 0, 14, 14, 9.5, 40);
  b.hint('h-slide', 'Sprint, then hold C / CTRL to slide under', 0, 14, 5, -3, 40);
  b.hint('h-gap', 'Sprint and jump the gap — red marks the edge', 0, 14, -17, -23, 40);
  b.hint('h-roofs', 'Keep your speed — time jumps at the red edges', 1, 12, -48, -52, 40);
  b.hint('h-bridge', 'Narrow bridge — hold your line', 3, 10, -86, -88, 39);
  b.hint('h-slide2', 'Slide under the vents — keep the momentum', 3, 14, -139, -142, 40);
  b.hint('h-wall', 'Hug the red wall: jump at the edge and hold W to wall-run', 3, 14, -192, -197, 40);
  b.hint('h-walljump', 'SPACE while wall-running to jump off', 3, 14, -230, -236, 39);
  b.hint('h-combo', 'Vault (E), slide (C), then jump', 3, 14, -251, -254, 39.5);
  b.hint('h-ledge', 'Jump at the high roof: you will grab the ledge', 3, 14, -268, -272, 39.5);
  b.hint('h-wall2', 'Wall-run along the left wall', 3, 14, -283, -288, 41.3);
  b.hint('h-final', 'Final sprint — do not stop', 3, 14, -341, -344, 40.5);

  const minTop = 36.5;
  return {
    solids: b.solids,
    cyls: b.cyls,
    checkpoints: b.checkpoints,
    hints: b.hints,
    roofs: b.roofs,
    spawn: { pos: [0, 40, 20.5], yaw: 0 },
    finish: { lo: [FIN.x0, 36.5, fz - 2.0], hi: [FIN.x1, 36.5 + 7, fz - 0.4], z: fz, x0: FIN.x0, x1: FIN.x1, top: 36.5 },
    killY: minTop - 18,
  };
}
