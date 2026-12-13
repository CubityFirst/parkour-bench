import * as THREE from 'three';
import { makeRng } from '../core/MathUtils.ts';
import {
  CollisionWorld,
  DEFAULT_FLAGS,
  F_NO_CLIMB,
  F_SOLID,
  F_WALLRUN,
} from './CollisionWorld.ts';
import type { MaterialLibrary } from './Materials.ts';
import type { CheckpointDef, CheckpointVisual } from './Checkpoints.ts';

export type { CheckpointDef } from './Checkpoints.ts';

/* ===========================================================================
 * ROOFTOP FLOW - the playable level.
 *
 * The route runs along +X from x = 0 to the finish gate at x = 430, inside
 * |z| <= 14, with roof decks between y = 36 and y = 44.
 *
 * Every jump was sized against the tuning in core/Constants.ts:
 *   flat sprint jump = 10.0 m/s * 0.716 s of air = ~7.1 m of range, 1.6 m rise.
 * So normal gaps are 4.5 - 6.0 m, upward steps never exceed 1.2 m (and only on
 * the shortest gap), drops never exceed 2.7 m, and every landing roof is at
 * least 13 m deep along +X. The single 11.5 m gap in section 4 is deliberately
 * ~4.4 m beyond the maximum jump: it can only be crossed on the red wall.
 *
 * GEOMETRY RULE: playable boxes are only ever created through `solid()` /
 * `solidB()`, which add the mesh AND the collider from the same numbers, so
 * the visual and the physics can never drift apart. `prop()` / `propB()` /
 * `propCyl()` make decoration that has no collider at all.
 *
 * RUNNER VISION: red marks only what you touch - vault obstacles, slide ducts,
 * wall-run faces, take-off lips, checkpoint pylons and the finish gate.
 * Everything else is white, grey or glass.
 * ======================================================================== */

/** Building bodies extend down to here; the kill plane sits well above it. */
const BASE_Y = 0;
/** Thickness of the brighter deck cap on top of each building body. */
const DECK_T = 0.6;
const PARAPET_H = 1.0;
const PARAPET_T = 0.45;
const KERB_W = 0.55;
/** Band occupied by the painted red lip at a take-off edge (visual only). */
const LIP_LO = 0.032;
const LIP_HI = 0.062;
/** Flush decoration (grates, painted strips) lives in this band above a deck. */
const FLUSH_LO = 0.004;
const FLUSH_HI = 0.044;

/** Clear air left under every slide duct. Standing is 1.8 m, sliding 0.9 m. */
const DUCT_CLEARANCE = 1.05;
const DUCT_THICK = 0.75;

const PYLON_H = 4.2;
const PYLON_R = 0.22;

/** Lowest playable deck in the level; `killY` is 10 m below it. */
const LOWEST_DECK_Y = 36.0;

export class Level {
  readonly group = new THREE.Group();
  readonly collision = new CollisionWorld();
  readonly checkpoints: CheckpointDef[] = [];
  /** Animatable gate parts, consumed by `CheckpointSystem`. */
  readonly checkpointVisuals: CheckpointVisual[] = [];
  /**
   * The finish plane at x = 430. The trigger spans the FULL walkable width of
   * roof-m (deck z +/-10 with parapets whose inner faces sit at |z| = 9.55, so
   * the player's centre can reach |z| = 9.2), not just the 10 m between the
   * gate posts: crossing the finish line anywhere has to finish the run. It is
   * 2.8 m deep in X against a 13.5 m/s top speed at 120 Hz (0.11 m per fixed
   * step), so it cannot be tunnelled through.
   */
  readonly finish = {
    minX: 428.6,
    minY: 35.5,
    minZ: -9.6,
    maxX: 431.4,
    maxY: 44.5,
    maxZ: 9.6,
  };
  readonly start = { x: 3, y: 44, z: 0, yaw: 0 };
  readonly killY = LOWEST_DECK_Y - 10;
  readonly hints: string[] = [
    'SHIFT sprint, SPACE jump, CTRL slide',
    'Keep your speed across the gaps',
    'HOLD CTRL while sprinting to slide',
    'JUMP at the red wall, then hold toward it',
    'Vault, wall run, slide, jump',
    'Final sprint - do not stop',
  ];

  private readonly mats: MaterialLibrary;
  /** Deterministic clutter placement - the roofs are identical every load. */
  private readonly rng = makeRng(0x52464c);
  private readonly gateMaterial: THREE.MeshStandardMaterial;
  private gateBanner: THREE.Mesh;
  private gateBannerBaseY: number;

  constructor(materials: MaterialLibrary) {
    this.mats = materials;
    this.group.name = 'level';
    // Cloned so the finish gate can pulse without dragging every other red
    // object in the scene along with it.
    this.gateMaterial = materials.redEmissive.clone();
    this.gateBannerBaseY = 0;

    this.buildSection1();
    this.buildSection2();
    this.buildSection3();
    this.buildSection4();
    this.buildSection5();
    this.gateBanner = this.buildSection6();
    this.buildCheckpoints();

    this.collision.build();
  }

  /* ======================================================================
   * Primitives. `solid*` = mesh + collider, `prop*` = mesh only.
   * ==================================================================== */

  private solid(
    mat: THREE.Material,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    flags: number = DEFAULT_FLAGS,
    tag = 'solid',
  ): THREE.Mesh {
    const mesh = this.mats.box(mat, cx, cy, cz, sx, sy, sz);
    this.group.add(mesh);
    this.collision.addBoxCS(cx, cy, cz, sx, sy, sz, flags, tag);
    return mesh;
  }

  /**
   * `solid` expressed as min/max bounds, which reads far better for level
   * layout where the *edges* are the numbers that matter.
   */
  private solidB(
    mat: THREE.Material,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    flags: number = DEFAULT_FLAGS,
    tag = 'solid',
  ): THREE.Mesh {
    return this.solid(
      mat,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      x1 - x0,
      y1 - y0,
      z1 - z0,
      flags,
      tag,
    );
  }

