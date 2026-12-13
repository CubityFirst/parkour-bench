/**
 * Geometry / material factory and rig structure of the first-person viewmodel.
 * Everything is shared between the left and right limb (the left hand mirrors only through placement),
 * so the whole body is 20 meshes, 7 geometries and 8 materials.
 *
 * Local conventions
 *  - segment meshes (sleeves, trousers): origin = start joint, the cylinder grows along local +Y
 *  - hand group: +Y = fingers, -Z = palm normal, local X = across the hand (thumb on the inner side)
 *  - foot group: origin = ankle, toe along local -Z, sole underneath
 */
import * as THREE from 'three';

/** Limb dimensions in metres (view space = metres in front of the eye). */
export const DIM = {
  UPPER_ARM: 0.36,
  FOREARM: 0.34,
  THIGH: 0.47,
  SHIN: 0.47,
  /** Ankle height above the ground. */
  ANKLE: 0.085,
} as const;

/** Sleeve / glove / trouser / shoe colours (sRGB hex). Red is the brand accent, used sparingly. */
export const VIEW_COLORS = {
  SLEEVE_UPPER: 0xdfe3e8,
  SLEEVE_FORE: 0xf5f7f9,
  GLOVE: 0xe9ecef,
  RED: 0xe3262b,
  TROUSER_THIGH: 0xd3d8de,
  TROUSER_SHIN: 0xe4e7eb,
  SHOE: 0xf8f9fb,
  SOLE: 0xe3262b,
} as const;

/** Owns every geometry / material of the viewmodel so dispose() is one call. */
export class ViewAssets {
  // geometries
  readonly upperArmGeo: THREE.BufferGeometry;
  readonly foreArmGeo: THREE.BufferGeometry;
  readonly cuffGeo: THREE.BufferGeometry;
  readonly thighGeo: THREE.BufferGeometry;
  readonly shinGeo: THREE.BufferGeometry;
  /** Unit sphere (palm, thumb, shoe upper); scaled per mesh. */
  readonly sphereGeo: THREE.BufferGeometry;
  /** Unit cylinder along Y centred on the origin (knuckle band); scaled per mesh. */
  readonly bandGeo: THREE.BufferGeometry;
  /** Unit box (shoe sole); scaled per mesh. */
  readonly boxGeo: THREE.BufferGeometry;

  // materials: arms (opaque) ...
  readonly sleeveUpperMat: THREE.MeshLambertMaterial;
  readonly sleeveForeMat: THREE.MeshLambertMaterial;
  readonly gloveMat: THREE.MeshLambertMaterial;
  readonly redMat: THREE.MeshLambertMaterial;
  // ... legs (transparent so they can fade in with opacity)
  readonly thighMat: THREE.MeshLambertMaterial;
  readonly shinMat: THREE.MeshLambertMaterial;
  readonly shoeMat: THREE.MeshLambertMaterial;
  readonly soleMat: THREE.MeshLambertMaterial;

  private readonly geometries: THREE.BufferGeometry[];
  private readonly materials: THREE.MeshLambertMaterial[];
  /** The leg materials; their `opacity` is driven by PlayerBody. */
  readonly legMaterials: readonly THREE.MeshLambertMaterial[];

  constructor() {
    /** Tapered cylinder from the start joint (radius r0) along +Y to the end joint (radius r1). */
    const segment = (r0: number, r1: number, length: number, radial = 10): THREE.BufferGeometry => {
      const g = new THREE.CylinderGeometry(r1, r0, length, radial, 1);
      g.translate(0, length / 2, 0);
      return g;
    };
    this.upperArmGeo = segment(0.058, 0.049, DIM.UPPER_ARM);
    this.foreArmGeo = segment(0.049, 0.039, DIM.FOREARM);
    this.cuffGeo = segment(0.047, 0.047, 0.045, 12);
    this.thighGeo = segment(0.088, 0.066, DIM.THIGH, 10);
    this.shinGeo = segment(0.064, 0.047, DIM.SHIN, 10);
    this.sphereGeo = new THREE.SphereGeometry(1, 12, 8);
    this.bandGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1);
    this.boxGeo = new THREE.BoxGeometry(1, 1, 1);
    this.geometries = [
      this.upperArmGeo,
      this.foreArmGeo,
      this.cuffGeo,
      this.thighGeo,
      this.shinGeo,
      this.sphereGeo,
      this.bandGeo,
      this.boxGeo,
    ];

