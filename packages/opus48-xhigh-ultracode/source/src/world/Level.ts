/* ============================================================================
   Level — the single, hand-authored rooftop course.

   This file is PURE DATA plus a `buildCollision` helper. It is consumed by:
     - CollisionWorld (gameplay)
     - WorldView      (rendering)
     - the headless reachability test (validation)

   The course runs in the -Z direction ("forward"). Every gap was sized against
   the movement constants so the intended route is physically completable.

   Wall-run sections place a long red wall immediately beside the natural
   running lane and extend it onto the approach rooftop, so the player simply
   runs off the edge already hugging the wall and attaches reliably.
   ========================================================================== */

import { Vector3 } from 'three';
import type { CollisionWorld } from './CollisionWorld';

export type MatKind = 'roof' | 'concrete' | 'glass' | 'red' | 'metal' | 'grate' | 'dark';

export interface Platform {
  id: string;
  cx: number; cz: number; top: number; sx: number; sz: number;
  mat: MatKind;
}

export interface Prop {
  cx: number; cy: number; cz: number;
  sx: number; sy: number; sz: number;
  mat: MatKind;
  solid: boolean;
  wallRun?: boolean;
  vault?: boolean;
  tag?: string;
}

export interface Checkpoint {
  index: number;
  label: string;
  /** The player activates this checkpoint when grounded and z passes below it. */
  triggerZ: number;
  respawn: { x: number; y: number; z: number; yaw: number };
}

export interface RunnerMark {
  x: number; y: number; z: number;
  kind: 'chevron' | 'arrowRight';
  yaw: number;
}

/** How far each building extends below its roof. */
const BUILDING_DEPTH = 70;

/* --------------------------------------------------------------------------
   Platforms (rooftops). cz runs negative into the course.
   -------------------------------------------------------------------------- */
export const PLATFORMS: Platform[] = [
  { id: 'P0',  cx: 0, cz: 0,    top: 45, sx: 24, sz: 44, mat: 'roof' },     // tutorial
  { id: 'P1',  cx: 0, cz: -34,  top: 45, sx: 18, sz: 16, mat: 'roof' },     // jumps
  { id: 'P2',  cx: 0, cz: -54,  top: 44, sx: 16, sz: 14, mat: 'concrete' },
  { id: 'P3',  cx: 0, cz: -73,  top: 43, sx: 16, sz: 14, mat: 'roof' },
  { id: 'P4',  cx: 0, cz: -94,  top: 43, sx: 18, sz: 16, mat: 'roof' },
  { id: 'P5',  cx: 0, cz: -124, top: 42, sx: 18, sz: 34, mat: 'roof' },     // slide gauntlet
  { id: 'P6',  cx: 3, cz: -153, top: 42, sx: 10, sz: 12, mat: 'concrete' }, // wall-run approach
  { id: 'P7',  cx: 3, cz: -181, top: 42, sx: 14, sz: 20, mat: 'roof' },     // combo
  { id: 'P8',  cx: 4, cz: -204, top: 41, sx: 16, sz: 16, mat: 'roof' },
  { id: 'P9',  cx: 4, cz: -232, top: 41, sx: 16, sz: 16, mat: 'concrete' }, // final sprint
  { id: 'P10', cx: 4, cz: -252, top: 41, sx: 14, sz: 12, mat: 'roof' },
  { id: 'P11', cx: 4, cz: -268, top: 41, sx: 12, sz: 12, mat: 'roof' },
  { id: 'P12', cx: 4, cz: -290, top: 41, sx: 22, sz: 22, mat: 'roof' },     // finish
];

export const ROUTE: string[] = PLATFORMS.map((p) => p.id);
export const WALLRUN_SEGMENTS = new Set<string>(['P6>P7', 'P8>P9']);

export function platform(id: string): Platform {
  const p = PLATFORMS.find((q) => q.id === id);
  if (!p) throw new Error(`unknown platform ${id}`);
  return p;
}

