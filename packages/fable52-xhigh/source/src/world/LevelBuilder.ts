import { NO_MANTLE, NO_VAULT, NO_WALLRUN } from './CollisionWorld';
import {
  FACE_ALL,
  FACE_NY,
  FACE_PY,
  FACE_SIDES,
} from './LevelTypes';
import type {
  CheckpointDef,
  DecalKind,
  Footprint,
  LevelDefinition,
  MatKey,
  Region,
  RouteAct,
} from './LevelTypes';
import { Palette } from './Palette';

export type TowerStyle = 'white' | 'dark' | 'glass' | 'panel';
export type Side = 'n' | 's' | 'e' | 'w';

const STYLE_MAT: Record<TowerStyle, MatKey> = {
  white: 'facade',
  dark: 'facadeDark',
  glass: 'glass',
  panel: 'panel',
};

/** Open stretches along each edge of a roof, as [from, to] along that edge. */
export interface EdgeOpenings {
  n?: Array<[number, number]> | 'open';
  s?: Array<[number, number]> | 'open';
  e?: Array<[number, number]> | 'open';
  w?: Array<[number, number]> | 'open';
}

/**
 * Small construction kit for the level. Each method adds the visual pieces
 * and the matching collision boxes for one kind of rooftop object, so what
 * the player sees is always what they collide with.
 */
export class LevelBuilder {
  readonly def: LevelDefinition;

  constructor(baseY: number, mistY: number) {
    this.def = {
      pieces: [],
      skyline: [],
      solids: [],
      cylinders: [],
      decals: [],
      checkpoints: [],
      hints: [],
      finish: { x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 },
      footprints: [],
      route: [],
      mistY,
      baseY,
    };
  }

  // --- primitives ------------------------------------------------------------

  piece(
    mat: MatKey,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    faces = FACE_ALL,
    ao = 0,
    shadow = true,
  ): void {
    this.def.pieces.push({ mat, x0, y0, z0, x1, y1, z1, faces, ao, shadow });
  }

  solid(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    flags = 0,
  ): void {
    this.def.solids.push({ x0, y0, z0, x1, y1, z1, flags });
  }

  /** A visible box that also collides. */
  block(
    mat: MatKey,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    flags = 0,
    ao = 0.22,
  ): void {
    this.piece(mat, x0, y0, z0, x1, y1, z1, FACE_ALL, ao);
    this.solid(x0, y0, z0, x1, y1, z1, flags);
  }

  decal(
    kind: DecalKind,
    cx: number,
    cy: number,
    cz: number,
    ux: number,
    uy: number,
    uz: number,
    vx: number,
    vy: number,
    vz: number,
    color: number,
    opacity: number,
    text?: string,
  ): void {
    this.def.decals.push({ kind, cx, cy, cz, ux, uy, uz, vx, vy, vz, color, opacity, text });
  }

  /** A decal lying on a roof. `dirX/dirZ` is the direction its top points in. */
  floorDecal(
    kind: DecalKind,
    x: number,
    y: number,
    z: number,
    width: number,
    length: number,
    dirX: number,
    dirZ: number,
    color: number,
    opacity: number,
    text?: string,
  ): void {
    const hw = width / 2;
    const hl = length / 2;
    this.decal(
      kind,
      x,
      y + 0.012,
      z,
      -dirZ * hw,
      0,
      dirX * hw,
      dirX * hl,
      0,
      dirZ * hl,
      color,
      opacity,
      text,
    );
  }

  /** Soft contact shadow under a rooftop object. */
  contactShadow(x0: number, z0: number, x1: number, z1: number, y: number, strength = 0.4): void {
    const m = 0.55;
    this.def.decals.push({
      kind: 'ao',
      cx: (x0 + x1) / 2,
      cy: y + 0.008,
      cz: (z0 + z1) / 2,
      ux: (x1 - x0) / 2 + m,
      uy: 0,
      uz: 0,
      vx: 0,
      vy: 0,
      vz: -((z1 - z0) / 2 + m),
      color: 0x0a1626,
      opacity: strength,
    });
  }

  // --- buildings -------------------------------------------------------------

