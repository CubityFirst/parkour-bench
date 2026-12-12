import * as THREE from 'three';
import type { ColliderFlags, CollisionWorld } from './CollisionWorld';

/** One shared unit cube — every solid in the level is a scaled instance of it. */
export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
export const UNIT_CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
export const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);

function standard(color: string, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

/** The palette: white architecture, grey concrete, blue glass, signal red. */
export const MAT = {
  roof: standard('#eef1f3', 0.93),
  roofEdge: standard('#dde3e7', 0.88),
  facade: standard('#e3e8ec', 0.82),
  facadeShade: standard('#c9d1d7', 0.86),
  concrete: standard('#b8c0c6', 0.95),
  darkTrim: standard('#2b3238', 0.55, 0.35),
  metal: standard('#9aa4ac', 0.38, 0.75),
  glass: standard('#8fc0e4', 0.06, 0.95, { envMapIntensity: 1.35 }),
  glassDark: standard('#55799a', 0.08, 0.95, { envMapIntensity: 1.1 }),
  red: standard('#e2231a', 0.46, 0.05, { emissive: new THREE.Color('#4d0b07') }),
  redDark: standard('#c01a12', 0.5, 0, { emissive: new THREE.Color('#3a0805') }),
  orange: standard('#f07a1e', 0.55, 0, { emissive: new THREE.Color('#2a1000') }),
  white: standard('#f6f8f9', 0.72),
  grate: standard('#4f575d', 0.82, 0.2),
  rubber: standard('#4a5056', 0.95),
} as const;

export type MatName = keyof typeof MAT;

export interface BoxOptions extends ColliderFlags {
  /** false = decoration only, no collision. */
  solid?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  rotationY?: number;
  rotationX?: number;
  rotationZ?: number;
  name?: string;
}

/**
 * Creates render meshes and their matching collision boxes in one call so level
 * geometry and physics can never drift apart.
 */
export class WorldBuilder {
  constructor(
    public readonly group: THREE.Group,
    public readonly collision: CollisionWorld,
  ) {}

  box(
    cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    material: THREE.Material,
    opts: BoxOptions = {},
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(UNIT_BOX, material);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(sx, sy, sz);
    if (opts.rotationY) mesh.rotation.y = opts.rotationY;
    if (opts.rotationX) mesh.rotation.x = opts.rotationX;
    if (opts.rotationZ) mesh.rotation.z = opts.rotationZ;
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    if (opts.name) mesh.name = opts.name;
    this.group.add(mesh);

    if (opts.solid !== false && !opts.rotationY && !opts.rotationX && !opts.rotationZ) {
      this.collision.addCenteredBox(cx, cy, cz, sx, sy, sz, {
        wallrun: opts.wallrun,
        vault: opts.vault,
        noMantle: opts.noMantle,
      });
    }
    return mesh;
  }

  /** Collision-only box (invisible), used for simplified hulls under detailed props. */
  blocker(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, flags: ColliderFlags = {}) {
    this.collision.addCenteredBox(cx, cy, cz, sx, sy, sz, flags);
  }

  cylinder(
    cx: number, cy: number, cz: number,
    radius: number, height: number,
    material: THREE.Material,
    opts: BoxOptions = {},
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(UNIT_CYL, material);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(radius * 2, height, radius * 2);
    if (opts.rotationX) mesh.rotation.x = opts.rotationX;
    if (opts.rotationZ) mesh.rotation.z = opts.rotationZ;
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    this.group.add(mesh);
    if (opts.solid) {
      this.collision.addCenteredBox(cx, cy, cz, radius * 2, height, radius * 2, opts);
    }
    return mesh;
  }
}

export function disposeMaterials() {
  for (const m of Object.values(MAT)) m.dispose();
  UNIT_BOX.dispose();
  UNIT_CYL.dispose();
  UNIT_PLANE.dispose();
}
