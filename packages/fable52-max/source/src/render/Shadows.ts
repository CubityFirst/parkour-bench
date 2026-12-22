/**
 * Sun shadows for a first-person game.
 *
 * three.js ships a two-cascade sun shadow (`SunLightShadow`). Its stock fitting follows
 * the camera projection exactly, which has two drawbacks here:
 *
 *  - the field of view changes with speed, so the cascades would breathe and the shadow
 *    edges would crawl every time the player accelerates;
 *  - the split between the cascades is derived from the far distance, which puts it too
 *    far out for crisp shadows around the player's feet.
 *
 * `CourseSunShadow` keeps the renderer integration (atlas layout, uniforms, shader) and
 * replaces only the fitting: fixed field of view, explicit split distance, constant
 * cascade size, texel snapping. It also scales the normal offset with each cascade's
 * texel size, which needs a one-line change to the shadow shader chunk.
 */
import * as THREE from 'three';
import { SunLightShadow } from 'three/addons/lights/SunLightShadow.js';

/** Fields of `SunLightShadow` / `LightShadow` that are not part of the public typings. */
interface ShadowInternals {
  _cameras: THREE.OrthographicCamera[];
  _matrices: THREE.Matrix4[];
  _frustums: THREE.Frustum[];
  _cascadeData: THREE.Vector4[];
  _viewports: THREE.Vector4[];
  _updateMatrix(camera: THREE.Camera, matrix: THREE.Matrix4, frustum: THREE.Frustum, viewport?: THREE.Vector4): void;
}

const CASCADES = 2;
/** Fraction of a cascade's depth range over which it blends into the next one. */
const FADE = 0.16;

let perCascadeBias = false;

/**
 * Makes the sun shadow's normal offset proportional to the texel size of the cascade
 * being sampled (the fourth component of the per-cascade data, unused by three.js).
 * Must run before any material is compiled. Returns false if the shader chunk does not
 * look as expected, in which case the stock behaviour (constant offset) stays in place.
 */
export function installCascadeNormalBias(): boolean {
  if (perCascadeBias) return true;
  const chunks = THREE.ShaderChunk as Record<string, string>;
  const src = chunks.shadowmap_pars_fragment;
  const declaration =
    'vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );';
  const use = 'sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition';
  if (!src || !src.includes(declaration) || !src.includes(use)) return false;
  chunks.shadowmap_pars_fragment = src
    .replace(declaration, '')
    .replace(
      use,
      'sunShadowMatrix[ cascadeOffset + i ] * vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * ( sunLightShadow.shadowNormalBias * cascade.w ), 1.0 )',
    );
  perCascadeBias = true;
  return true;
}

const lightOrientation = new THREE.Matrix4();
const viewToLight = new THREE.Matrix4();
const lightDirection = new THREE.Vector3();
const up = new THREE.Vector3();
const centre = new THREE.Vector3();
const origin = new THREE.Vector3();
const corner = new THREE.Vector3();
const corners: THREE.Vector3[] = [];
for (let i = 0; i < 8; i++) corners.push(new THREE.Vector3());
const SIGNS: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];

export class CourseSunShadow extends SunLightShadow {
  /** Vertical field of view (degrees) the cascades are fitted to; at least the widest gameplay FOV. */
  fitFov = 84;
  /** View depth at which the near cascade hands over to the far one. */
  split = 24;
  /** How far towards the sun shadow casters are still captured. */
  casterRange = 170;
  /** Normal offset in shadow texels (used when the per-cascade shader patch is active). */
  normalBiasTexels = 1.1;
  /** Normal offset in metres (fallback without the patch). */
  normalBiasMetres = 0.05;

  constructor() {
    super();
    this.normalBias = perCascadeBias ? this.normalBiasTexels : this.normalBiasMetres;
  }

