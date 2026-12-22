import * as THREE from 'three';
import { SunLightShadow } from 'three/addons/lights/SunLightShadow.js';

/** Metres of tall buildings towards the sun that may still cast into the visible area. */
const CASTER_REACH = 300;
/** Metres behind the shadow box centre (away from the sun) that still receive shadows. */
const RECEIVER_REACH = 280;

const lightRotation = new THREE.Matrix4();
const worldToLight = new THREE.Matrix4();
const origin = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
const rayDirection = new THREE.Vector3();
const heading = new THREE.Vector3();
const centre = new THREE.Vector3();
const atlasMatrix = new THREE.Matrix4();

/**
 * Two shadow boxes of FIXED size that follow the camera: a small sharp one around the runner and a
 * wide one for the rest of the course. The addon fits its cascades to the view frustum instead,
 * which changes the texel size whenever the field of view changes - and the speed effect does that
 * all the time, so the shadow edges would crawl. Here the texel grid never moves.
 */
export class SunShadow extends SunLightShadow {
  /** Half extents of the two boxes in metres. */
  readonly radii: [number, number] = [28, 150];
  /** Per-box data that the renderer forwards to the shader; x = offset along the normal in metres. */
  private readonly boxData = (this as unknown as { _cascadeData: THREE.Vector4[] })._cascadeData;