  private prop(
    mat: THREE.Material,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
  ): THREE.Mesh {
    const mesh = this.mats.box(mat, cx, cy, cz, sx, sy, sz);
    this.group.add(mesh);
    return mesh;
  }

  private propB(
    mat: THREE.Material,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
  ): THREE.Mesh {
    return this.prop(
      mat,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      x1 - x0,
      y1 - y0,
      z1 - z0,
    );
  }

  private propCyl(
    mat: THREE.Material,
    cx: number,
    cy: number,
    cz: number,
    r: number,
    h: number,
  ): THREE.Mesh {
    const mesh = this.mats.cylinder(mat, cx, cy, cz, r, h);
    this.group.add(mesh);
    return mesh;
  }

  /* ======================================================================
   * Architecture helpers.
   * ==================================================================== */

  /**
   * A playable building: ONE tall collider whose top face is the roof deck and
   * whose sides are ordinary (wall-runnable) building walls, drawn as a white
   * body plus a brighter deck cap, with glass facade banding and an optional
   * parapet per edge.
   *
   * `parapets` is any combination of 'S' (-Z edge), 'N' (+Z), 'W' (-X),
   * 'E' (+X). Route edges - the ones you jump from or land on - never get one.
   */
  private roofBuilding(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    top: number,
    tag: string,
    parapets = '',
  ): void {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const sx = x1 - x0;
    const sz = z1 - z0;
    const h = top - BASE_Y;

    this.collision.addBoxCS(cx, BASE_Y + h / 2, cz, sx, h, sz, DEFAULT_FLAGS, tag);
    this.group.add(
      this.mats.box(this.mats.wallWhite, cx, BASE_Y + (h - DECK_T) / 2, cz, sx, h - DECK_T, sz),
    );
    this.group.add(this.mats.box(this.mats.roofWhite, cx, top - DECK_T / 2, cz, sx, DECK_T, sz));

    this.facades(x0, x1, z0, z1, top);
    this.kerb(x0, x1, z0, z1, top);

    if (parapets.includes('S')) this.parapetZ(x0, x1, z0, 1, top);
    if (parapets.includes('N')) this.parapetZ(x0, x1, z1, -1, top);
    if (parapets.includes('W')) this.parapetX(z0, z1, x0, 1, top);
    if (parapets.includes('E')) this.parapetX(z0, z1, x1, -1, top);
  }

  /** Blue-tinted glass banding on the faces you actually see from the route. */
  private facades(x0: number, x1: number, z0: number, z1: number, top: number): void {
    const zi = Math.min(2.0, (z1 - z0) * 0.16);
    // The -X face is the one staring back at you across the gap you just left.
    for (let i = 0; i < 3; i++) {
      const yT = top - 1.8 - i * 3.6;
      const yB = yT - 2.3;
      if (yB < BASE_Y + 2) break;
      this.propB(this.mats.glass, x0 - 0.09, x0 + 0.01, yB, yT, z0 + zi, z1 - zi);
    }
    const xi = Math.min(2.5, (x1 - x0) * 0.14);
    for (let i = 0; i < 2; i++) {
      const yT = top - 2.2 - i * 4.4;
      const yB = yT - 2.6;
      if (yB < BASE_Y + 2) break;
      this.propB(this.mats.glass, x0 + xi, x1 - xi, yB, yT, z0 - 0.09, z0 + 0.01);
      this.propB(this.mats.glass, x0 + xi, x1 - xi, yB, yT, z1 - 0.01, z1 + 0.09);
    }
  }

  /** Flat grey kerb banding around a deck perimeter. Visual only. */
  private kerb(x0: number, x1: number, z0: number, z1: number, top: number): void {
    const m = this.mats.concrete;
    const y0 = top + FLUSH_LO;
    const y1 = top + 0.03;
    this.propB(m, x0, x1, y0, y1, z0, z0 + KERB_W);
    this.propB(m, x0, x1, y0, y1, z1 - KERB_W, z1);
    this.propB(m, x0, x0 + KERB_W, y0, y1, z0 + KERB_W, z1 - KERB_W);
    this.propB(m, x1 - KERB_W, x1, y0, y1, z0 + KERB_W, z1 - KERB_W);
  }

  /**
   * Low parapet along a constant-Z roof edge. F_NO_CLIMB on purpose: these are
   * things you jump, never things you mantle - pulling up onto a parapet would
   * put the player on a 45 cm strip above a 38 m drop.
   */
  private parapetZ(x0: number, x1: number, zEdge: number, inward: 1 | -1, top: number): void {
    const za = inward > 0 ? zEdge : zEdge - PARAPET_T;
    const zb = za + PARAPET_T;
    this.solidB(
      this.mats.concrete,
      x0,
      x1,
      top,
      top + PARAPET_H,
      za,
      zb,
      F_SOLID | F_NO_CLIMB,
      'parapet',
    );
    this.railAlongX(x0, x1, (za + zb) / 2, top + PARAPET_H);
  }

  /** Low parapet along a constant-X roof edge. */
  private parapetX(z0: number, z1: number, xEdge: number, inward: 1 | -1, top: number): void {
    const xa = inward > 0 ? xEdge : xEdge - PARAPET_T;
    const xb = xa + PARAPET_T;
    this.solidB(
      this.mats.concrete,
      xa,
      xb,
      top,
      top + PARAPET_H,
      z0,
      z1,
      F_SOLID | F_NO_CLIMB,
      'parapet',
    );
    this.railAlongZ(z0, z1, (xa + xb) / 2, top + PARAPET_H);
  }

  /** Thin decorative railing running along +X. No collider - the parapet
   *  underneath already does the blocking. */
  private railAlongX(x0: number, x1: number, zc: number, yBase: number): void {
    const len = x1 - x0;
    const n = Math.max(2, Math.round(len / 9));
    for (let i = 0; i <= n; i++) {
      this.propCyl(this.mats.metalLight, x0 + (len * i) / n, yBase + 0.42, zc, 0.045, 0.84);
    }
    this.propB(this.mats.metalLight, x0, x1, yBase + 0.79, yBase + 0.85, zc - 0.035, zc + 0.035);
  }