    const lambert = (hex: number, fade = false): THREE.MeshLambertMaterial => {
      const m = new THREE.MeshLambertMaterial({ color: hex });
      if (fade) {
        // Always on the transparent path (no shader recompile when the opacity changes), but it
        // still writes depth so overlapping leg parts occlude each other correctly.
        m.transparent = true;
        m.depthWrite = true;
        m.opacity = 0;
      }
      return m;
    };
    this.sleeveUpperMat = lambert(VIEW_COLORS.SLEEVE_UPPER);
    this.sleeveForeMat = lambert(VIEW_COLORS.SLEEVE_FORE);
    this.gloveMat = lambert(VIEW_COLORS.GLOVE);
    this.redMat = lambert(VIEW_COLORS.RED);
    this.thighMat = lambert(VIEW_COLORS.TROUSER_THIGH, true);
    this.shinMat = lambert(VIEW_COLORS.TROUSER_SHIN, true);
    this.shoeMat = lambert(VIEW_COLORS.SHOE, true);
    this.soleMat = lambert(VIEW_COLORS.SOLE, true);
    this.legMaterials = [this.thighMat, this.shinMat, this.shoeMat, this.soleMat];
    this.materials = [
      this.sleeveUpperMat,
      this.sleeveForeMat,
      this.gloveMat,
      this.redMat,
      ...this.legMaterials,
    ];
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}

/** One arm: two sleeve segments, a red cuff (aligned with the forearm) and the glove (aligned with the hand). */
export interface ArmRig {
  /** -1 left, +1 right. */
  readonly side: -1 | 1;
  readonly upper: THREE.Mesh;
  readonly fore: THREE.Mesh;
  readonly cuff: THREE.Mesh;
  readonly hand: THREE.Group;
  readonly palm: THREE.Mesh;
  readonly thumb: THREE.Mesh;
  readonly band: THREE.Mesh;
}

/** One leg: trouser segments and a shoe group (upper + red sole). */
export interface LegRig {
  readonly side: -1 | 1;
  readonly thigh: THREE.Mesh;
  readonly shin: THREE.Mesh;
  readonly foot: THREE.Group;
  readonly shoe: THREE.Mesh;
  readonly sole: THREE.Mesh;
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  // The rig is positioned by PlayerBody every frame and always lives right in front of the camera;
  // frustum culling would only cost time (and the bounds of rotated parts are not worth tracking).
  m.frustumCulled = false;
  m.matrixAutoUpdate = true;
  return m;
}

export function buildArm(assets: ViewAssets, side: -1 | 1, parent: THREE.Object3D): ArmRig {
  const upper = mesh(assets.upperArmGeo, assets.sleeveUpperMat);
  const fore = mesh(assets.foreArmGeo, assets.sleeveForeMat);
  const cuff = mesh(assets.cuffGeo, assets.redMat);

  const hand = new THREE.Group();
  // Palm + fingers as one mitten-like ellipsoid (fingers slightly curled look = stylised, low poly).
  const palm = mesh(assets.sphereGeo, assets.gloveMat);
  palm.scale.set(0.043, 0.064, 0.027);
  palm.position.set(0, 0.052, 0);
  // Red knuckle band: a slightly oversized ring around the finger end of the mitten.
  const band = mesh(assets.bandGeo, assets.redMat);
  band.scale.set(0.0365, 0.014, 0.0215);
  band.position.set(0, 0.092, 0);
  // Thumb on the inner side, angled outward at its tip.
  const thumb = mesh(assets.sphereGeo, assets.gloveMat);
  thumb.scale.set(0.017, 0.036, 0.018);
  thumb.position.set(-side * 0.04, 0.03, -0.006);
  thumb.rotation.set(0, 0, -side * 0.35);
  hand.add(palm, band, thumb);

  parent.add(upper, fore, cuff, hand);
  return { side, upper, fore, cuff, hand, palm, thumb, band };
}

export function buildLeg(assets: ViewAssets, side: -1 | 1, parent: THREE.Object3D): LegRig {
  const thigh = mesh(assets.thighGeo, assets.thighMat);
  const shin = mesh(assets.shinGeo, assets.shinMat);
  const foot = new THREE.Group();
  const shoe = mesh(assets.sphereGeo, assets.shoeMat);
  shoe.scale.set(0.058, 0.05, 0.135);
  shoe.position.set(0, -0.03, -0.05);
  const sole = mesh(assets.boxGeo, assets.soleMat);
  sole.scale.set(0.108, 0.03, 0.29);
  sole.position.set(0, -DIM.ANKLE + 0.015, -0.05);
  foot.add(shoe, sole);
  parent.add(thigh, shin, foot);
  return { side, thigh, shin, foot, shoe, sole };
}