  override updateMatrices(light: THREE.Light, viewCamera?: THREE.Camera): void {
    if (!viewCamera) return;
    rayDirection.setFromMatrixPosition(light.matrixWorld).negate().normalize();
    lightRotation.lookAt(origin, rayDirection, up);
    worldToLight.copy(lightRotation).transpose();
    viewCamera.getWorldDirection(heading).setY(0);

    const extents = this.getFrameExtents();
    // Keeps the filter kernel of one box from reading its neighbour in the atlas.
    const inset = 4 / this.mapSize.x;

    this.radii.forEach((radius, index) => {
      const camera = this.getCamera(index);
      const viewport = this.getViewport(index).set(index + inset, inset, 1 - 2 * inset, 1 - 2 * inset);

      // Look ahead: most of the box should lie where the runner is looking.
      centre.setFromMatrixPosition(viewCamera.matrixWorld).addScaledVector(heading, radius * 0.62);
      centre.applyMatrix4(worldToLight);
      const texel = (2 * radius) / (this.mapSize.x * viewport.z);
      // As far as the filter reaches: enough to keep a lit surface from shadowing itself.
      this.boxData[index].x = texel * (index === 0 && this.radius > 1 ? 2.5 : 1.5);
      centre.x = Math.round(centre.x / texel) * texel;
      centre.y = Math.round(centre.y / texel) * texel;
      centre.z += CASTER_REACH;

      camera.position.copy(centre).applyMatrix4(lightRotation);
      camera.quaternion.setFromRotationMatrix(lightRotation);
      camera.left = camera.bottom = -radius;
      camera.right = camera.top = radius;
      camera.near = 0;
      camera.far = CASTER_REACH + RECEIVER_REACH;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      const toClip = this.getMatrix(index).multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      this.getFrustum(index).setFromProjectionMatrix(toClip, camera.coordinateSystem, camera.reversedDepth);
      // Clip space to the box's tile in the atlas.
      const sx = (0.5 * viewport.z) / extents.x;
      const sy = (0.5 * viewport.w) / extents.y;
      atlasMatrix.set(sx, 0, 0, sx + viewport.x / extents.x, 0, sy, 0, sy + viewport.y / extents.y, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      toClip.premultiply(atlasMatrix);
    });
  }
}

/**
 * Replaces three's sun shadow lookup: picks the box by position rather than by view depth (so the
 * sharp one is used wherever it reaches) and filters with a noise-free tent kernel.
 */
const SUN_SHADOW_GLSL = /* glsl */ `
float shadowTap( sampler2DShadow shadowMap, vec2 base, float u, float v, vec2 texel, float depth ) {
  return textureLod( shadowMap, vec3( base + vec2( u, v ) * texel, depth ), 0.0 );
}
// Tent filters built from bilinear comparison taps: 9 taps cover 5x5 texels, 4 taps cover 3x3.
float sunShadowWide( sampler2DShadow shadowMap, vec3 coord, vec2 size ) {
  vec2 position = coord.xy * size, texel = 1.0 / size;
  vec2 base = floor( position + 0.5 );
  vec2 f = position + 0.5 - base;
  base = ( base - 0.5 ) * texel;
  vec2 w0 = 4.0 - 3.0 * f, w2 = 1.0 + 3.0 * f;
  vec2 o0 = ( 3.0 - 2.0 * f ) / w0 - 2.0, o1 = ( 3.0 + f ) / 7.0, o2 = f / w2 + 2.0;
  return (
    w0.y * ( w0.x * shadowTap( shadowMap, base, o0.x, o0.y, texel, coord.z ) + 7.0 * shadowTap( shadowMap, base, o1.x, o0.y, texel, coord.z ) + w2.x * shadowTap( shadowMap, base, o2.x, o0.y, texel, coord.z ) ) +
    7.0 * ( w0.x * shadowTap( shadowMap, base, o0.x, o1.y, texel, coord.z ) + 7.0 * shadowTap( shadowMap, base, o1.x, o1.y, texel, coord.z ) + w2.x * shadowTap( shadowMap, base, o2.x, o1.y, texel, coord.z ) ) +
    w2.y * ( w0.x * shadowTap( shadowMap, base, o0.x, o2.y, texel, coord.z ) + 7.0 * shadowTap( shadowMap, base, o1.x, o2.y, texel, coord.z ) + w2.x * shadowTap( shadowMap, base, o2.x, o2.y, texel, coord.z ) )
  ) / 144.0;
}
float sunShadowNarrow( sampler2DShadow shadowMap, vec3 coord, vec2 size ) {
  vec2 position = coord.xy * size, texel = 1.0 / size;
  vec2 base = floor( position + 0.5 );
  vec2 f = position + 0.5 - base;
  base = ( base - 0.5 ) * texel;
  vec2 w0 = 3.0 - 2.0 * f, w1 = 1.0 + 2.0 * f;
  vec2 o0 = ( 2.0 - f ) / w0 - 1.0, o1 = f / w1 + 1.0;
  return (
    w0.x * w0.y * shadowTap( shadowMap, base, o0.x, o0.y, texel, coord.z ) + w1.x * w0.y * shadowTap( shadowMap, base, o1.x, o0.y, texel, coord.z ) +
    w0.x * w1.y * shadowTap( shadowMap, base, o0.x, o1.y, texel, coord.z ) + w1.x * w1.y * shadowTap( shadowMap, base, o1.x, o1.y, texel, coord.z )
  ) / 16.0;
}
vec3 sunShadowCoord( int box, float bias ) {
  vec3 position = vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunShadowCascade[ box ].x;
  vec3 coord = ( sunShadowMatrix[ box ] * vec4( position, 1.0 ) ).xyz;
  coord.z += bias;
  return coord;
}
float getSunShadow( sampler2DShadow shadowMap, SunLightShadow sunLightShadow, int shadowIndex ) {
  int box = shadowIndex * SUN_LIGHT_CASCADES;
  vec3 near = sunShadowCoord( box, sunLightShadow.shadowBias );
  vec2 rim = abs( near.xy * vec2( 4.0, 2.0 ) - 1.0 );
  float leaveNear = smoothstep( 0.82, 0.96, max( rim.x, rim.y ) );
  float shadow = 1.0;
  if ( leaveNear < 1.0 ) {
    shadow = sunLightShadow.shadowRadius > 1.0
      ? sunShadowWide( shadowMap, near, sunLightShadow.shadowMapSize )
      : sunShadowNarrow( shadowMap, near, sunLightShadow.shadowMapSize );
  }
  if ( leaveNear > 0.0 ) {
    vec3 far = sunShadowCoord( box + 1, sunLightShadow.shadowBias );
    rim = abs( far.xy * vec2( 4.0, 2.0 ) - vec2( 3.0, 1.0 ) );
    // Past the rim of the wide box everything counts as lit.
    float leaveFar = smoothstep( 0.85, 0.97, max( rim.x, rim.y ) );
    float distant = leaveFar < 1.0 ? sunShadowNarrow( shadowMap, far, sunLightShadow.shadowMapSize ) : 1.0;
    shadow = mix( shadow, mix( distant, 1.0, leaveFar ), leaveNear );
  }
  return shadow;
}`;

/**
 * Lets both sides of every surface cast. By default three only uses the far side of an object, but
 * the merged course geometry leaves out faces nobody can see, and light would leak in through them.
 */
export function castFromBothSides(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.castShadow) return;
    const materials: THREE.Material[] = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) material.shadowSide ??= THREE.DoubleSide;
  });
}

let installed = false;

/** Must run before the first material is compiled. */
export function installSunShadow(): void {
  if (installed) return;
  installed = true;
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  const start = chunk.indexOf('float getSunShadow(');
  const end = chunk.indexOf('}', chunk.indexOf('return shadow;', start)) + 1;
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, start) + SUN_SHADOW_GLSL + chunk.slice(end);
}