  /** Thin decorative railing running along +Z. */
  private railAlongZ(z0: number, z1: number, xc: number, yBase: number): void {
    const len = z1 - z0;
    const n = Math.max(2, Math.round(len / 9));
    for (let i = 0; i <= n; i++) {
      this.propCyl(this.mats.metalLight, xc, yBase + 0.42, z0 + (len * i) / n, 0.045, 0.84);
    }
    this.propB(this.mats.metalLight, xc - 0.035, xc + 0.035, yBase + 0.79, yBase + 0.85, z0, z1);
  }



  private guardRailZ(z0: number, z1: number, xc: number, top: number): void {
    this.solidB(
      this.mats.metalLight,
      xc - 0.06,
      xc + 0.06,
      top,
      top + 1.15,
      z0,
      z1,
      F_SOLID | F_NO_CLIMB,
      'rail',
    );
    const n = Math.max(2, Math.round((z1 - z0) / 5));
    for (let i = 0; i <= n; i++) {
      this.propCyl(this.mats.metalDark, xc, top + 0.58, z0 + ((z1 - z0) * i) / n, 0.06, 1.16);
    }
  }

  /**
   * Marks a real take-off edge: a painted red lip across the deck plus red
   * caps on whatever parapets flank it. Purely visual - nothing here can trip
   * the player at the worst possible moment.
   */
  private takeoffEdge(
    xEdge: number,
    z0: number,
    z1: number,
    top: number,
    parapetEdges: number[] = [],
  ): void {
    this.propB(this.mats.red, xEdge - 1.3, xEdge - 0.02, top + LIP_LO, top + LIP_HI, z0, z1);
    for (const zEdge of parapetEdges) {
      const za = zEdge > 0 ? zEdge - PARAPET_T : zEdge;
      this.propB(
        this.mats.red,
        xEdge - 2.8,
        xEdge,
        top + PARAPET_H,
        top + PARAPET_H + 0.14,
        za,
        za + PARAPET_T,
      );
    }
  }

  /**
   * A red ventilation duct you slide under. The underside sits exactly
   * DUCT_CLEARANCE (1.05 m) above the deck - more than the 0.9 m slide box,
   * less than the 1.8 m standing box - and the top is 1.80 m up, which is
   * above the 1.6 m jump apex, so there is no way over it either.
   * F_NO_CLIMB keeps the vault/mantle probes off it.
   */
  private slideDuct(
    xc: number,
    depth: number,
    z0: number,
    z1: number,
    top: number,
    tag: string,
  ): void {
    const y0 = top + DUCT_CLEARANCE;
    const y1 = y0 + DUCT_THICK;
    this.solidB(
      this.mats.red,
      xc - depth / 2,
      xc + depth / 2,
      y0,
      y1,
      z0,
      z1,
      F_SOLID | F_NO_CLIMB,
      tag,
    );
    // Darker underside band so the slot reads from a long way off.
    this.propB(
      this.mats.redDark,
      xc - depth / 2 - 0.06,
      xc + depth / 2 + 0.06,
      y0 - 0.07,
      y0,
      z0,
      z1,
    );
    // Support legs, kept hard against the side walls so they never block the slot.
    for (const z of [z0 + 0.5, z1 - 0.5]) {
      this.propB(this.mats.redDark, xc - 0.12, xc + 0.12, top, y0, z - 0.12, z + 0.12);
    }
  }

  /* ======================================================================
   * Rooftop dressing. Deterministic, and always clear of the running line.
   * ==================================================================== */

  /**
   * Scatters clutter into the side bands of a deck, between |z| = zNear and
   * |z| = zFar, leaving the centre of the route completely clear.
   */
  /**
   * Largest XZ half-extent each clutter prop occupies, used both to keep a prop
   * inside the band it was asked for and to stop two props interpenetrating.
   * Generous on purpose - an over-estimate only spaces the roof out a little.
   */
  private clutterRadius(kind: number): number {
    if (kind < 0.34) return 1.35; // acUnit
    if (kind < 0.56) return 1.75; // grate panel
    if (kind < 0.72) return 0.75; // ventBox
    if (kind < 0.86) return 1.5; // skylight
    if (kind < 0.94) return 0.5; // flagPole
    return 1.1; // serviceMast
  }

  /**
   * Scatters roof clutter inside a band, rejecting placements that overlap
   * something already there or that would hang over the deck edge.
   *
   * Both of those were real defects rather than cosmetic ones: interpenetrating
   * solid colliders produced a volume that `tryVault`'s `boxFits` check refused,
   * which stopped a sprinting player dead in front of an obstacle the level was
   * inviting them to vault; and a skylight placed at the outer edge of the band
   * overhung the roof and pushed its panel through the parapet.
   */
  private dressDeck(
    x0: number,
    x1: number,
    top: number,
    zNear: number,
    zFar: number,
    count: number,
  ): void {
    const placed: Array<{ x: number; z: number; r: number }> = [];
    for (let i = 0; i < count; i++) {
      const kind = this.rng();
      const r = this.clutterRadius(kind);
      // Keep the whole footprint inside the requested band.
      const lo = zNear + r;
      const hi = zFar - r;
      if (hi <= lo) continue;

      let x = 0;
      let z = 0;
      let ok = false;
      for (let attempt = 0; attempt < 12 && !ok; attempt++) {
        x = x0 + r + this.rng() * Math.max(0, x1 - x0 - r * 2);
        const side = this.rng() < 0.5 ? -1 : 1;
        z = side * (lo + this.rng() * (hi - lo));
        ok = true;
        for (const q of placed) {
          const need = q.r + r + 0.35;
          if (Math.abs(q.x - x) < need && Math.abs(q.z - z) < need) {
            ok = false;
            break;
          }
        }
      }
      if (!ok) continue;
      placed.push({ x, z, r });

      if (kind < 0.34) this.acUnit(x, top, z);
      else if (kind < 0.56) this.grate(x, top, z);
      else if (kind < 0.72) this.ventBox(x, top, z);
      else if (kind < 0.86) this.skylight(x, top, z);
      else if (kind < 0.94) this.flagPole(x, top, z);
      else this.serviceMast(x, top, z);
    }
  }

