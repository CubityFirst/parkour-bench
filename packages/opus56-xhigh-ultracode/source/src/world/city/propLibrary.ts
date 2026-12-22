import * as THREE from 'three';
import { GeometryBatch, placed } from '../../render/GeometryBatch';
import { PALETTE } from '../../render/palette';

/**
 * Small things that repeat all over the city: rooftop machinery, planting, street trees. Each kind is
 * modelled once and drawn as one InstancedMesh; all of them share the plain paint material.
 * Origin of every prop: centre of its footprint, standing on y = 0, front towards local +Z.
 */
export type PropKind =
  | 'condenser'
  | 'chiller'
  | 'coolingTower'
  | 'tank'
  | 'vents'
  | 'skylight'
  | 'solar'
  | 'mast'
  | 'dish'
  | 'shrubs'
  | 'parasol'
  | 'flagpole'
  | 'tree';

interface PropDefinition {
  /** Footprint and height, used for placing and for the shadow on the roof. */
  w: number;
  h: number;
  d: number;
  /** Shadow outline: a box, a disc, or nothing for spindly things. */
  shadow: 'box' | 'round' | 'thin';
  model(add: Modeller): void;
}

/** Shorthands that keep the models below readable. */
class Modeller {
  constructor(
    private readonly batch: GeometryBatch,
    private readonly material: THREE.Material,
  ) {}

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, skip = 'b'): void {
    this.batch.box(this.material, { x, y, z, w, h, d, color, skip });
  }

  /** Upright cylinder or cone frustum standing on y. The bottom is never seen, so it stays open. */
  drum(x: number, y: number, z: number, radius: number, h: number, color: number, sides = 12, topRadius = radius): void {
    this.shape(new THREE.CylinderGeometry(topRadius, radius, h, sides, 1, true), placed(x, y + h / 2, z), color);
    if (topRadius > 0.1) this.disc(x, y + h, z, topRadius, color, sides);
  }

  disc(x: number, y: number, z: number, radius: number, color: number, sides = 12): void {
    // Starts at the same angle as CylinderGeometry, so both share their corners.
    this.shape(new THREE.CircleGeometry(radius, sides, -Math.PI / 2), placed(x, y, z, 0, 1, -Math.PI / 2), color);
  }

  shape(geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, color: number): void {
    this.batch.add(this.material, geometry, matrix, color);
    geometry.dispose();
  }

  /** Round fan opening on top of a machine. */
  fan(x: number, y: number, z: number, radius: number): void {
    this.shape(new THREE.CylinderGeometry(radius, radius, 0.16, 8, 1, true), placed(x, y + 0.08, z), 0xb4bec7);
    this.disc(x, y + 0.16, z, radius, PALETTE.graphite, 8);
    this.disc(x, y + 0.19, z, radius * 0.26, 0x8a96a1, 5);
  }
}

const STEEL = 0xaeb9c3;
const DARK = 0x4d5964;

