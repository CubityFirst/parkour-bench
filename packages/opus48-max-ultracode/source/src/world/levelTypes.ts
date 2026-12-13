/** Shared level-data types. A box is axis-aligned: (x,y,z) is the CENTER and
 *  (w,h,d) are FULL extents, so it spans [x±w/2, y±h/2, z±d/2]. A floor's
 *  walkable top is y + h/2. */
export type BoxColor = 'white' | 'red' | 'gray' | 'blue' | 'orange' | 'scaffold' | 'black';

export interface LevelBox {
  id: string;
  section: number;
  type: string; // floor|wall|obstacle|ramp|vault|wallrun|ledge|bridge|rail|ac|pipe|door|decor
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: BoxColor;
  role: string;
  solid: boolean;
}

export interface Checkpoint {
  index: number;
  label: string;
  x: number;
  y: number;
  z: number;
  yawDeg: number;
}

export interface LevelData {
  spawn: { x: number; y: number; z: number; yawDeg: number };
  killPlaneY: number;
  finish: { x: number; y: number; z: number; w: number; h: number; d: number };
  checkpoints: Checkpoint[];
  boxes: LevelBox[];
}