/* --------------------------------------------------------------------------
   Helper builders for roof-mounted obstacles.
   -------------------------------------------------------------------------- */

function onRoof(
  top: number, cx: number, cz: number, sx: number, sy: number, sz: number,
  mat: MatKind, extra: Partial<Prop> = {},
): Prop {
  return { cx, cy: top + sy / 2, cz, sx, sy, sz, mat, solid: true, ...extra };
}

/** A low overhead bar you must slide under (gap of `clear` under it). */
function slideBar(
  top: number, cx: number, cz: number, sx: number, clear: number, mat: MatKind,
): Prop {
  const sy = 0.5;
  return { cx, cy: top + clear + sy / 2, cz, sx, sy, sz: 1.0, mat, solid: true, tag: 'slidebar' };
}

/* --------------------------------------------------------------------------
   Gameplay props (collidable).
   -------------------------------------------------------------------------- */
export const PROPS: Prop[] = [
  // --- Section 1: tutorial (P0, top 45) ---
  onRoof(45, 0, -6, 2.8, 0.95, 1.1, 'red', { vault: true, tag: 'vault' }),
  slideBar(45, 0, -15, 14, 1.1, 'red'),
  onRoof(45, -9, -2, 1.4, 1.2, 1.4, 'metal', { vault: true, tag: 'ac' }),
  onRoof(45, 9, -10, 1.6, 1.3, 1.6, 'metal', { vault: true, tag: 'ac' }),

  // --- Section 2: rooftop jumps (AC flavour, off the lane) ---
  onRoof(44, -5, -54, 1.4, 1.2, 1.4, 'metal', { vault: true, tag: 'ac' }),
  onRoof(43, 5, -73, 1.4, 1.2, 1.4, 'metal', { vault: true, tag: 'ac' }),
  onRoof(43, -6, -96, 1.6, 1.3, 1.6, 'metal', { vault: true, tag: 'ac' }),

  // --- Section 3: slide gauntlet (P5, top 42) ---
  slideBar(42, 0, -115, 12, 1.15, 'red'),
  slideBar(42, 0, -124, 12, 1.15, 'red'),
  slideBar(42, 0, -133, 12, 1.15, 'red'),
  onRoof(42, -7, -119, 1.5, 1.25, 1.5, 'metal', { vault: true, tag: 'ac' }),
  onRoof(42, 7, -129, 1.5, 1.25, 1.5, 'metal', { vault: true, tag: 'ac' }),

  // --- Section 5: combination (P7 vault, P8 slide) ---
  onRoof(42, 3, -182, 2.8, 0.95, 1.1, 'red', { vault: true, tag: 'vault' }),
  onRoof(42, -2, -177, 1.4, 1.2, 1.4, 'metal', { vault: true, tag: 'ac' }),
  slideBar(41, 4, -205, 12, 1.15, 'red'),
  onRoof(41, 10, -200, 1.5, 1.25, 1.5, 'metal', { vault: true, tag: 'ac' }),

  // --- Section 6: final sprint flavour ---
  onRoof(41, 0, -252, 1.4, 1.2, 1.4, 'metal', { vault: true, tag: 'ac' }),
];

/* --------------------------------------------------------------------------
   Wall-run walls. Inner face toward -X; the player keeps them on the right
   while running -Z. They extend back onto the approach roof for a clean attach.
   -------------------------------------------------------------------------- */
export const WALLS: Prop[] = [
  // W1 across the P6->P7 void. Inner face x=3.45, beside the P6/P7 lane (x~3).
  { cx: 4.45, cy: 46.5, cz: -161.5, sx: 2, sy: 9, sz: 23, mat: 'red', solid: true, wallRun: true, tag: 'wallrun' },
  // W2 across the P8->P9 void. Inner face x=4.45, beside the P8/P9 lane (x~4).
  { cx: 5.45, cy: 45.5, cz: -214,   sx: 2, sy: 9, sz: 22, mat: 'red', solid: true, wallRun: true, tag: 'wallrun' },
];