const PROPS: Record<PropKind, PropDefinition> = {
  condenser: {
    w: 2.3, h: 1.45, d: 1.3, shadow: 'box',
    model(m) {
      m.box(0, 0.16, 0, 2.3, 1.18, 1.3, 0xe6eaed);
      m.box(0, 0, 0, 2, 0.16, 1, DARK);
      for (const z of [-0.7, 0.7]) m.box(0, 0.34, z, 2, 0.8, 0.12, 0x76838f, 'bewt');
      for (const x of [-0.57, 0.57]) m.fan(x, 1.34, 0, 0.47);
    },
  },
  chiller: {
    w: 6.2, h: 2.4, d: 2.3, shadow: 'box',
    model(m) {
      m.box(0, 0.3, 0, 6.2, 1.86, 2.3, 0xdde3e8);
      for (const x of [-2.6, 0, 2.6]) m.box(x, 0, 0, 0.3, 0.3, 2, DARK);
      for (const z of [-1.21, 1.21]) {
        for (const x of [-2.02, 0, 2.02]) m.box(x, 0.55, z, 1.8, 1.25, 0.14, 0x6d7a86, 'bewt');
      }
      for (const x of [-2, 0, 2]) m.fan(x, 2.16, 0, 0.84);
    },
  },
  coolingTower: {
    w: 3.4, h: 3.5, d: 3.4, shadow: 'box',
    model(m) {
      m.box(0, 0.4, 0, 3.4, 2.1, 3.4, 0xd2dae0);
      for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) m.box(x, 0, z, 0.28, 0.4, 0.28, DARK);
      for (let k = 0; k < 4; k++) m.box(0, 0.62 + k * 0.42, 0, 3.48, 0.13, 3.48, 0x8795a1, '');
      m.drum(0, 2.5, 0, 1.5, 0.95, 0xe9edf0, 16, 1.32);
      m.disc(0, 3.48, 0, 1.18, PALETTE.graphite, 16);
      m.disc(0, 3.51, 0, 0.3, STEEL, 6);
    },
  },
  tank: {
    w: 3.2, h: 4.7, d: 3.2, shadow: 'round',
    model(m) {
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.box(x, 0, z, 0.18, 1.4, 0.18, DARK, 'bt');
      m.box(0, 1.36, 0, 2.7, 0.14, 2.7, 0x7d8a96, '');
      const shell = (y: number, radius: number, h: number, color: number, top = radius): void =>
        m.shape(new THREE.CylinderGeometry(top, radius, h, 14, 1, true), placed(0, y + h / 2, 0), color);
      shell(1.5, 1.55, 2.5, 0xeef1f3);
      shell(2.4, 1.59, 0.22, STEEL);
      shell(4, 1.66, 0.68, 0xd5dce2, 0.02);
    },
  },
  vents: {
    w: 2.6, h: 1.5, d: 1, shadow: 'box',
    model(m) {
      for (const [x, h] of [[-0.9, 1.1], [0, 0.8], [0.9, 1.25]]) {
        m.shape(new THREE.CylinderGeometry(0.2, 0.2, h, 6, 1, true), placed(x, h / 2, 0), 0xc3ccd4);
        m.drum(x, h, 0, 0.42, 0.24, 0xe2e7eb, 7, 0.2);
      }
    },
  },
  skylight: {
    w: 4.4, h: 1, d: 2.2, shadow: 'box',
    model(m) {
      // Low gabled roof light: two glass slopes between white gables and bars.
      m.box(0, 0, 0, 4.4, 0.35, 2.2, 0xe9edf0);
      for (const side of [-1, 1]) {
        const slope = (w: number, x: number, lift: number, color: number): void =>
          m.shape(new THREE.PlaneGeometry(w, 1.18), placed(x, 0.62 + lift, side * 0.5, 0, 1, -Math.PI / 2 + side * 0.5), color);
        slope(4.2, 0, 0, 0x5f97b8);
        for (const x of [-2.1, -0.7, 0.7, 2.1]) slope(0.12, x, 0.03, 0xf4f6f8);
      }
    },
  },
  solar: {
    w: 6, h: 1.25, d: 1.9, shadow: 'box',
    model(m) {
      for (const x of [-2.4, 0, 2.4]) {
        m.box(x, 0, -0.72, 0.1, 1.05, 0.1, STEEL);
        m.box(x, 0, 0.72, 0.1, 0.3, 0.1, STEEL);
      }
      const frame = new THREE.BoxGeometry(6, 0.06, 1.95);
      m.shape(frame, placed(0, 0.74, 0, 0, 1, 0.45), 0xdfe5ea);
      for (const x of [-2.25, -0.75, 0.75, 2.25]) {
        m.shape(new THREE.PlaneGeometry(1.38, 1.8), placed(x, 0.86, 0.05, 0, 1, 0.45 - Math.PI / 2), 0x1b3b66);
      }
    },
  },
  mast: {
    w: 1.4, h: 9, d: 1.4, shadow: 'thin',
    model(m) {
      m.box(0, 0, 0, 1.2, 0.2, 1.2, STEEL);
      m.drum(0, 0.2, 0, 0.13, 5.6, 0xe3e8ec, 6, 0.09);
      m.drum(0, 5.8, 0, 0.05, 3.2, 0xe3e8ec, 5, 0.03);
      for (const [y, w] of [[4.1, 1.9], [5, 1.4], [5.8, 1]]) {
        m.box(0, y, 0, w, 0.07, 0.07, STEEL, 'ew');
        for (const s of [-0.5, 0.5]) m.box(s * w, y - 0.32, 0, 0.1, 0.72, 0.1, 0xf3f5f7, 'b');
      }
    },
  },
  dish: {
    w: 2.4, h: 2.8, d: 2.4, shadow: 'round',
    model(m) {
      m.box(0, 0, 0, 1.2, 0.18, 1.2, STEEL);
      m.drum(0, 0.18, 0, 0.12, 1.2, STEEL, 6);
      const bowl = (): THREE.BufferGeometry => new THREE.SphereGeometry(1.5, 10, 3, 0, Math.PI * 2, 0, 0.95);
      m.shape(bowl(), placed(0, 2.5, -0.9, 0, 1, 0.9 + Math.PI), 0xdfe6eb);
      m.shape(insideOut(bowl()), placed(0, 2.53, -0.86, 0, 1, 0.9 + Math.PI), 0xf6f8f9);
      m.shape(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 4), placed(0, 1.94, 0.42, 0, 1, 0.9), DARK);
    },
  },
  shrubs: {
    w: 4.2, h: 1.5, d: 1.4, shadow: 'box',
    model(m) {
      m.box(0, 0, 0, 4.2, 0.55, 1.4, 0xeceff1);
      for (const [x, s, tone] of [[-1.35, 0.72, 0x5c9a72], [-0.1, 0.86, 0x4b8a66], [1.25, 0.7, 0x6cab7d]]) {
        m.shape(new THREE.IcosahedronGeometry(s, 0), placed(x, 0.72, 0, x * 3, [1.2, 0.95, 0.9]), tone);
      }
    },
  },
  parasol: {
    w: 3, h: 2.6, d: 3, shadow: 'round',
    model(m) {
      m.drum(0, 0, 0, 0.05, 2.5, 0xe9edf0, 5);
      m.drum(0, 2.1, 0, 1.6, 0.55, 0xffffff, 8, 0.05);
      m.drum(0, 0.66, 0, 0.5, 0.06, 0xdfe5ea, 10);
    },
  },
  flagpole: {
    w: 0.4, h: 7.4, d: 0.4, shadow: 'thin',
    model(m) {
      m.drum(0, 0, 0, 0.2, 0.3, STEEL, 8);
      m.drum(0, 0.3, 0, 0.065, 7, 0xf2f4f6, 6, 0.04);
      m.shape(new THREE.SphereGeometry(0.1, 6, 4), placed(0, 7.36, 0), 0xf2f4f6);
    },
  },
  tree: {
    w: 5, h: 7.4, d: 5, shadow: 'round',
    model(m) {
      m.drum(0, 0, 0, 0.2, 2.8, 0x7b6a5c, 5, 0.13);
      m.shape(new THREE.IcosahedronGeometry(2.3, 1), placed(0.2, 4.4, 0.1, 0.4, [1, 0.9, 1]), 0x4f8f6c);
      m.shape(new THREE.IcosahedronGeometry(1.7, 0), placed(-1, 3.7, -0.7, 1), 0x427d60);
      m.shape(new THREE.IcosahedronGeometry(1.6, 0), placed(0.4, 5.9, -0.2, 2), 0x6bab7f);
    },
  },
};