  override updateMatrices(light: THREE.Light, viewCamera?: THREE.Camera): void {
    const cam = viewCamera as THREE.PerspectiveCamera | undefined;
    if (!cam) return;
    if (!cam.isPerspectiveCamera) {
      super.updateMatrices(light, viewCamera);
      return;
    }
    const self = this as unknown as ShadowInternals;
    this.normalBias = perCascadeBias ? this.normalBiasTexels : this.normalBiasMetres;

    // Inset the cascade viewports so filtering never reads across atlas tiles.
    const insetX = Math.min(0.25, (Math.ceil(this.radius) + 1) / this.mapSize.x);
    const insetY = Math.min(0.25, (Math.ceil(this.radius) + 1) / this.mapSize.y);
    for (let i = 0; i < CASCADES; i++) self._viewports[i].set(i + insetX, insetY, 1 - 2 * insetX, 1 - 2 * insetY);
    const resolutionX = this.mapSize.x * (1 - 2 * insetX);
    const resolutionY = this.mapSize.y * (1 - 2 * insetY);

    const near = cam.near;
    const far = Math.max(near + 2, Math.min(this.camera.far, cam.far));
    const split = Math.min(this.split, near + (far - near) * 0.6);

    lightDirection.setFromMatrixPosition(light.matrixWorld).negate().normalize();
    up.set(0, 1, 0);
    if (Math.abs(up.dot(lightDirection)) > 0.99) up.set(0, 0, 1);
    lightOrientation.lookAt(origin, lightDirection, up);
    viewToLight.copy(lightOrientation).transpose().multiply(cam.matrixWorld);

    // Fixed-FOV frustum: tangent of the half angles.
    const ty = Math.tan((Math.max(this.fitFov, cam.fov) * Math.PI) / 360);
    const tx = ty * cam.aspect;

    // Highest point of the whole shadowed range, as seen from the light.
    let ceiling = -Infinity;
    for (const [sx, sy] of SIGNS) {
      for (const d of [near, far]) {
        corner.set(sx * tx * d, sy * ty * d, -d).applyMatrix4(viewToLight);
        if (corner.z > ceiling) ceiling = corner.z;
      }
    }
    ceiling += this.casterRange;

    const shadowNear = this.camera.near;
    let begin = near;
    for (let i = 0; i < CASCADES; i++) {
      const end = i === CASCADES - 1 ? far : split;
      const sliceStart = i === 0 ? near : split;
      const fadeStart = end - FADE * (end - sliceStart);

      // Bounding sphere of the slice: its size does not depend on where the camera looks,
      // so the shadow map keeps the same texel size as the view turns.
      centre.set(0, 0, 0);
      let k = 0;
      for (const [sx, sy] of SIGNS) {
        for (const d of [begin, end]) {
          corners[k].set(sx * tx * d, sy * ty * d, -d).applyMatrix4(viewToLight);
          centre.add(corners[k]);
          k++;
        }
      }
      centre.multiplyScalar(1 / 8);
      let radiusSq = 0;
      let floor = Infinity;
      for (let j = 0; j < 8; j++) {
        radiusSq = Math.max(radiusSq, corners[j].distanceToSquared(centre));
        floor = Math.min(floor, corners[j].z);
      }
      // Quantised so rounding noise can never change the texel size from frame to frame.
      let radius = Math.ceil(Math.sqrt(radiusSq) * 8) / 8;
      radius /= 1 - 1 / Math.min(resolutionX, resolutionY);
      const texelX = (2 * radius) / resolutionX;
      const texelY = (2 * radius) / resolutionY;
      centre.x = Math.round(centre.x / texelX) * texelX;
      centre.y = Math.round(centre.y / texelY) * texelY;

      self._cascadeData[i].set(i === 0 ? -1e10 : begin, end, fadeStart, Math.max(texelX, texelY));

      centre.z = ceiling + shadowNear;
      centre.applyMatrix4(lightOrientation);
      const c = self._cameras[i];
      c.position.copy(centre);
      c.quaternion.setFromRotationMatrix(lightOrientation);
      c.left = -radius;
      c.right = radius;
      c.top = radius;
      c.bottom = -radius;
      c.near = shadowNear;
      c.far = ceiling - floor + 2 * shadowNear;
      c.coordinateSystem = this.camera.coordinateSystem;
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
      self._updateMatrix(c, self._matrices[i], self._frustums[i], self._viewports[i]);

      // The next cascade starts where this one begins to fade out.
      begin = fadeStart;
    }
  }
}