  /** White air-conditioning box with a dark grille lid. */
  private acUnit(x: number, top: number, z: number): void {
    const w = 1.4 + this.rng() * 0.9;
    const d = 1.1 + this.rng() * 0.7;
    const h = 0.9 + this.rng() * 0.5;
    this.solidB(
      this.mats.wallPanel,
      x - w / 2,
      x + w / 2,
      top,
      top + h,
      z - d / 2,
      z + d / 2,
      F_SOLID,
      'ac',
    );
    this.propB(
      this.mats.grate,
      x - w / 2 + 0.14,
      x + w / 2 - 0.14,
      top + h,
      top + h + 0.08,
      z - d / 2 + 0.14,
      z + d / 2 - 0.14,
    );
  }

  /** Dark perforated panel set flush into the deck (see ref-2). Visual only. */
  private grate(x: number, top: number, z: number): void {
    const s = 2.0 + this.rng() * 1.6;
    this.propB(
      this.mats.grate,
      x - s / 2,
      x + s / 2,
      top + FLUSH_LO,
      top + FLUSH_HI,
      z - s / 2,
      z + s / 2,
    );
  }

  private ventBox(x: number, top: number, z: number): void {
    const s = 0.7 + this.rng() * 0.5;
    this.solidB(
      this.mats.metalLight,
      x - s / 2,
      x + s / 2,
      top,
      top + s,
      z - s / 2,
      z + s / 2,
      F_SOLID,
      'vent',
    );
    this.propCyl(this.mats.metalDark, x, top + s + 0.35, z, 0.17, 0.7);
  }

  /**
   * Translucent roof light. The collider is only 0.30 m tall - under
   * STEP_HEIGHT (0.36) - so a sprinting player steps straight over it rather
   * than being stopped dead by scenery.
   */
  private skylight(x: number, top: number, z: number): void {
    const s = 1.8 + this.rng() * 0.9;
    this.solidB(
      this.mats.concrete,
      x - s / 2,
      x + s / 2,
      top,
      top + 0.3,
      z - s / 2,
      z + s / 2,
      F_SOLID | F_NO_CLIMB,
      'skylight',
    );
    this.propB(
      this.mats.skylight,
      x - s / 2 + 0.16,
      x + s / 2 - 0.16,
      top + 0.3,
      top + 0.36,
      z - s / 2 + 0.16,
      z + s / 2 - 0.16,
    );
  }

  /** Small red pennant on a thin pole - the skyline detail from ref-2. */
  private flagPole(x: number, top: number, z: number): void {
    this.propCyl(this.mats.metalLight, x, top + 1.35, z, 0.04, 2.7);
    const dir = this.rng() < 0.5 ? -1 : 1;
    this.propB(
      this.mats.red,
      x - 0.015,
      x + 0.015,
      top + 2.0,
      top + 2.5,
      dir > 0 ? z : z - 0.9,
      dir > 0 ? z + 0.9 : z,
    );
  }

  /**
   * Red pipe mast carrying a red service cabinet - the signature silhouette of
   * the reference shot. All thin props, so no collider at all.
   *
   * Because there is no collider, nothing on this mast may occupy the volume a
   * standing player's body and camera pass through: the cabinet hangs from
   * top + 2.0 (just clear of PLAYER_HEIGHT_STAND = 1.8, and well clear of
   * EYE_HEIGHT_STAND = 1.62) rather than top + 1.5, which used to put the eye
   * point *inside* a solid-looking red box. The pipes are 0.17 m across, thin
   * enough to read as pipes you brush past.
   */
  private serviceMast(x: number, top: number, z: number): void {
    const h = 4.6;
    this.propB(this.mats.redDark, x - 0.9, x + 0.9, top + FLUSH_LO, top + 0.07, z - 0.9, z + 0.9);
    for (let i = 0; i < 4; i++) {
      const ox = i < 2 ? -0.55 : 0.55;
      const oz = i % 2 === 0 ? -0.55 : 0.55;
      this.propCyl(this.mats.red, x + ox, top + h / 2, z + oz, 0.085, h);
    }
    this.propB(this.mats.red, x - 0.64, x + 0.64, top + 2.5, top + 2.62, z - 0.64, z - 0.46);
    this.propB(this.mats.red, x - 0.64, x + 0.64, top + 2.5, top + 2.62, z + 0.46, z + 0.64);
    this.solidB(
      this.mats.red,
      x - 0.52,
      x + 0.52,
      top + 2.0,
      top + 3.4,
      z - 0.42,
      z + 0.42,
      F_SOLID | F_NO_CLIMB,
      'mast-cabinet',
    );
    this.propB(this.mats.grate, x - 0.4, x + 0.4, top + 2.12, top + 3.28, z + 0.42, z + 0.46);
  }

  /* ======================================================================
   * SECTION 1   x -8 -> 60   Tutorial roof
   * Wide, flat and forgiving: one red crate to vault, one 4.5 m gap, one red
   * duct to slide under. Taught by object shape, not by a wall of text.
   * ==================================================================== */

