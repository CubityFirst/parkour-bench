/**
 * The pace-setter's kit as meshes: two arms (upper arm, forearm, hand), two legs (thigh, shin,
 * shoe), a hip piece, the top above it as far as the chest, and an unseen torso-and-head that only
 * exists in the shadow map.
 *
 * Everything is built from boxes, cylinders, capsules and spheres. Each part is one merged
 * geometry coloured per vertex, so one flat, matte material serves however many colours a part
 * carries (a sleeve with its cuff bands, a shoe with its sole). The legs share one such material;
 * each arm has its own copy, because an arm can fade out of the view while it goes on casting its
 * shadow.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lerp } from '../core/math';
import { PALETTE } from '../core/Palette';

/** Arm proportions in metres. Limb meshes run from their parent joint along +Y. */
export const ARM = {
  upperLength: 0.29,
  forearmLength: 0.27,
  /** Wrist joint to the tips of the fingers. */
  handLength: 0.19,
  /** Wrist joint to the middle of the palm, along the fingers. */
  palmOffset: 0.06,
  /** How far the palm's underside lies below the wrist joint. */
  palmDrop: 0.016,
} as const;

/** Leg proportions in metres. */
export const LEG = {
  thighLength: 0.44,
  shinLength: 0.43,
  /** Height of the ankle joint above the ground when the shoe stands flat. */
  ankleHeight: 0.1,
  /** Sideways distance of each hip joint from the body's centre line. */
  hipSpacing: 0.1,
} as const;

/** Eye to hip joint distance of the unseen torso when standing upright. */
export const TORSO_LENGTH = 0.69;

/** Hip line to the chest end of the top that shows under the view, at rest. */
export const TRUNK_LENGTH = 0.36;

const SHOULDER_RADIUS = 0.05;
const ELBOW_RADIUS = 0.042;
const WRIST_RADIUS = 0.031;
/** Distance of each white cuff band from the wrist, and their width. */
const CUFF_BAND_OFFSETS = [0.03, 0.056] as const;
const CUFF_BAND_WIDTH = 0.013;
/** The bands stand this proud of the sleeve, which also keeps them from fighting it for depth. */
const CUFF_BAND_RAISE = 0.002;

export const HIP_RADIUS = 0.074;
export const KNEE_RADIUS = 0.052;
export const ANKLE_RADIUS = 0.04;

/**
 * The top narrows toward the chest. Seen from the eye the chest end is the near end, and a body
 * as broad there as a real one would fan out across the bottom of the frame.
 */
const TRUNK_WAIST_RADIUS = 0.118;
const TRUNK_CHEST_RADIUS = 0.1;
/** A body is wider than it is deep. */
const TRUNK_WIDTH_SCALE = 1.3;
const TRUNK_DEPTH_SCALE = 0.8;
/** The white band at the hem of the top: its lower edge above the hip line, and its width. */
const HEM_BAND_OFFSET = 0.03;
const HEM_BAND_WIDTH = 0.022;

/** The back of the hand slopes from the wrist down to the knuckles; the ring lies on that slope. */
const PALM_NEAR = { z: -0.012, halfWidth: 0.037, bottom: -0.02, top: 0.028 } as const;
const PALM_FAR = { z: -0.1, halfWidth: 0.044, bottom: -0.012, top: 0.017 } as const;
const RING_CENTRE_Z = -0.066;

const ROUND_SEGMENTS = 14;

/** An arm fainter than this is not drawn in the view at all. */
const UNSEEN_OPACITY = 0.004;

export interface ArmParts {
  upper: THREE.Mesh;
  forearm: THREE.Mesh;
  hand: THREE.Mesh;
}

export interface LegParts {
  thigh: THREE.Mesh;
  shin: THREE.Mesh;
  shoe: THREE.Mesh;
}