  /** A full building from the base of the city up to `top`, with a walkable roof. */
  tower(
    fp: Footprint,
    style: TowerStyle,
    roofMat: MatKey = 'roof',
    crown = 0,
    collide = true,
  ): void {
    const { x0, z0, x1, z1, top } = fp;
    const base = this.def.baseY;
    this.piece(STYLE_MAT[style], x0, base, z0, x1, top, z1, FACE_SIDES, 0, true);
    this.piece(roofMat, x0, top - 0.3, z0, x1, top, z1, FACE_PY, 0, true);
    // A dark band under the roof line gives every building a crisp edge.
    const bandH = style === 'glass' ? 1.1 : 0.42;
    const o = 0.07;
    this.piece('slate', x0 - o, top - bandH, z0 - o, x1 + o, top - 0.02, z1 + o, FACE_SIDES | FACE_PY | FACE_NY, 0, false);
    if (crown > 0) {
      // Set-back plant level on top, for a more interesting skyline.
      const inset = Math.min(3.2, (x1 - x0) * 0.2, (z1 - z0) * 0.2);
      const cm: MatKey = style === 'glass' ? 'slate' : 'panel';
      this.piece(cm, x0 + inset, top, z0 + inset, x1 - inset, top + crown, z1 - inset, FACE_ALL & ~FACE_NY, 0.12);
      if (collide) this.solid(x0 + inset, top, z0 + inset, x1 - inset, top + crown, z1 - inset);
    }
    if (collide) this.solid(x0, base, z0, x1, top, z1);
    this.def.footprints.push(fp);
  }

  /** Low kerbs around a roof, leaving the listed stretches open. */
  edges(fp: Footprint, open: EdgeOpenings = {}): void {
    const t = 0.3;
    const h = 0.32;
    const y = fp.top;
    const run = (side: Side, from: number, to: number): void => {
      const gaps = open[side];
      if (gaps === 'open') return;
      const list = (gaps ?? []).slice().sort((a, b) => a[0] - b[0]);
      let cursor = from;
      const emit = (a: number, b: number): void => {
        if (b - a < 0.25) return;
        if (side === 'n') this.block('concrete', a, y, fp.z0, b, y + h, fp.z0 + t, NO_WALLRUN, 0.18);
        else if (side === 's') this.block('concrete', a, y, fp.z1 - t, b, y + h, fp.z1, NO_WALLRUN, 0.18);
        else if (side === 'w') this.block('concrete', fp.x0, y, a, fp.x0 + t, y + h, b, NO_WALLRUN, 0.18);
        else this.block('concrete', fp.x1 - t, y, a, fp.x1, y + h, b, NO_WALLRUN, 0.18);
      };
      for (const [a, b] of list) {
        emit(cursor, Math.min(a, to));
        cursor = Math.max(cursor, b);
      }
      emit(cursor, to);
    };
    run('n', fp.x0, fp.x1);
    run('s', fp.x0, fp.x1);
    run('w', fp.z0 + t, fp.z1 - t);
    run('e', fp.z0 + t, fp.z1 - t);
  }

  /** Guard rail along an axis-aligned line. */
  railing(xa: number, za: number, xb: number, zb: number, y: number): void {
    const alongX = Math.abs(xb - xa) > Math.abs(zb - za);
    const a0 = alongX ? Math.min(xa, xb) : Math.min(za, zb);
    const a1 = alongX ? Math.max(xa, xb) : Math.max(za, zb);
    const c = alongX ? za : xa;
    const h = 1.05;
    const count = Math.max(1, Math.round((a1 - a0) / 1.9));
    const step = (a1 - a0) / count;
    for (let i = 0; i <= count; i++) {
      const a = a0 + i * step;
      if (alongX) this.piece('dark', a - 0.035, y, c - 0.035, a + 0.035, y + h, c + 0.035);
      else this.piece('dark', c - 0.035, y, a - 0.035, c + 0.035, y + h, a + 0.035);
    }
    for (const ry of [h, h * 0.52]) {
      if (alongX) this.piece('metal', a0, y + ry - 0.035, c - 0.03, a1, y + ry + 0.035, c + 0.03);
      else this.piece('metal', c - 0.03, y + ry - 0.035, a0, c + 0.03, y + ry + 0.035, a1);
    }
    if (alongX) this.solid(a0, y, c - 0.05, a1, y + h, c + 0.05, NO_WALLRUN);
    else this.solid(c - 0.05, y, a0, c + 0.05, y + h, a1, NO_WALLRUN);
  }

  // --- rooftop objects -------------------------------------------------------