  private buildSection1(): void {
    const top = 44;

    // --- roof A: the spawn deck, z +/- 14 -----------------------------
    this.roofBuilding(-8, 28, -14, 14, top, 'roof-a', 'WSN');

    // Red rooftop door on the back wall: Mirror's Edge grammar for "you came
    // from there, now go the other way".
    this.propB(this.mats.red, -7.5, -7.3, top, top + 2.1, -1.1, 1.1);
    this.propB(this.mats.redDark, -7.52, -7.44, top + 0.9, top + 1.1, 0.55, 0.95);

    // Red vault crate: 1.0 m tall (inside VAULT_MIN/MAX_HEIGHT 0.40..1.30) and
    // 1.1 m deep (well under VAULT_MAX_DEPTH 2.2), so E - or simply sprinting
    // into it - carries you straight over. Plain F_SOLID: it IS a climb target.
    this.solidB(this.mats.red, 13.4, 14.5, top, top + 1.0, -4.0, 4.0, F_SOLID, 'vault-crate');
    this.propB(this.mats.redDark, 13.35, 14.55, top + 1.0, top + 1.08, -4.05, 4.05);
    // Flanking AC units make the crate the obvious middle line.
    this.acUnit(13.9, top, -6.2);
    this.acUnit(13.9, top, 6.2);

    // Take-off for the 4.5 m gap at x = 28.
    this.takeoffEdge(28, -7, 7, top, [-14, 14]);

    this.dressDeck(-5, 11, top, 6.5, 11.5, 9);
    this.dressDeck(17, 25, top, 6.5, 11.5, 6);

    // --- roof B: the slide lesson -------------------------------------
    // GAP 28.0 -> 32.5 = 4.5 m, flat. Landing depth 27.5 m.
    this.roofBuilding(32.5, 60, -10, 10, top, 'roof-b', 'SN');
    this.slideDuct(44, 2.0, -10, 10, top, 'duct-s1');
    this.takeoffEdge(60, -7, 7, top, [-10, 10]);
    this.dressDeck(35.5, 41, top, 5.5, 8.4, 5);
    this.dressDeck(47.5, 58, top, 5.5, 8.4, 7);
  }

  /* ======================================================================
   * SECTION 2   x 60 -> 150   Rooftop jumps
   * Four roofs at four heights, gaps 4.5 - 6.0 m. The only upward step
   * (+1.2 m) is on the shortest gap, where the jump arc is still 0.36 m clear.
   * ==================================================================== */

  private buildSection2(): void {
    // GAP 60.0 -> 65.0 = 5.0 m, dropping 44 -> 42.
    this.roofBuilding(65, 79, -10, 10, 42, 'roof-c', 'SN');
    this.takeoffEdge(79, -7, 7, 42, [-10, 10]);
    this.dressDeck(68, 76, 42, 5.5, 8.4, 6);

    // GAP 79.0 -> 83.5 = 4.5 m, rising 42 -> 43.2. At 4.5 m of travel the
    // sprint arc is 1.56 m high, so the +1.2 m lip clears by 0.36 m.
    // Widened to z +/-10 to match roof-c. At z +/-9 its parapets (inner face
    // at |z| = 8.55) presented an end face to the landing edge, so a jump from
    // the part of roof-c between centre |z| = 8.20 and 9.20 - all of it
    // walkable, and aimed at a roof that looked like it was there - was
    // stopped in mid-air 0.35 m short of the deck and fell. With both roofs
    // 20 m wide the blocked bands line up exactly and there is no such lane.
    this.roofBuilding(83.5, 97, -10, 10, 43.2, 'roof-d', 'SN');
    this.takeoffEdge(97, -6, 6, 43.2, [-10, 10]);
    this.dressDeck(86.5, 94, 43.2, 5.0, 7.4, 5);

    // GAP 97.0 -> 102.5 = 5.5 m, dropping 43.2 -> 40.5.
    this.roofBuilding(102.5, 118, -11, 11, 40.5, 'roof-e', 'SN');
    this.takeoffEdge(118, -8, 8, 40.5, [-11, 11]);
    this.dressDeck(105.5, 115, 40.5, 5.5, 9.4, 7);
    this.serviceMast(109, 40.5, -8.2);

    // GAP 118.0 -> 124.0 = 6.0 m, the widest normal gap in the level, dropping
    // 40.5 -> 38.0 so the extra fall time makes it comfortable.
    this.roofBuilding(124, 148, -12, 12, 38, 'roof-f', 'SN');
    // roof-f is 24 m wide but the corridor it feeds (section 3) is only
    // walkable between centre z = +/-7.65, because the funnel walls stand at
    // |z| = 8..9 from the landing edge onward. So the take-off edge is closed
    // off outside that band and the red lip stops inside it: a runner who has
    // drifted wide is stopped on a 24 m deck by a visible parapet instead of
    // being invited off the lip into the funnel's end face.
    this.parapetX(7.9, 11.55, 148, -1, 38);
    this.parapetX(-11.55, -7.9, 148, -1, 38);
    this.takeoffEdge(148, -7.5, 7.5, 38, [-12, 12]);
    this.dressDeck(127, 145, 38, 5.5, 10.4, 10);
  }

  /* ======================================================================
   * SECTION 3   x 150 -> 220   Slide gauntlet
   * One long corridor walled on both sides, four red ducts in two pairs.
   * Nothing on the floor slows you down, so a good run is one long slide, a
   * stand-up and a second long slide.
   * ==================================================================== */

  private buildSection3(): void {
    const top = 38;
    // GAP 148.0 -> 153.0 = 5.0 m, flat.
    this.roofBuilding(153, 213, -9, 9, top, 'roof-g');

    // Funnelling side walls. F_NO_CLIMB and deliberately NOT F_WALLRUN: there
    // is exactly one wall-run surface in this level and it is not here.
    for (const s of [-1, 1]) {
      this.solidB(
        this.mats.wallPanel,
        153,
        213,
        top,
        top + 3.0,
        s < 0 ? -9 : 8,
        s < 0 ? -8 : 9,
        F_SOLID | F_NO_CLIMB,
        'funnel',
      );
      this.propB(
        this.mats.concrete,
        153,
        213,
        top + 3.0,
        top + 3.16,
        s < 0 ? -9.06 : 7.94,
        s < 0 ? -7.94 : 9.06,
      );
    }

    // Two pairs of ducts. 9 m apart inside a pair (one slide clears both),
    // 15 m between the pairs (time to stand up and sprint again). They span
    // the full corridor width, so there is no way around them.
    this.slideDuct(166, 2.0, -8, 8, top, 'duct-s3a');
    this.slideDuct(175, 2.0, -8, 8, top, 'duct-s3b');
    this.slideDuct(190, 2.0, -8, 8, top, 'duct-s3c');
    this.slideDuct(199, 2.0, -8, 8, top, 'duct-s3d');

    // Clutter only in the narrow strips beside the walls.
    this.dressDeck(156, 163, top, 5.8, 6.9, 4);
    this.dressDeck(169, 172, top, 5.8, 6.9, 2);
    this.dressDeck(179, 187, top, 5.8, 6.9, 4);
    this.dressDeck(193, 196, top, 5.8, 6.9, 2);
    this.dressDeck(203, 211, top, 5.8, 6.9, 4);
    // Flush grates down the centre line - cosmetic, perfectly flat.
    for (const x of [161, 182, 196, 208]) this.grate(x, top, 0);
  }

