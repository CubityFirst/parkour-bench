/**
 * LevelData - the data-driven definition of the one complete rooftop course.
 *
 * Coordinate convention: forward progression is toward -Z. Each platform's
 * `top` is the Y of its walkable surface; `z` / `x` are the centre. Gaps and
 * heights are tuned to the movement constants in PlayerPhysics so every jump is
 * physically possible, and the two 9 m wall-run gaps are deliberately beyond
 * normal jump range (~7.5 m) so they *require* a wall-run.
 *
 * The six sections, front to back:
 *   1. Tutorial roof (run / sprint / vault / short jump)
 *   2. Rooftop jumps (sprint-jump between buildings, red markers)
 *   3. Slide gauntlet (slide under red ducts)
 *   4. Wall-run (a gap you can't jump; run the long red wall)
 *   5. Combination (vault + jump + slide + a second wall-run)
 *   6. Final sprint to the red finish gate
 */

export type SurfaceColor = 'white' | 'red' | 'gray' | 'dark' | 'glass';
export type RailEdge = 'n' | 's' | 'e' | 'w';

export interface PlatformDef {
  x: number;
  z: number;
  top: number;
  sx: number;
  sz: number;
  rails?: RailEdge[];
}

export interface VaultDef {
  x: number;
  z: number;
  top: number;
  sx: number;
  sz: number;
}

export interface DuctDef {
  x: number;
  z: number;
  sx: number;
  sz: number;
  bottom: number;
  top: number;
}

export interface WallDef {
  x: number;
  z: number;
  sx: number;
  sz: number;
  base: number;
  height: number;
}

export interface ObstacleDef {
  x: number;
  z: number;
  top: number;
  sx: number;
  sz: number;
  color: SurfaceColor;
}

export interface FlagDef {
  x: number;
  z: number;
  baseY: number;
  height: number;
}

export interface ChevronDef {
  x: number;
  z: number;
  y: number;
  rot: number; // radians about Y (0 = pointing -Z forward)
}

export interface PipeDef {
  x: number;
  z: number;
  y: number;
  len: number;
  radius: number;
  axis: 'x' | 'z' | 'y';
}

export interface CheckpointDef {
  x: number;
  z: number;
  y: number;
  yaw: number;
  name: string;
}

export interface HintDef {
  x: number;
  z: number;
  y: number;
  radius: number;
  text: string;
}

export interface LevelDef {
  spawn: { x: number; y: number; z: number; yaw: number };
  platforms: PlatformDef[];
  vaults: VaultDef[];
  ducts: DuctDef[];
  walls: WallDef[];
  obstacles: ObstacleDef[];
  flags: FlagDef[];
  chevrons: ChevronDef[];
  pipes: PipeDef[];
  checkpoints: CheckpointDef[];
  hints: HintDef[];
  finish: { x: number; z: number; y: number; width: number };
}