  /** Air handling unit: plinth, louvred body, dark fan grille on top. */
  acUnit(x0: number, z0: number, x1: number, z1: number, y: number, h: number): void {
    this.piece('slate', x0 - 0.06, y, z0 - 0.06, x1 + 0.06, y + 0.1, z1 + 0.06, FACE_ALL & ~FACE_NY);
    this.piece('unit', x0, y + 0.1, z0, x1, y + h, z1, FACE_ALL & ~FACE_NY, 0.3);
    this.piece('grille', x0 + 0.14, y + h, z0 + 0.14, x1 - 0.14, y + h + 0.03, z1 - 0.14, FACE_ALL & ~FACE_NY, 0, false);
    this.solid(x0, y, z0, x1, y + h, z1, NO_WALLRUN);
    this.contactShadow(x0, z0, x1, z1, y);
  }

  /** Low glazed roof light. Shallow enough to run straight over. */
  skylight(x0: number, z0: number, x1: number, z1: number, y: number): void {
    const h = 0.22;
    this.piece('slate', x0, y, z0, x1, y + h, z1, FACE_SIDES, 0.2);
    this.piece('skylight', x0, y + h - 0.02, z0, x1, y + h, z1, FACE_PY, 0, false);
    this.solid(x0, y, z0, x1, y + h, z1, NO_WALLRUN);
    this.contactShadow(x0, z0, x1, z1, y, 0.25);
  }

  /** Stair-head hut with a signal-colour door on one side. */
  hut(x0: number, z0: number, x1: number, z1: number, y: number, h: number, door: Side): void {
    this.piece('panel', x0, y, z0, x1, y + h, z1, FACE_SIDES, 0.2);
    const o = 0.18;
    this.piece('slate', x0 - o, y + h, z0 - o, x1 + o, y + h + 0.16, z1 + o);
    this.solid(x0, y, z0, x1, y + h + 0.16, z1);
    this.contactShadow(x0, z0, x1, z1, y, 0.45);
    const dw = 0.58;
    const dh = 2.15;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const d = 0.05;
    const f = 0.1;
    if (door === 'n') {
      this.piece('slate', cx - dw - f, y, z0 - d * 0.5, cx + dw + f, y + dh + f, z0, FACE_ALL, 0, false);
      this.piece('accent', cx - dw, y + 0.03, z0 - d, cx + dw, y + dh, z0, FACE_ALL, 0, false);
    } else if (door === 's') {
      this.piece('slate', cx - dw - f, y, z1, cx + dw + f, y + dh + f, z1 + d * 0.5, FACE_ALL, 0, false);
      this.piece('accent', cx - dw, y + 0.03, z1, cx + dw, y + dh, z1 + d, FACE_ALL, 0, false);
    } else if (door === 'w') {
      this.piece('slate', x0 - d * 0.5, y, cz - dw - f, x0, y + dh + f, cz + dw + f, FACE_ALL, 0, false);
      this.piece('accent', x0 - d, y + 0.03, cz - dw, x0, y + dh, cz + dw, FACE_ALL, 0, false);
    } else {
      this.piece('slate', x1, y, cz - dw - f, x1 + d * 0.5, y + dh + f, cz + dw + f, FACE_ALL, 0, false);
      this.piece('accent', x1, y + 0.03, cz - dw, x1 + d, y + dh, cz + dw, FACE_ALL, 0, false);
    }
  }

  /** Low wall with a signal-colour cap: something to vault. */
  barrier(x0: number, z0: number, x1: number, z1: number, y: number, h: number): void {
    const cap = 0.12;
    this.piece('concrete', x0, y, z0, x1, y + h - cap, z1, FACE_SIDES, 0.25);
    const o = 0.04;
    this.piece('accent', x0 - o, y + h - cap, z0 - o, x1 + o, y + h, z1 + o);
    this.solid(x0, y, z0, x1, y + h, z1, NO_WALLRUN);
    this.contactShadow(x0, z0, x1, z1, y, 0.35);
  }

