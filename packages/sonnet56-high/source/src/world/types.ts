// Plain data types shared by the simulation and the renderer (no three.js here).

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Box {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/** What a collider is made of. Drives the materials the renderer picks. */
export type ColliderKind =
  | 'building' // a whole tower: textured facade sides and a roof deck
  | 'block' // white concrete
  | 'red' // red traversal object
  | 'duct' // red ventilation trunk to slide under
  | 'ac' // air conditioning unit
  | 'rim' // low parapet edge
  | 'wall' // red wall-run panel
  | 'house' // rooftop stair house
  | 'bridge' // narrow walkway
  | 'spring' // hidden steps of a launch ramp
  | 'mast'; // hidden footprint of a lattice mast

export interface Collider extends Box {
  id: number;
  kind: ColliderKind;
  runnable?: boolean;
  noMantle?: boolean;
  noVault?: boolean;
  spring?: boolean;
}