  /* ======================================================================
   * SECTION 4   x 220 -> 285   The wall run
   * The roof narrows to a 2.6 m ledge whose +Z edge is flush with a 20 m red
   * wall. You take off at x = 221 and the next roof does not begin until
   * x = 232.5 - an 11.5 m gap against a 7.1 m jump. The only way across is to
   * stay on the red.
   * ==================================================================== */

  private buildSection4(): void {
    const top = 38;

    // The take-off ledge: a narrow finger of the same building, hugging the
    // wall-run face at z = +1.0.
    //
    // Its clear width is 1.40 m and that number is not arbitrary. The wall-run
    // probe reaches WALLRUN_PROBE_DIST (1.05 m) from the player's CENTRE, and
    // PLAYER_RADIUS (0.35 m) of any walkway is unreachable body, so the widest
    // catwalk on which EVERY running line can still latch the wall is
    // WALLRUN_PROBE_DIST + PLAYER_RADIUS = 1.40 m. A wider ledge would let a
    // player run a perfectly sensible centre line, fail to latch, and drop
    // into a gap that cannot be crossed any other way.
    this.roofBuilding(213, 221, -0.40, 1.0, top, 'ledge-g2');
    // Red floor strip hugging the wall side - it points straight at the wall.
    this.propB(this.mats.red, 213, 221, top + LIP_LO, top + LIP_HI, 0.25, 1.0);
    // Red kerb along the open side. Deliberately a LOW lip, not a railing:
    // a railing here is tall enough to jump onto, and a standable surface
    // beside a wall-run face lets the player re-latch over and over and climb
    // the wall. The lip is under STEP_HEIGHT so it never trips a runner.
    this.propB(this.mats.red, 213, 221, top + LIP_LO, top + LIP_HI, -0.40, -0.16);
    this.takeoffEdge(221, -0.40, 1.0, top);

    // Railings closing off the rest of the roof-G edge, so the ledge reads as
    // *the* way on without resorting to invisible walls. The +Z rail only has
    // to cover z = 5..9: from z = 1 to 5 the wall-run wall itself (which now
    // starts at x = 213, see below) is the thing standing in the way.
    this.guardRailZ(-9, -0.40, 213, top);
    this.guardRailZ(5.0, 9, 213, top);

    // --- the wall -----------------------------------------------------
    // 21 m long, its face dead flush with the ledge edge at z = +1.0, rising
    // 6 m above the deck (WALLRUN_MIN_WALL_HEIGHT is 2.0). F_WALLRUN is set
    // explicitly: this is the one surface in the level that exists for it.
    // With the ledge touching the face the player can latch on the very first
    // airborne frame, which is what makes an 11.5 m crossing reliable.
    //
    // It starts at x = 213, i.e. at the very first centimetre of the ledge and
    // flush with roof-G's end face, NOT at 214. A stretch of ledge with no
    // wall beside it silently widens the running lane from centre z <= 0.65 to
    // centre z <= 1.35, and then the wall's end cap pins anyone in that extra
    // 0.7 m and shoves them off the 1.4 m catwalk - on the exact line the red
    // floor strip and the section hint ("hold toward the wall") ask for.
    this.solidB(
      this.mats.wallWhite,
      213,
      234,
      BASE_Y,
      44,
      1.0,
      5.0,
      // F_NO_CLIMB matters as much as F_WALLRUN here: without it the player
      // can mantle onto the top of the very wall they are supposed to run
      // along, land on it, and wander off the side of the route.
      F_SOLID | F_WALLRUN | F_NO_CLIMB,
      'wallrun-main',
    );
    // The red face, painted into the surface rather than stuck onto it. It
    // runs the full length of the wall, so the painted run line starts exactly
    // where the ledge does.
    this.propB(this.mats.red, 213, 234, 37.6, 43.6, 0.92, 1.0);
    this.propB(this.mats.redDark, 213, 234, 43.6, 43.78, 0.9, 1.02);
    this.propB(this.mats.redDark, 213, 234, 37.42, 37.6, 0.9, 1.02);
    // Glass banding lower down so it reads as a building, not a floating slab.
    for (let i = 0; i < 3; i++) {
      const yT = 35.0 - i * 3.6;
      this.propB(this.mats.glass, 215, 232, yT - 2.3, yT, 0.91, 1.01);
    }

    // --- landing roof -------------------------------------------------
    // Deck at 37.0, one metre below take-off and 33.5 m deep: you can come off
    // the wall anywhere along it and still be fine.
    this.roofBuilding(232.5, 266, -10, 9, 37, 'roof-h', 'SN');
    this.takeoffEdge(266, -7, 7, 37, [-10, 9]);
    this.dressDeck(238, 263, 37, 5.5, 7.9, 11);
  }

  /* ======================================================================
   * SECTION 5   x 285 -> 370   Combination
   * Sprint, vault the red barrier, take the 6 m gap (with a short red wall
   * alongside for a faster, straighter line), slide the duct, mantle the 2 m
   * ledge, then jump 5.5 m off the top of it.
   * ==================================================================== */