export const LEVEL: LevelDef = {
  spawn: { x: 0, y: 0.05, z: 2, yaw: 0 },

  platforms: [
    { x: 0, z: -14, top: 0, sx: 22, sz: 40, rails: ['w', 'e', 'n'] }, // P1 tutorial
    { x: 0, z: -45.5, top: 0, sx: 14, sz: 16 }, // P2
    { x: 3, z: -64.5, top: 0.6, sx: 12, sz: 12 }, // P3
    { x: 0, z: -83, top: 0, sx: 16, sz: 14 }, // P4 (checkpoint 1)
    { x: 0, z: -110, top: 0, sx: 16, sz: 34, rails: ['w', 'e'] }, // P5 slide gauntlet
    { x: 1.5, z: -135, top: 0, sx: 5, sz: 10 }, // P6 wall-run launch (corridor flush against wall 1)
    { x: 2, z: -158, top: 0, sx: 16, sz: 18 }, // P7 wall-run landing (cp 3)
    { x: 4, z: -178, top: 0, sx: 12, sz: 14 }, // P8 vault
    { x: 0, z: -196, top: 0.8, sx: 12, sz: 12 }, // P9 slide duct
    { x: -1.5, z: -212, top: 0, sx: 5, sz: 10 }, // P10 wall-run 2 launch (corridor flush against wall 2)
    { x: -2, z: -235, top: 0, sx: 14, sz: 18 }, // P11 landing (cp 4)
    { x: -2, z: -255, top: 0, sx: 12, sz: 12 }, // P12
    { x: 0, z: -272, top: -0.5, sx: 14, sz: 12 }, // P13
    { x: 0, z: -295, top: 0, sx: 18, sz: 24, rails: ['w', 'e', 's'] }, // P14 final
  ],

  vaults: [
    { x: 0, z: -18, top: 0.85, sx: 3.4, sz: 0.8 }, // tutorial vault (P1)
    { x: 4, z: -176, top: 0.85, sx: 3.6, sz: 0.8 }, // combination vault (P8)
  ],

  ducts: [
    { x: 0, z: -101, sx: 16, sz: 1.3, bottom: 1.05, top: 2.25 }, // P5
    { x: 0, z: -110, sx: 16, sz: 1.3, bottom: 1.05, top: 2.25 },
    { x: 0, z: -119, sx: 16, sz: 1.3, bottom: 1.05, top: 2.25 },
    { x: 0, z: -196, sx: 12, sz: 1.4, bottom: 1.85, top: 3.05 }, // P9 (floor 0.8)
  ],

  walls: [
    { x: 4.35, z: -145.5, sx: 0.7, sz: 16, base: 0, height: 6 }, // wall 1 (section 4), inner face x=+4.0
    { x: -4.35, z: -217, sx: 0.7, sz: 22, base: 0, height: 6 }, // wall 2 (section 5), inner face x=-4.0
  ],

  obstacles: [
    { x: -5, z: -8, top: 1.2, sx: 2, sz: 2.2, color: 'gray' }, // P1 AC unit
    { x: 6, z: -22, top: 0.8, sx: 1.5, sz: 1.5, color: 'gray' }, // P1 crate
    { x: 6, z: -82, top: 1.1, sx: 1.8, sz: 1.8, color: 'gray' }, // P4 AC
    { x: -6.6, z: -105, top: 1.0, sx: 1.6, sz: 1.6, color: 'dark' }, // P5 edge vent
    { x: 6.6, z: -115, top: 1.0, sx: 1.6, sz: 1.6, color: 'dark' }, // P5 edge vent
    { x: 7, z: -176, top: 1.0, sx: 1.6, sz: 1.6, color: 'gray' }, // P8 AC
  ],

  flags: [
    { x: -5, z: -52, baseY: 0, height: 2.4 },
    { x: 5, z: -52, baseY: 0, height: 2.4 },
    { x: -1, z: -69.5, baseY: 0.6, height: 2.4 },
    { x: 7, z: -69.5, baseY: 0.6, height: 2.4 },
    { x: 3.6, z: -139, baseY: 0, height: 2.8 }, // toward wall 1
    { x: 3.8, z: -150, baseY: 0, height: 2.6 },
    { x: 0, z: -189, baseY: 0, height: 2.4 },
    { x: -3.6, z: -211, baseY: 0, height: 2.8 }, // toward wall 2
    { x: -8, z: -234, baseY: 0, height: 2.6 },
    { x: 8, z: -284, baseY: 0, height: 3.0 },
    { x: -8, z: -284, baseY: 0, height: 3.0 },
  ],

  chevrons: [
    { x: 0, z: -30, y: 0.02, rot: 0 },
    { x: 0, z: -51, y: 0.02, rot: 0 },
    { x: 2.5, z: -69, y: 0.62, rot: 0.25 },
    { x: 2.2, z: -137, y: 0.02, rot: 0.32 }, // point toward wall 1 (right)
    { x: -2.2, z: -210, y: 0.02, rot: -0.32 }, // point toward wall 2 (left)
    { x: 0, z: -281, y: 0.02, rot: 0 },
  ],

  pipes: [
    { x: -9, z: -14, y: 0.3, len: 36, radius: 0.18, axis: 'z' }, // red pipe along P1 edge
    { x: 0, z: -110, y: 3.6, len: 16, radius: 0.22, axis: 'x' }, // overhead pipe P5
    { x: 4.35, z: -145.5, y: 6.1, len: 16, radius: 0.16, axis: 'z' }, // pipe along wall 1 top
    { x: -4.35, z: -217, y: 6.1, len: 22, radius: 0.16, axis: 'z' }, // pipe along wall 2 top
    { x: 0, z: -295, y: 0.3, len: 18, radius: 0.2, axis: 'x' },
  ],

  checkpoints: [
    { x: 0, z: 2, y: 0, yaw: 0, name: 'START' },
    { x: 0, z: -80, y: 0, yaw: 0, name: 'CHECKPOINT 1' },
    { x: 0, z: -123, y: 0, yaw: 0, name: 'CHECKPOINT 2' },
    { x: 2, z: -154, y: 0, yaw: 0, name: 'CHECKPOINT 3' },
    { x: -2, z: -232, y: 0, yaw: 0, name: 'CHECKPOINT 4' },
  ],

  hints: [
    { x: 0, z: 1, y: 0, radius: 7, text: 'WASD move · SHIFT sprint · MOUSE look' },
    { x: 0, z: -16, y: 0, radius: 4.5, text: 'Press [E] to VAULT — or just sprint over it' },
    { x: 0, z: -30, y: 0, radius: 5, text: 'Sprint and [SPACE] to clear the gap' },
    { x: 0, z: -96, y: 0, radius: 6, text: 'Hold [CTRL] to SLIDE under the red ducts' },
    { x: 1.5, z: -133, y: 0, radius: 6, text: 'Sprint along the RED wall, then [SPACE] to leap off' },
    { x: -1.5, z: -210, y: 0, radius: 6, text: 'Wall-run the RED wall on your LEFT' },
    { x: 0, z: -283, y: 0, radius: 7, text: 'FINISH ahead — sprint!' },
  ],

  finish: { x: 0, z: -289, y: 0, width: 18 },
};