/** Paints a whole geometry one palette colour (stored per vertex, in the renderer's working space). */
function tint(geometry: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const color = new THREE.Color(hex);
  const count = geometry.getAttribute('position').count;
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    data[i * 3] = color.r;
    data[i * 3 + 1] = color.g;
    data[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  geometry.deleteAttribute('uv'); // nothing is textured
  return geometry;
}

/** Merges tinted pieces into one geometry and frees the pieces. */
function fuse(pieces: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  return merged;
}

/** A tapered limb from the origin along +Y with rounded joints at both ends. */
function createLimbGeometry(length: number, startRadius: number, endRadius: number, hex: number): THREE.BufferGeometry {
  const shaft = new THREE.CylinderGeometry(endRadius, startRadius, length, ROUND_SEGMENTS, 1, true);
  shaft.translate(0, length / 2, 0);
  const startJoint = new THREE.SphereGeometry(startRadius, ROUND_SEGMENTS, 8);
  const endJoint = new THREE.SphereGeometry(endRadius, ROUND_SEGMENTS, 8);
  endJoint.translate(0, length, 0);
  return fuse([tint(shaft, hex), tint(startJoint, hex), tint(endJoint, hex)]);
}

/** Elbow at the origin, wrist at +Y: a teal sleeve with two white bands above the wrist. */
function createForearmGeometry(): THREE.BufferGeometry {
  const length = ARM.forearmLength;
  const sleeve = new THREE.CylinderGeometry(WRIST_RADIUS, ELBOW_RADIUS, length, ROUND_SEGMENTS, 1);
  sleeve.translate(0, length / 2, 0);
  const elbow = new THREE.SphereGeometry(ELBOW_RADIUS, ROUND_SEGMENTS, 8);
  const pieces = [tint(sleeve, PALETTE.kitSleeve), tint(elbow, PALETTE.kitSleeve)];
  for (const offset of CUFF_BAND_OFFSETS) {
    const y = length - offset;
    // The sleeve tapers, so each band takes the sleeve's radius at its wider (elbow-side) edge.
    const radius = lerp(ELBOW_RADIUS, WRIST_RADIUS, (y - CUFF_BAND_WIDTH / 2) / length) + CUFF_BAND_RAISE;
    const band = new THREE.CylinderGeometry(radius, radius, CUFF_BAND_WIDTH, ROUND_SEGMENTS, 1);
    band.translate(0, y, 0);
    pieces.push(tint(band, PALETTE.routeWhite));
  }
  return fuse(pieces);
}

/** One end of a tapered box: a rectangle across the box's length, at `z`. */
interface Section {
  z: number;
  halfWidth: number;
  bottom: number;
  top: number;
}

/** A box along -Z that changes its cross-section from `near` to `far`, with flat-shaded faces. */
function createTaperedBox(near: Section, far: Section): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const position = box.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const end = position.getZ(i) > 0 ? near : far;
    position.setXYZ(
      i,
      position.getX(i) * 2 * end.halfWidth,
      lerp(end.bottom, end.top, position.getY(i) + 0.5),
      end.z,
    );
  }
  box.computeVertexNormals();
  return box;
}

/**
 * A relaxed open glove: wrist at the origin, fingers toward -Z, back of the hand toward +Y, with
 * the white ring on the back. `side` puts the thumb on the body's side (-1 left hand, +1 right).
 */
function createHandGeometry(side: -1 | 1): THREE.BufferGeometry {
  const cuff = new THREE.CylinderGeometry(0.039, 0.039, 0.036, ROUND_SEGMENTS, 1);
  cuff.rotateX(Math.PI / 2);
  cuff.scale(1.08, 0.86, 1);
  cuff.translate(0, 0.002, -0.004);

  const palm = createTaperedBox(PALM_NEAR, PALM_FAR);
  // The fingers droop from the knuckles and curl a little more at their second joint.
  const fingers = createTaperedBox(
    { z: PALM_FAR.z, halfWidth: 0.043, bottom: -0.011, top: 0.016 },
    { z: -0.15, halfWidth: 0.04, bottom: -0.019, top: 0.005 },
  );
  const fingertips = createTaperedBox(
    { z: -0.15, halfWidth: 0.04, bottom: -0.019, top: 0.005 },
    { z: -ARM.handLength, halfWidth: 0.036, bottom: -0.036, top: -0.016 },
  );

  const thumb = createTaperedBox(
    { z: 0, halfWidth: 0.014, bottom: -0.013, top: 0.011 },
    { z: -0.072, halfWidth: 0.011, bottom: -0.011, top: 0.007 },
  );
  thumb.rotateY(side * 0.5);
  thumb.translate(-side * 0.034, -0.004, -0.03);

  const slope = Math.atan2(PALM_NEAR.top - PALM_FAR.top, PALM_NEAR.z - PALM_FAR.z);
  const along = (PALM_NEAR.z - RING_CENTRE_Z) / (PALM_NEAR.z - PALM_FAR.z);
  const ring = new THREE.RingGeometry(0.0165, 0.0255, 28);
  ring.rotateX(-Math.PI / 2 - slope);
  // Just proud of the glove, so the two never fight for depth.
  ring.translate(0, lerp(PALM_NEAR.top, PALM_FAR.top, along) + 0.001, RING_CENTRE_Z);

  return fuse([
    tint(cuff, PALETTE.kitGlove),
    tint(palm, PALETTE.kitGlove),
    tint(fingers, PALETTE.kitGlove),
    tint(fingertips, PALETTE.kitGlove),
    tint(thumb, PALETTE.kitGlove),
    tint(ring, PALETTE.routeWhite),
  ]);
}