/** Turns a surface around, for shells that are seen from both sides. */
function insideOut(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const index = geometry.index!;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 2));
    index.setX(i + 2, a);
  }
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  return geometry;
}

export function propSize(kind: PropKind): Pick<PropDefinition, 'w' | 'h' | 'd' | 'shadow'> {
  return PROPS[kind];
}

interface Placement {
  matrix: THREE.Matrix4;
  tint: number;
}

/** Collects placements and turns them into instanced meshes. */
export class PropSet {
  private readonly placements = new Map<PropKind, Placement[]>();

  add(kind: PropKind, x: number, y: number, z: number, yaw = 0, scale = 1, tint = 0xffffff): void {
    let list = this.placements.get(kind);
    if (!list) this.placements.set(kind, (list = []));
    list.push({ matrix: placed(x, y, z, yaw, scale), tint });
  }

  build(parent: THREE.Object3D, material: THREE.Material): void {
    const color = new THREE.Color();
    for (const [kind, list] of this.placements) {
      const mesh = new THREE.InstancedMesh(modelGeometry(kind, material), material, list.length);
      list.forEach(({ matrix, tint }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.set(tint));
      });
      mesh.name = `city-${kind}`;
      mesh.computeBoundingSphere();
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
  }
}

function modelGeometry(kind: PropKind, material: THREE.Material): THREE.BufferGeometry {
  const batch = new GeometryBatch();
  PROPS[kind].model(new Modeller(batch, material));
  return batch.build(new THREE.Group())[0].geometry;
}