/** Inner (runnable) face X of a wall-run wall, by route segment. */
export const WALL_FACE_X: Record<string, number> = { 'P6>P7': 3.45, 'P8>P9': 4.45 };

/* --------------------------------------------------------------------------
   Checkpoints (one per section). Respawn poses sit safely on a roof.
   -------------------------------------------------------------------------- */
export const SPAWN = { x: 0, y: 45, z: 16, yaw: 0 };

export const CHECKPOINTS: Checkpoint[] = [
  { index: 0, label: 'TUTORIAL',      triggerZ: Infinity, respawn: { x: 0, y: 45, z: 16,   yaw: 0 } },
  { index: 1, label: 'ROOFTOP JUMPS', triggerZ: -27,      respawn: { x: 0, y: 45, z: -30,  yaw: 0 } },
  { index: 2, label: 'SLIDE',         triggerZ: -108,     respawn: { x: 0, y: 42, z: -112, yaw: 0 } },
  { index: 3, label: 'WALL RUN',      triggerZ: -148,     respawn: { x: 3, y: 42, z: -151, yaw: 0 } },
  { index: 4, label: 'COMBINATION',   triggerZ: -172,     respawn: { x: 3, y: 42, z: -176, yaw: 0 } },
  { index: 5, label: 'FINAL SPRINT',  triggerZ: -247,     respawn: { x: 4, y: 41, z: -250, yaw: 0 } },
];

/* --------------------------------------------------------------------------
   Finish line (big red marker on P12).
   -------------------------------------------------------------------------- */
export const FINISH = {
  z: -285,
  x: 4,
  halfWidth: 10,
  top: 41,
  markerZ: -290,
};

/* --------------------------------------------------------------------------
   Red runner-vision navigation marks (rendered, non-colliding).
   -------------------------------------------------------------------------- */
export const RUNNER_MARKS: RunnerMark[] = [
  { x: 0, y: 45, z: -20,  kind: 'chevron', yaw: 0 },
  { x: 0, y: 45, z: -40,  kind: 'chevron', yaw: 0 },
  { x: 0, y: 44, z: -59,  kind: 'chevron', yaw: 0 },
  { x: 0, y: 43, z: -78,  kind: 'chevron', yaw: 0 },
  { x: 0, y: 43, z: -100, kind: 'chevron', yaw: 0 },
  { x: 0, y: 42, z: -139, kind: 'chevron', yaw: 0 },
  { x: 2, y: 42, z: -156, kind: 'arrowRight', yaw: 0 }, // hug the red wall (W1)
  { x: 3, y: 42, z: -187, kind: 'chevron', yaw: 0 },
  { x: 3, y: 41, z: -208, kind: 'arrowRight', yaw: 0 }, // hug the red wall (W2)
  { x: 4, y: 41, z: -238, kind: 'chevron', yaw: 0 },
  { x: 4, y: 41, z: -256, kind: 'chevron', yaw: 0 },
  { x: 4, y: 41, z: -272, kind: 'chevron', yaw: 0 },
];

/* --------------------------------------------------------------------------
   Build all solid geometry into a CollisionWorld.
   -------------------------------------------------------------------------- */
export function buildCollision(world: CollisionWorld): void {
  for (const p of PLATFORMS) {
    const bottom = p.top - BUILDING_DEPTH;
    world.addBox(
      new Vector3(p.cx - p.sx / 2, bottom, p.cz - p.sz / 2),
      new Vector3(p.cx + p.sx / 2, p.top, p.cz + p.sz / 2),
      { solid: true, tag: `platform:${p.id}` },
    );
  }
  for (const pr of PROPS) {
    world.addBoxExtents(pr.cx, pr.cy, pr.cz, pr.sx, pr.sy, pr.sz, {
      solid: pr.solid, vault: pr.vault, tag: pr.tag,
    });
  }
  for (const w of WALLS) {
    world.addBoxExtents(w.cx, w.cy, w.cz, w.sx, w.sy, w.sz, {
      solid: true, wallRun: true, tag: w.tag,
    });
  }
}