/** Ankle joint at the origin, toe toward -Z: an off-white upper with a sloped toe on a dark sole. */
function createShoeGeometry(): THREE.BufferGeometry {
  const ground = -LEG.ankleHeight;
  const soleThickness = 0.028;
  const sole = new THREE.BoxGeometry(0.104, soleThickness, 0.288);
  sole.translate(0, ground + soleThickness / 2, -0.06);

  const upperHeight = 0.07;
  const upper = new THREE.BoxGeometry(0.096, upperHeight, 0.272, 1, 1, 3);
  upper.translate(0, ground + soleThickness + upperHeight / 2, -0.06);
  // Slope the top down toward the toe so the shoe reads as a shoe from above, not as a brick.
  const position = upper.getAttribute('position');
  const top = ground + soleThickness + upperHeight;
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i);
    if (position.getY(i) > top - 1e-4 && z < -0.02) {
      position.setY(i, top - (z < -0.15 ? 0.04 : z < -0.06 ? 0.03 : 0.012));
    }
  }
  upper.computeVertexNormals();

  const collar = new THREE.CylinderGeometry(0.05, 0.05, 0.05, ROUND_SEGMENTS, 1);
  collar.translate(0, -0.015, 0.012);

  return fuse([tint(sole, PALETTE.kitSole), tint(upper, PALETTE.kitShoe), tint(collar, PALETTE.kitShoe)]);
}

/** Hip piece centred on the hip line, running from one hip joint to the other along X. */
function createPelvisGeometry(): THREE.BufferGeometry {
  const pelvis = new THREE.CapsuleGeometry(0.086, LEG.hipSpacing * 2, 6, ROUND_SEGMENTS);
  pelvis.rotateZ(Math.PI / 2);
  pelvis.scale(1, 1, 0.86);
  return tint(pelvis, PALETTE.kitTrouser);
}

/**
 * Hip line at the origin, chest toward +Y: the top the sleeves belong to, with one white band at
 * its hem. Only its front below the chest is ever seen, from above.
 */
function createTrunkGeometry(): THREE.BufferGeometry {
  const top = new THREE.CylinderGeometry(TRUNK_CHEST_RADIUS, TRUNK_WAIST_RADIUS, TRUNK_LENGTH, ROUND_SEGMENTS, 1);
  top.translate(0, TRUNK_LENGTH / 2, 0);
  const bandTop = HEM_BAND_OFFSET + HEM_BAND_WIDTH;
  const bandRadius = lerp(TRUNK_WAIST_RADIUS, TRUNK_CHEST_RADIUS, bandTop / TRUNK_LENGTH) + CUFF_BAND_RAISE;
  const band = new THREE.CylinderGeometry(bandRadius, bandRadius, HEM_BAND_WIDTH, ROUND_SEGMENTS, 1, true);
  band.translate(0, bandTop - HEM_BAND_WIDTH / 2, 0);
  const trunk = fuse([tint(top, PALETTE.kitSleeve), tint(band, PALETTE.routeWhite)]);
  trunk.scale(TRUNK_WIDTH_SCALE, 1, TRUNK_DEPTH_SCALE);
  return trunk;
}

/** Head at the origin, torso hanging toward -Y down to the hips: the part of the silhouette no limb covers. */
function createShadowProxyGeometry(): THREE.BufferGeometry {
  const head = new THREE.SphereGeometry(0.11, 12, 8);
  const torsoRadius = 0.13;
  const top = -0.12;
  const torso = new THREE.CapsuleGeometry(torsoRadius, TORSO_LENGTH - torsoRadius * 2 + top, 4, 12);
  torso.translate(0, (top - TORSO_LENGTH) / 2, 0);
  torso.scale(1.42, 1, 0.92); // shoulders are wider than the chest is deep
  for (const piece of [head, torso]) piece.deleteAttribute('uv');
  return fuse([head, torso]);
}

