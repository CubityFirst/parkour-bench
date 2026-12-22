/**
 * Sky, sunlight and atmosphere. The sky (gradient, sun and clouds) is rendered once into a
 * cube map that serves as both the background and the reflection in the glass.
 */
import * as THREE from 'three';
import { skyReflection } from './materials';
import { disposeTextures } from './textures';
import type { Vec3 } from './types';

export interface Environment {
  update(focus: Vec3): void;
  dispose(): void;
}

/** Direction toward the sun: high in the south-west, so faces the runner looks at are lit. */
export const SUN_DIRECTION = new THREE.Vector3(-0.46, 0.7, 0.54).normalize();

/** Haze colour; the sky fades to exactly this at the horizon. */
export const HAZE_COLOR = new THREE.Color(0.53, 0.72, 0.93);
const HAZE_DENSITY = 0.00175;

const SHADOW_HALF_EXTENT = 62;
const SHADOW_MAP_SIZE = 2048;
const SUN_DISTANCE = 220;

export function createEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene): Environment {
  installHeightHaze();
  // The world is tone mapped by PostFX; this covers anything drawn straight to the screen.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const sky = renderSky(renderer);
  scene.background = sky.cube.texture;
  skyReflection.texture = sky.reflection.texture;
  scene.fog = new THREE.FogExp2(HAZE_COLOR, HAZE_DENSITY);

  const hemisphere = new THREE.HemisphereLight(0x9cc2fa, 0x969fb8, 1.85);
  const sun = new THREE.DirectionalLight(0xfff0da, 3.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  const camera = sun.shadow.camera;
  camera.left = camera.bottom = -SHADOW_HALF_EXTENT;
  camera.right = camera.top = SHADOW_HALF_EXTENT;
  camera.near = 20;
  camera.far = SUN_DISTANCE + 160;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 1.0;
  scene.add(hemisphere, sun, sun.target);

  // Basis of the shadow camera, used to move it in whole texels.
  const lightRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIRECTION).normalize();
  const lightUp = new THREE.Vector3().crossVectors(SUN_DIRECTION, lightRight).normalize();
  const texel = (SHADOW_HALF_EXTENT * 2) / SHADOW_MAP_SIZE;
  const centre = new THREE.Vector3();
  const started = performance.now();

  return {
    update(focus) {
      const right = Math.round(dot(focus, lightRight) / texel) * texel;
      const up = Math.round(dot(focus, lightUp) / texel) * texel;
      const depth = Math.round(dot(focus, SUN_DIRECTION) / texel) * texel;
      centre
        .copy(lightRight)
        .multiplyScalar(right)
        .addScaledVector(lightUp, up)
        .addScaledVector(SUN_DIRECTION, depth);
      sun.target.position.copy(centre);
      sun.position.copy(centre).addScaledVector(SUN_DIRECTION, SUN_DISTANCE);
      // Clouds drift very slowly.
      scene.backgroundRotation.y = ((performance.now() - started) / 1000) * 0.0012;
    },
    dispose() {
      scene.remove(hemisphere, sun, sun.target);
      scene.background = null;
      scene.fog = null;
      skyReflection.texture = null;
      sun.dispose();
      hemisphere.dispose();
      sky.cube.dispose();
      sky.reflection.dispose();
      disposeTextures();
    },
  };
}