  private buildSection5(): void {
    // GAP 266.0 -> 271.0 = 5.0 m, flat at 37.
    this.roofBuilding(271, 292, -10, 10, 37, 'roof-i', 'SN');

    // Red vault barrier: 1.0 m tall, 0.7 m deep, spanning the full deck so it
    // cannot be walked around. Deliberately NOT F_NO_CLIMB - it is a vault.
    this.solidB(this.mats.red, 283.65, 284.35, 37, 38.0, -10, 10, F_SOLID, 'vault-barrier');
    this.propB(this.mats.redDark, 283.6, 284.4, 38.0, 38.09, -10, 10);
    // The take-off lip stops at z = 0.6 instead of running the full width of
    // the deck: the wall-run wall below occupies z = 1.0..5.0 from x = 292
    // onward, so a runner whose centre is past z = 0.65 walks into its end
    // face instead of taking off. Painting that band red would promise a lane
    // the geometry refuses. z = 0.6 is the last centre line whose 0.35 m body
    // clears the wall face.
    this.takeoffEdge(292, -7, 0.6, 37, [-10]);
    this.dressDeck(274, 282, 37, 5.5, 8.4, 5);
    this.dressDeck(286.5, 290, 37, 5.5, 8.4, 3);

    // Short red wall-run wall beside the 6.0 m gap. Optional - the gap is
    // jumpable - but holding the wall is faster and lines you up for the duct.
    // Its west end is flush with the roof-i take-off edge at x = 292, never
    // past it: an end cap that overhangs the edge stops the player while they
    // are already half off the deck, with the floor they would need in order
    // to back up no longer under their feet.
    this.solidB(
      this.mats.wallWhite,
      292,
      302.5,
      BASE_Y,
      41,
      1.0,
      5.0,
      // See wallrun-main: run along it, never climb onto it.
      F_SOLID | F_WALLRUN | F_NO_CLIMB,
      'wallrun-short',
    );
    this.propB(this.mats.red, 292, 302.5, 36.6, 40.6, 0.92, 1.0);
    this.propB(this.mats.redDark, 292, 302.5, 40.6, 40.78, 0.9, 1.02);
    for (let i = 0; i < 2; i++) {
      const yT = 34.5 - i * 3.6;
      this.propB(this.mats.glass, 294, 301, yT - 2.3, yT, 0.91, 1.01);
    }

    // GAP 292.0 -> 298.0 = 6.0 m, dropping 37 -> 36.
    this.roofBuilding(298, 330, -9, 9, 36, 'roof-j');
    // Parapets stop where the raised ledge takes over.
    this.parapetZ(298, 320, -9, 1, 36);
    this.parapetZ(298, 320, 9, -1, 36);

    this.slideDuct(312, 2.0, -9, 9, 36, 'duct-s5');
    this.dressDeck(301, 309, 36, 5.0, 7.4, 5);

    // 2.0 m mantle ledge spanning the full deck: too high to jump onto (the
    // apex is 1.6 m) but inside MANTLE_MAX_HEIGHT 2.25, so you jump at it and
    // pull up. Red front face so the move is legible at speed.
    this.solidB(this.mats.roofWhite, 320, 330, 36, 38, -9, 9, F_SOLID, 'mantle-ledge');
    this.propB(this.mats.red, 319.9, 320.0, 36.2, 38.0, -5.5, 5.5);
    this.propB(this.mats.redDark, 319.88, 320.02, 37.86, 38.0, -5.6, 5.6);
    this.kerb(320, 330, -9, 9, 38);
    this.parapetZ(320, 330, -9, 1, 38);
    this.parapetZ(320, 330, 9, -1, 38);
    this.takeoffEdge(330, -7, 7, 38, [-9, 9]);
    this.dressDeck(322.5, 328, 38, 5.0, 7.4, 3);

    // GAP 330.0 -> 335.5 = 5.5 m, dropping 38 -> 36.5.
    this.roofBuilding(335.5, 372, -8, 8, 36.5, 'roof-k', 'SN');
    this.dressDeck(339, 369, 36.5, 4.8, 6.6, 11);
  }

  /* ======================================================================
   * SECTION 6   x 370 -> 440   Final sprint
   * A 20 m bridge barely three metres wide, two quick 5 m gaps, and the gate.
   * Returns the animated finish banner mesh.
   * ==================================================================== */

  private buildSection6(): THREE.Mesh {
    const top = 36.5;

    // Roof K ends at 372; everything except the bridge mouth is railed off.
    this.guardRailZ(-8, -1.7, 372, top);
    this.guardRailZ(1.7, 8, 372, top);

    // --- the bridge ---------------------------------------------------
    // A 0.9 m deck slab, not a building: there is nothing underneath it but
    // 36 m of air, which is exactly the point. Plain F_SOLID (no F_NO_CLIMB)
    // so a slightly short jump can still be saved with a mantle.
    this.solidB(this.mats.roofWhite, 372, 392, top - 0.9, top, -1.7, 1.7, F_SOLID, 'bridge');
    this.propB(this.mats.concrete, 372, 392, top + FLUSH_LO, top + 0.03, -1.7, -1.35);
    this.propB(this.mats.concrete, 372, 392, top + FLUSH_LO, top + 0.03, 1.35, 1.7);
    this.propB(this.mats.red, 372, 390.6, top + LIP_LO, top + LIP_HI, -1.7, -1.45);
    this.propB(this.mats.red, 372, 390.6, top + LIP_LO, top + LIP_HI, 1.45, 1.7);
    // Red underslung truss.
    for (const z of [-1.35, 1.35]) {
      this.propB(this.mats.red, 372, 392, top - 1.5, top - 1.2, z - 0.15, z + 0.15);
    }
    for (let x = 373.5; x < 392; x += 3.5) {
      this.propB(this.mats.redDark, x - 0.12, x + 0.12, top - 1.5, top - 0.9, -1.35, 1.35);
    }
    this.takeoffEdge(392, -1.7, 1.7, top);

    // GAP 392.0 -> 397.0 = 5.0 m, flat.
    this.roofBuilding(397, 410, -6, 6, top, 'roof-l', 'SN');
    this.takeoffEdge(410, -5, 5, top, [-6, 6]);
    this.dressDeck(400, 407, top, 4.0, 5.0, 3);

    // GAP 410.0 -> 415.0 = 5.0 m, flat. The finish deck.
    this.roofBuilding(415, 448, -10, 10, top, 'roof-m', 'SNE');
    this.dressDeck(418, 427, top, 6.0, 8.4, 5);
    this.dressDeck(434, 445, top, 6.0, 8.4, 6);

    return this.buildFinishGate(top);
  }