  /**
   * A vent structure across the route with a low slot to slide through.
   * `axis` is the direction of travel. `a` runs along it, `b` across it, and
   * `s0..s1` is the open slot under the signal-colour duct.
   */
  ventBridge(
    axis: 'x' | 'z',
    a0: number,
    a1: number,
    b0: number,
    b1: number,
    s0: number,
    s1: number,
    y: number,
    clearance: number,
    h: number,
  ): void {
    const box = (mat: MatKey, a: number, bb: number, ya: number, c: number, d: number, yb: number, faces = FACE_ALL, ao = 0, shadow = true): void => {
      if (axis === 'z') this.piece(mat, bb, ya, a, d, yb, c, faces, ao, shadow);
      else this.piece(mat, a, ya, bb, c, yb, d, faces, ao, shadow);
    };
    const hard = (a: number, bb: number, ya: number, c: number, d: number, yb: number, flags: number): void => {
      if (axis === 'z') this.solid(bb, ya, a, d, yb, c, flags);
      else this.solid(a, ya, bb, c, yb, d, flags);
    };
    const shadowAt = (a: number, bb: number, c: number, d: number, strength: number): void => {
      if (axis === 'z') this.contactShadow(bb, a, d, c, y, strength);
      else this.contactShadow(a, bb, c, d, y, strength);
    };
    for (const [from, to] of [
      [b0, s0],
      [s1, b1],
    ]) {
      if (to - from < 0.1) continue;
      box('unit', a0, from, y, a1, to, y + h, FACE_ALL & ~FACE_NY, 0.3);
      box('slate', a0 - 0.05, from - 0.05, y, a1 + 0.05, to + 0.05, y + 0.12, FACE_ALL & ~FACE_NY);
      // Dark intake grilles on the faces the player runs towards and away from.
      const m = Math.min(0.35, (to - from) * 0.15);
      box('grille', a0 - 0.03, from + m, y + 0.5, a0, to - m, y + h - 0.45, FACE_ALL, 0, false);
      box('grille', a1, from + m, y + 0.5, a1 + 0.03, to - m, y + h - 0.45, FACE_ALL, 0, false);
      hard(a0, from, y, a1, to, y + h, NO_WALLRUN);
      shadowAt(a0, from, a1, to, 0.45);
    }
    box('accent', a0, s0, y + clearance, a1, s1, y + h, FACE_ALL, 0, true);
    // Slim dark collars break the duct into sections.
    const collars = Math.max(1, Math.round((s1 - s0) / 3));
    for (let i = 1; i < collars; i++) {
      const b = s0 + ((s1 - s0) * i) / collars;
      box('slate', a0 - 0.04, b - 0.07, y + clearance - 0.03, a1 + 0.04, b + 0.07, y + h + 0.03, FACE_ALL, 0, false);
    }
    hard(a0, s0, y + clearance, a1, s1, y + h, 0);
    shadowAt(a0, s0, a1, s1, 0.5);
  }

  /** Flat signal-colour paint on a roof, used to mark take-off edges. */
  stripe(x0: number, z0: number, x1: number, z1: number, y: number): void {
    this.piece('accent', x0, y, z0, x1, y + 0.02, z1, FACE_ALL & ~FACE_NY, 0, false);
  }

  /**
   * Signal-colour band on a wall, with chevrons pointing along the run.
   * The wall face lies at `face` on the axis given by `normal`.
   */
  wallBand(
    normal: Side,
    face: number,
    from: number,
    to: number,
    yBase: number,
    dir: number,
  ): void {
    const y0 = yBase + 0.3;
    const y1 = yBase + 2.5;
    const t = 0.045;
    const mid = (y0 + y1) / 2;
    const half = (y1 - y0) / 2 - 0.35;
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    // Outward direction of the wall face.
    const out = normal === 'e' || normal === 's' ? 1 : -1;
    if (normal === 'e' || normal === 'w') {
      this.piece('accent', Math.min(face, face + out * t), y0, lo, Math.max(face, face + out * t), y1, hi, FACE_ALL, 0, false);
      for (let a = lo + 2.2; a < hi - 1.2; a += 4.4) {
        this.decal('chevron', face + out * (t + 0.012), mid, a, 0, half, 0, 0, 0, dir * half, 0xffffff, 0.92);
      }
    } else {
      this.piece('accent', lo, y0, Math.min(face, face + out * t), hi, y1, Math.max(face, face + out * t), FACE_ALL, 0, false);
      for (let a = lo + 2.2; a < hi - 1.2; a += 4.4) {
        this.decal('chevron', a, mid, face + out * (t + 0.012), 0, half, 0, dir * half, 0, 0, 0xffffff, 0.92);
      }
    }
  }

  /** Round pipe along an axis, resting on small brackets. Visual only. */
  pipe(axis: 'x' | 'z', from: number, to: number, across: number, y: number, radius: number, mat: MatKey = 'accent'): void {
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    const mid = (lo + hi) / 2;
    if (axis === 'x') this.def.cylinders.push({ mat, x: mid, y, z: across, radius, length: hi - lo, axis });
    else this.def.cylinders.push({ mat, x: across, y, z: mid, radius, length: hi - lo, axis });
    for (let a = lo + 0.8; a < hi; a += 3.2) {
      if (axis === 'x') this.piece('dark', a - 0.05, y - radius - 0.08, across - radius - 0.03, a + 0.05, y + radius + 0.03, across + radius + 0.03, FACE_ALL, 0, false);
      else this.piece('dark', across - radius - 0.03, y - radius - 0.08, a - 0.05, across + radius + 0.03, y + radius + 0.03, a + 0.05, FACE_ALL, 0, false);
    }
  }