function dot(a: Vec3, b: THREE.Vector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Extends three's exponential fog with a height term: the streets far below sink into a
 * blue haze while the rooftops stay crisp.
 */
function installHeightHaze(): void {
  const chunk = THREE.ShaderChunk;
  chunk.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying vec3 vFogPosition;
  varying float vFogHeight;
#endif`;
  chunk.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  // Interpolate the position, not the distance: distance is not linear across large faces.
  vFogPosition = mvPosition.xyz;
  vFogHeight = dot( viewMatrix[ 1 ].xyz, mvPosition.xyz ) + cameraPosition.y;
#endif`;
  chunk.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying vec3 vFogPosition;
  varying float vFogHeight;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`;
  chunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  float fogDistance = length( vFogPosition );
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDistance * fogDistance );
    float lowness = 1.0 - smoothstep( 0.0, 52.0, vFogHeight );
    fogFactor = max( fogFactor, lowness * ( 1.0 - exp( - fogDistance * 0.006 ) ) * 0.6 );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, fogDistance );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
}

const skyVertex = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;

const skyFragment = /* glsl */ `
uniform vec3 sunDirection;
uniform vec3 hazeColor;
varying vec3 vDirection;

float hash( vec3 p ) {
  p = fract( p * 0.3183099 + vec3( 0.1, 0.2, 0.3 ) );
  p *= 17.0;
  return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) );
}
float noise( vec3 p ) {
  vec3 i = floor( p );
  vec3 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix(
    mix( mix( hash( i ), hash( i + vec3( 1, 0, 0 ) ), f.x ), mix( hash( i + vec3( 0, 1, 0 ) ), hash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( hash( i + vec3( 0, 0, 1 ) ), hash( i + vec3( 1, 0, 1 ) ), f.x ), mix( hash( i + vec3( 0, 1, 1 ) ), hash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ),
    f.z );
}
float fbm( vec3 p ) {
  float sum = 0.0;
  float amplitude = 0.5;
  for ( int i = 0; i < 6; i++ ) {
    sum += amplitude * noise( p );
    p = p * 2.13 + vec3( 1.7, 9.2, 3.4 );
    amplitude *= 0.52;
  }
  return sum;
}
/** Cumulus banks: heaped toward the horizon, scattered and thin overhead. */
float cloudDensity( vec3 d ) {
  vec3 p = vec3( d.x, d.y * 2.4, d.z ) * 2.7;
  float shape = fbm( p + fbm( p * 1.9 ) * 0.55 );
  float band = exp( - pow( ( d.y - 0.13 ) / 0.17, 2.0 ) );
  float coverage = mix( 0.62, 0.47, band );
  return smoothstep( coverage, coverage + 0.15, shape );
}

void main() {
  vec3 d = normalize( vDirection );
  float up = max( d.y, 0.0 );

  vec3 horizon = hazeColor;
  vec3 middle = vec3( 0.16, 0.45, 0.88 );
  vec3 zenith = vec3( 0.012, 0.135, 0.56 );
  vec3 color = mix( horizon, middle, smoothstep( 0.0, 0.22, up ) );
  color = mix( color, zenith, smoothstep( 0.14, 0.85, up ) );

  float cosSun = max( dot( d, sunDirection ), 0.0 );
  color += vec3( 0.16, 0.14, 0.11 ) * pow( cosSun, 8.0 );

  if ( d.y > -0.02 ) {
    float density = cloudDensity( d );
    // Looking a little way toward the sun tells whether this part of the cloud is lit.
    float shadowing = cloudDensity( normalize( d + sunDirection * 0.06 + vec3( 0.0, 0.035, 0.0 ) ) );
    vec3 lit = vec3( 1.18, 1.17, 1.16 );
    vec3 shade = vec3( 0.50, 0.66, 0.90 );
    vec3 cloud = mix( lit, shade, clamp( shadowing * 0.85, 0.0, 1.0 ) );
    float visibility = smoothstep( -0.01, 0.07, d.y );
    cloud = mix( horizon * 1.08, cloud, smoothstep( 0.0, 0.16, d.y ) );
    color = mix( color, cloud, density * visibility );
  }

  color += vec3( 9.0, 8.0, 6.4 ) * smoothstep( 0.99955, 0.99975, cosSun );
  color += vec3( 0.7, 0.62, 0.48 ) * pow( cosSun, 400.0 );

  // Below the horizon: hazy city tones, which is what the glass reflects downward.
  if ( d.y < 0.0 ) {
    float blocks = hash( floor( vec3( d.x, d.y * 3.0, d.z ) * 14.0 ) );
    vec3 below = mix( vec3( 0.20, 0.30, 0.46 ), vec3( 0.62, 0.69, 0.78 ), blocks * 0.7 );
    color = mix( horizon, below, smoothstep( 0.0, 0.2, -d.y ) );
  }

  gl_FragColor = vec4( color, 1.0 );
}`;

function renderSky(renderer: THREE.WebGLRenderer) {
  const skyScene = new THREE.Scene();
  const geometry = new THREE.BoxGeometry(2, 2, 2);
  const material = new THREE.ShaderMaterial({
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    uniforms: { sunDirection: { value: SUN_DIRECTION }, hazeColor: { value: HAZE_COLOR } },
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
  });
  const box = new THREE.Mesh(geometry, material);
  box.frustumCulled = false;
  skyScene.add(box);

  const cube = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
  const cubeCamera = new THREE.CubeCamera(0.1, 10, cube);
  cubeCamera.update(renderer, skyScene);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflection = pmrem.fromCubemap(cube.texture);
  pmrem.dispose();
  geometry.dispose();
  material.dispose();
  return { cube, reflection };
}