export class BodyKit {
  /** Index 0 is the left side, 1 the right. */
  readonly arms: readonly [ArmParts, ArmParts];
  readonly legs: readonly [LegParts, LegParts];
  readonly pelvis: THREE.Mesh;
  /** The top from the hips to the chest: what the view finds above the legs when it looks down. */
  readonly trunk: THREE.Mesh;
  /** Torso and head, drawn into the shadow map and nowhere else. */
  readonly shadowProxy: THREE.Mesh;

  private readonly material = new THREE.MeshLambertMaterial({ vertexColors: true });
  /** Left and right. Blended from the start, so fading an arm never asks for another shader. */
  private readonly armMaterials = [
    new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }),
    new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }),
  ] as const;
  private readonly shadowOnlyMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  private readonly geometries: THREE.BufferGeometry[] = [];

  constructor() {
    // A pass that swaps materials scene-wide (a depth or normal pre-pass) must not paint the proxy either.
    this.shadowOnlyMaterial.allowOverride = false;

    const upperArm = this.own(createLimbGeometry(ARM.upperLength, SHOULDER_RADIUS, ELBOW_RADIUS, PALETTE.kitSleeve));
    const forearm = this.own(createForearmGeometry());
    const thigh = this.own(createLimbGeometry(LEG.thighLength, HIP_RADIUS, KNEE_RADIUS, PALETTE.kitTrouser));
    const shin = this.own(createLimbGeometry(LEG.shinLength, KNEE_RADIUS, ANKLE_RADIUS, PALETTE.kitTrouser));
    const shoe = this.own(createShoeGeometry());

    const arm = (side: -1 | 1, label: string): ArmParts => {
      const material = this.armMaterials[side < 0 ? 0 : 1];
      return {
        upper: this.part(upperArm, `body:upper-arm-${label}`, material),
        forearm: this.part(forearm, `body:forearm-${label}`, material),
        hand: this.part(this.own(createHandGeometry(side)), `body:hand-${label}`, material),
      };
    };
    const leg = (label: string): LegParts => ({
      thigh: this.part(thigh, `body:thigh-${label}`, this.material),
      shin: this.part(shin, `body:shin-${label}`, this.material),
      shoe: this.part(shoe, `body:shoe-${label}`, this.material),
    });
    this.arms = [arm(-1, 'left'), arm(1, 'right')];
    this.legs = [leg('left'), leg('right')];
    this.pelvis = this.part(this.own(createPelvisGeometry()), 'body:pelvis', this.material);
    this.trunk = this.part(this.own(createTrunkGeometry()), 'body:trunk', this.material);
    // The shadow's torso is the proxy's. This one leans to stay out of the picture, which its
    // own shadow would give away.
    this.trunk.castShadow = false;

    this.shadowProxy = new THREE.Mesh(this.own(createShadowProxyGeometry()), this.shadowOnlyMaterial);
    this.shadowProxy.name = 'body:shadow-proxy';
    this.shadowProxy.castShadow = true;
  }

  /**
   * How solid an arm (0 left, 1 right) is in the view, 0..1. Its shadow does not change: an arm
   * at 0 is drawn into the shadow map and nowhere else, like the torso.
   */
  setArmOpacity(index: 0 | 1, opacity: number): void {
    const material = this.armMaterials[index];
    const seen = opacity > UNSEEN_OPACITY;
    material.opacity = opacity;
    material.colorWrite = seen;
    material.depthWrite = seen;
    material.allowOverride = seen;
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose();
    this.material.dispose();
    for (const material of this.armMaterials) material.dispose();
    this.shadowOnlyMaterial.dispose();
  }

  private own(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
    this.geometries.push(geometry);
    return geometry;
  }

  private part(geometry: THREE.BufferGeometry, name: string, material: THREE.Material): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    // The kit takes shadows too. Left sunlit it glows in the shade of a duct or a tower as if it
    // were pasted onto the picture; the price is a soft-edged shadow of the body on itself.
    mesh.receiveShadow = true;
    return mesh;
  }
}