  /** Tall glowing red finish gate spanning the route at x = 430. */
  private buildFinishGate(top: number): THREE.Mesh {
    const x = 430;
    const h = 8.0;
    for (const z of [-5.0, 5.0]) {
      this.solidB(
        this.gateMaterial,
        x - 0.5,
        x + 0.5,
        top,
        top + h,
        z - 0.45,
        z + 0.45,
        F_SOLID | F_NO_CLIMB,
        'finish-post',
      );
      this.propB(this.mats.redDark, x - 0.85, x + 0.85, top + FLUSH_LO, top + 0.16, z - 0.8, z + 0.8);
    }
    this.solidB(
      this.gateMaterial,
      x - 0.5,
      x + 0.5,
      top + h - 1.0,
      top + h,
      -5.45,
      5.45,
      F_SOLID | F_NO_CLIMB,
      'finish-lintel',
    );
    // Painted run-through strip, so the line is unmistakable from the bridge.
    this.propB(this.mats.red, x - 1.4, x + 1.4, top + LIP_LO, top + LIP_HI, -5.0, 5.0);

    this.gateBannerBaseY = top + h - 1.95;
    return this.prop(this.gateMaterial, x, this.gateBannerBaseY, 0, 0.3, 1.5, 8.4);
  }

  /* ======================================================================
   * Checkpoints: the start, plus one at the head of sections 2 - 6.
   * ==================================================================== */

  private buildCheckpoints(): void {
    this.addCheckpoint(0, 'START', 3, 44, 13.5, 3.6);
    this.addCheckpoint(1, 'SECTION 2 - ROOFTOP JUMPS', 54, 44, 9.6, 3.6);
    this.addCheckpoint(2, 'SECTION 3 - SLIDE GAUNTLET', 158, 38, 8.4, 3.4);
    this.addCheckpoint(3, 'SECTION 4 - WALL RUN', 206, 38, 8.4, 3.4);
    this.addCheckpoint(4, 'SECTION 5 - COMBINATION', 278, 37, 9.6, 3.6);
    this.addCheckpoint(5, 'SECTION 6 - FINAL SPRINT', 358, 36.5, 7.6, 3.2);
  }

  /**
   * One gate: two red pylons you run between, plus the trigger volume. The
   * volume spans the full width of the deck and is 9.2 m tall, so a jumping,
   * sliding or wall-running player cannot slip past it. Every gate sits a long
   * way back from the next take-off edge so a respawn still has a run-up.
   */
  private addCheckpoint(
    index: number,
    name: string,
    x: number,
    top: number,
    triggerHalfZ: number,
    pylonZ: number,
  ): void {
    // Its own material clone, so pending and reached gates can glow apart.
    const mat = this.mats.redEmissive.clone();
    const pylonBaseY = top + 0.18 + PYLON_H / 2;
    const pylons: THREE.Mesh[] = [];
    for (const z of [-pylonZ, pylonZ]) {
      this.propCyl(this.mats.redDark, x, top + 0.09, z, 0.42, 0.18);
      pylons.push(this.propCyl(mat, x, pylonBaseY, z, PYLON_R, PYLON_H));
    }
    const barBaseY = top + 0.18 + PYLON_H + 0.14;
    const bar = this.prop(mat, x, barBaseY, 0, 0.26, 0.28, pylonZ * 2);
    // Painted strip across the deck between the pylons.
    this.prop(mat, x, top + (FLUSH_LO + FLUSH_HI) / 2, 0, 1.1, FLUSH_HI - FLUSH_LO, pylonZ * 2);

    this.checkpoints.push({
      index,
      name,
      spawnX: x,
      spawnY: top,
      spawnZ: 0,
      spawnYaw: 0,
      minX: x - 2.2,
      minY: top - 1.2,
      minZ: -triggerHalfZ,
      maxX: x + 2.2,
      maxY: top + 8.0,
      maxZ: triggerHalfZ,
    });
    this.checkpointVisuals.push({ index, material: mat, pylons, pylonBaseY, bar, barBaseY });
  }

  /* ====================================================================== */

  /** Per-frame prop animation. `time` is seconds since the run started. */
  update(time: number): void {
    // Finish gate: a slow, calm emissive breath - visible three roofs away.
    this.gateMaterial.emissiveIntensity = 0.8 + 0.5 * (0.5 + 0.5 * Math.sin(time * 1.25));
    this.gateBanner.position.y = this.gateBannerBaseY + 0.1 * Math.sin(time * 0.85);
    // Checkpoint cross-bars float gently. CheckpointSystem owns the pylons
    // themselves, so reached and pending gates can read differently.
    for (let i = 0; i < this.checkpointVisuals.length; i++) {
      const v = this.checkpointVisuals[i];
      v.bar.position.y = v.barBaseY + 0.07 * Math.sin(time * 1.5 + i * 0.7);
    }
  }

  dispose(): void {
    // Geometries and base materials belong to MaterialLibrary; only the
    // per-gate clones made in here are ours to free.
    this.gateMaterial.dispose();
    for (const v of this.checkpointVisuals) v.material.dispose();
    this.checkpointVisuals.length = 0;
    this.checkpoints.length = 0;
    this.group.clear();
    this.collision.clear();
  }
}