  /** Antenna mast with a thin solid core. */
  mast(x: number, z: number, y: number, h: number): void {
    this.def.cylinders.push({ mat: 'dark', x, y: y + h / 2, z, radius: 0.07, length: h, axis: 'y' });
    this.def.cylinders.push({ mat: 'metal', x, y: y + 0.2, z, radius: 0.22, length: 0.4, axis: 'y' });
    this.piece('accent', x - 0.09, y + h - 0.5, z - 0.09, x + 0.09, y + h - 0.2, z + 0.09, FACE_ALL, 0, false);
    this.solid(x - 0.1, y, z - 0.1, x + 0.1, y + h, z + 0.1, NO_WALLRUN | NO_VAULT | NO_MANTLE);
  }

  /** Cylindrical tank on legs. */
  tank(x: number, z: number, y: number, radius: number, h: number): void {
    this.def.cylinders.push({ mat: 'unit', x, y: y + 0.5 + h / 2, z, radius, length: h, axis: 'y' });
    this.def.cylinders.push({ mat: 'slate', x, y: y + 0.5 + h + 0.06, z, radius: radius + 0.06, length: 0.12, axis: 'y' });
    const s = radius * 0.72;
    for (const [ox, oz] of [
      [-s, -s],
      [s, -s],
      [-s, s],
      [s, s],
    ]) {
      this.piece('dark', x + ox - 0.06, y, z + oz - 0.06, x + ox + 0.06, y + 0.55, z + oz + 0.06, FACE_SIDES, 0, false);
    }
    const k = radius * 0.86;
    this.solid(x - k, y, z - k, x + k, y + 0.5 + h, z + k, NO_WALLRUN);
    this.contactShadow(x - radius, z - radius, x + radius, z + radius, y, 0.4);
  }

  // --- gameplay markers --------------------------------------------------------

  checkpoint(
    name: string,
    x: number,
    y: number,
    z: number,
    yaw: number,
    trigger: Region,
    beaconX: number,
    beaconZ: number,
  ): CheckpointDef {
    const cp: CheckpointDef = {
      index: this.def.checkpoints.length,
      name,
      x,
      y,
      z,
      yaw,
      trigger,
      killY: y - 16,
      beaconX,
      beaconZ,
    };
    this.def.checkpoints.push(cp);
    if (cp.index > 0) {
      this.floorDecal('ring', x, y, z, 3.4, 3.4, 0, -1, Palette.accent, 0.95);
      // Slim beacon post. The glowing head is added by the Checkpoints system.
      this.piece('slate', beaconX - 0.09, y, beaconZ - 0.09, beaconX + 0.09, y + 2.7, beaconZ + 0.09, FACE_SIDES, 0.2);
      this.piece('slate', beaconX - 0.28, y, beaconZ - 0.28, beaconX + 0.28, y + 0.12, beaconZ + 0.28, FACE_ALL & ~FACE_NY);
      this.solid(beaconX - 0.1, y, beaconZ - 0.1, beaconX + 0.1, y + 3.3, beaconZ + 0.1, NO_WALLRUN | NO_VAULT | NO_MANTLE);
    }
    return cp;
  }

  hint(region: Region, keys: string[], text: string): void {
    this.def.hints.push({ region, keys, text });
  }

  node(x: number, z: number, act: RouteAct = 'none', radius = 0.9): void {
    this.def.route.push({ x, z, act, radius });
  }

  /** Large painted roof number. Purely decorative, helps with orientation. */
  label(text: string, x: number, y: number, z: number, dirX: number, dirZ: number, size = 4.2): void {
    this.floorDecal('text', x, y, z, size * 1.25, size, dirX, dirZ, Palette.roofPaint, 0.62, text);
  }

  /** Painted chevrons on a roof pointing along the route. */
  chevrons(x: number, y: number, z: number, dirX: number, dirZ: number, size = 2.2, color = Palette.accent): void {
    this.floorDecal('chevron', x, y, z, size, size, dirX, dirZ, color, 0.95);
  }
}

export function region(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Region {
  return {
    x0: Math.min(x0, x1),
    y0: Math.min(y0, y1),
    z0: Math.min(z0, z1),
    x1: Math.max(x0, x1),
    y1: Math.max(y0, y1),
    z1: Math.max(z0, z1),
  };
}
