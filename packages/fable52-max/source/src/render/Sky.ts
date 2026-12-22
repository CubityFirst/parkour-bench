/**
 * Procedural sky: a gradient dome with a sun, drifting clouds and the haze band at the
 * horizon. The same shader (without the sun disc) is baked into an environment map once
 * at start-up, which is what lights the shadows blue and puts clouds in the glass.
 */
import * as THREE from 'three';
import { PALETTE } from './Palette.ts';

const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4( position, 0.0 );
  gl_Position = projectionMatrix * vec4( mv.xyz, 1.0 );
  gl_Position.z = gl_Position.w; // always at the far plane
}
`;

const fragmentShader = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uHaze;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uCloud;
uniform vec3 uCloudShade;
uniform float uTime;
uniform float uSunDisc;

float hash( vec2 p ) {
  p = fract( p * vec2( 123.34, 456.21 ) );
  p += dot( p, p + 45.32 );
  return fract( p.x * p.y );
}
float noise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  float a = hash( i );
  float b = hash( i + vec2( 1.0, 0.0 ) );
  float c = hash( i + vec2( 0.0, 1.0 ) );
  float d = hash( i + vec2( 1.0, 1.0 ) );
  return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );
}
float fbm( vec2 p ) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2( 0.8, -0.6, 0.6, 0.8 );
  for ( int i = 0; i < 5; i ++ ) {
    v += a * noise( p );
    p = r * p * 2.03 + 11.7;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 dir = normalize( vDir );
  float h = dir.y;

  // Gradient: haze at the horizon, saturated blue overhead.
  vec3 sky = mix( uHorizon, uMid, smoothstep( 0.0, 0.3, h ) );
  sky = mix( sky, uZenith, smoothstep( 0.22, 0.95, h ) );

  // Warm glow around the sun.
  float sunDot = max( dot( dir, uSunDir ), 0.0 );
  sky += uSunColor * ( pow( sunDot, 9.0 ) * 0.22 + pow( sunDot, 90.0 ) * 0.5 );

  // Clouds on a flat layer far overhead, thinning out towards the horizon.
  if ( h > 0.015 ) {
    vec2 uv = dir.xz / ( h + 0.12 );
    vec2 drift = vec2( uTime * 0.006, uTime * 0.0025 );
    float base = fbm( uv * 0.62 + drift );
    float detail = fbm( uv * 2.3 + drift * 2.0 + 7.0 );
    float density = smoothstep( 0.52, 0.8, base * 0.78 + detail * 0.3 );
    // Light from the sun side: sample again a little towards the sun.
    vec2 toSun = normalize( uSunDir.xz + 1e-4 ) * 0.09;
    float lit = fbm( ( uv + toSun ) * 0.62 + drift );
    float shade = clamp( 0.62 + ( base - lit ) * 3.2, 0.0, 1.0 );
    vec3 cloud = mix( uCloudShade, uCloud * 1.12, shade );
    cloud += uSunColor * pow( sunDot, 6.0 ) * 0.25;
    float fade = smoothstep( 0.015, 0.2, h );
    sky = mix( sky, cloud, density * fade * 0.94 );
  }

  // The sun itself.
  sky += uSunColor * smoothstep( 0.99965, 0.99985, sunDot ) * 14.0 * uSunDisc;

  // Below the horizon there is only haze.
  sky = mix( uHaze, sky, smoothstep( -0.06, 0.035, h ) );

  gl_FragColor = vec4( sky, 1.0 );
}
`;

export class Sky {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;

  constructor(sunDir: THREE.Vector3) {
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: {
        uZenith: { value: PALETTE.skyZenith },
        uMid: { value: PALETTE.skyMid },
        uHorizon: { value: PALETTE.skyHorizon },
        uHaze: { value: PALETTE.haze },
        uSunDir: { value: sunDir.clone().normalize() },
        uSunColor: { value: PALETTE.sunGlow },
        uCloud: { value: PALETTE.cloud },
        uCloudShade: { value: PALETTE.cloudShade },
        uTime: { value: 0 },
        uSunDisc: { value: 1 },
      },
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), this.material);
    this.mesh.frustumCulled = false;
    // Drawn after every other opaque object, so only the uncovered pixels are shaded.
    this.mesh.renderOrder = 1000;
    this.mesh.matrixAutoUpdate = false;
  }

  update(time: number): void {
    this.material.uniforms.uTime.value = time;
  }

  /**
   * Bakes the sky into a prefiltered environment map (for image based lighting and
   * reflections). The sun disc is left out: the sun is a real light, and a tiny, very
   * bright disc only produces sparkle artefacts in the prefilter.
   */
  createEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
    const scene = new THREE.Scene();
    const material = this.material.clone();
    material.uniforms.uSunDisc.value = 0;
    material.uniforms.uTime.value = 0;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), material);
    scene.add(dome);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(scene, 0, 0.1, 100);
    pmrem.dispose();
    material.dispose();
    dome.geometry.dispose();
    return target.texture;
  }
}
