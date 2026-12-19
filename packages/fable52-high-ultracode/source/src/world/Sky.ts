/**
 * Sky dome, sun, clouds, haze and the reflection environment.
 *
 * The dome is a shader on a small box that is always centred on the camera and
 * drawn at the far plane, so it works with any camera near / far setting. The
 * horizon colour of the dome is exactly the scene fog colour, which is what
 * lets the distant skyline dissolve into the sky without a visible seam.
 */
import * as THREE from 'three';
import { PALETTE, SUN_DIRECTION } from '../core/constants';

/**
 * Exp2 fog density. With 0.0017: 100 m is ~3 % fogged (clear), 400 m ~37 %
 * (visibly hazy), 900 m ~90 % and 1200 m ~98 % (gone).
 */
export const FOG_DENSITY = 0.0017;

/** Distance after which the fog has swallowed everything (the city stops here). */
export const FOG_LIMIT = 1250;

const SKY_VERTEX = /* glsl */ `
varying vec3 vDirection;

void main() {
  vDirection = position;
  #ifdef RF_ENVIRONMENT
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  #else
    // Rotation only: the dome never moves relative to the camera. z = w pins it to the far plane.
    vec4 clip = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 );
    gl_Position = clip.xyww;
  #endif
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uUpper;
uniform vec3 uHorizon;
uniform vec3 uHaze;
uniform vec3 uBelow;
uniform vec3 uSunDirection;
uniform float uSunStrength;
uniform float uCloudAmount;
uniform vec2 uCloudOffset;
uniform sampler2D uNoise;

varying vec3 vDirection;

#include <common>
#include <dithering_pars_fragment>

// Three taps of a pre-baked fractal noise texture: big cloud masses, billows, and fine edge detail.
float cloudNoise( vec2 uv ) {
  return texture2D( uNoise, uv ).r * 0.6
    + texture2D( uNoise, uv * 2.7 + vec2( 0.37, 0.11 ) ).r * 0.28
    + texture2D( uNoise, uv * 7.3 + vec2( 0.71, 0.53 ) ).r * 0.12;
}

void main() {
  vec3 dir = normalize( vDirection );
  float height = dir.y;
  float up = max( height, 0.0 );

  // Deep saturated blue overhead, lighter blue lower down, a pale band at the horizon.
  vec3 sky = mix( uUpper, uZenith, smoothstep( 0.0, 0.7, up ) );
  sky = mix( sky, uHorizon, exp( - up * 6.5 ) );

  // Sun: a broad warm-white bloom of scattered light and a small hot disc.
  float sunDot = max( dot( dir, uSunDirection ), 0.0 );
  float glow = pow( sunDot, 8.0 ) * 0.16 + pow( sunDot, 90.0 ) * 0.4 + pow( sunDot, 900.0 ) * 1.2;
  sky += vec3( 1.0, 0.97, 0.9 ) * glow;
  sky += vec3( 1.0, 0.96, 0.88 ) * smoothstep( 0.99972, 0.99988, sunDot ) * uSunStrength;

  // Clouds live on a virtual flat layer; dividing by the height gives them perspective
  // (large overhead, compressed into bands near the horizon).
  if ( height > 0.0 && uCloudAmount > 0.0 ) {
    vec2 cloudUv = dir.xz / ( height + 0.14 ) * 0.2 + uCloudOffset;
    float shape = cloudNoise( cloudUv );
    // More cover low in the sky, clear blue overhead.
    float cover = mix( 0.585, 0.5, exp( - up * 3.5 ) ) + ( 1.0 - uCloudAmount ) * 0.2;
    float density = smoothstep( cover, cover + 0.075, shape );
    // Cheap self-shadowing: compare against the noise a step towards the sun.
    vec2 towardsSun = normalize( uSunDirection.xz + vec2( 1e-4 ) ) * 0.035;
    float lit = clamp( 0.7 + ( shape - cloudNoise( cloudUv + towardsSun ) ) * 4.5, 0.0, 1.0 );
    vec3 cloud = mix( vec3( 0.7, 0.82, 0.97 ), vec3( 1.05, 1.05, 1.04 ), lit );
    // Thin edges pick up the sky colour, and everything melts into the horizon haze.
    cloud = mix( sky, cloud, 0.45 + 0.55 * density );
    sky = mix( sky, cloud, density * smoothstep( 0.02, 0.11, height ) );
  }

  // The last degrees above the horizon are pure haze (= the scene fog colour).
  sky = mix( sky, uHaze, exp( - up * 26.0 ) );
  // Below the horizon: haze fading to the hazy blue of the city far below.
  if ( height < 0.0 ) sky = mix( uHaze, uBelow, smoothstep( 0.0, -0.55, height ) );

  gl_FragColor = vec4( sky, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <dithering_fragment>
}
`;

/**
 * Tileable fractal noise in [0, 1] baked into a single-channel texture
 * (6 octaves of smooth value noise). Sampled by the cloud shader.
 */
function createCloudNoiseTexture(size: number, seed: number): THREE.DataTexture {
  let state = seed >>> 0;
  const random = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const values = new Float32Array(size * size);
  let amplitude = 0.5;
  let total = 0;
  for (let cells = 4; cells <= 128; cells *= 2) {
    const lattice = new Float32Array(cells * cells);
    for (let i = 0; i < lattice.length; i++) lattice[i] = random();
    const scale = cells / size;
    for (let y = 0; y < size; y++) {
      const fy = y * scale;
      const y0 = Math.floor(fy);
      const ty = fy - y0;
      const sy = ty * ty * (3 - 2 * ty);
      const row0 = (y0 % cells) * cells;
      const row1 = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < size; x++) {
        const fx = x * scale;
        const x0 = Math.floor(fx);
        const tx = fx - x0;
        const sx = tx * tx * (3 - 2 * tx);
        const c0 = x0 % cells;
        const c1 = (x0 + 1) % cells;
        const top = lattice[row0 + c0]! * (1 - sx) + lattice[row0 + c1]! * sx;
        const bottom = lattice[row1 + c0]! * (1 - sx) + lattice[row1 + c1]! * sx;
        values[y * size + x]! += (top * (1 - sy) + bottom * sy) * amplitude;
      }
    }
    total += amplitude;
    amplitude *= 0.5;
  }

  const data = new Uint8Array(size * size);
  for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(255, Math.round((values[i]! / total) * 255)));
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.UnsignedByteType);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export class Sky {
  /** The dome. Add it to the scene; it follows any camera by itself. */
  readonly mesh: THREE.Mesh;
  /** Distance fog whose colour equals the dome's horizon. Assign to `scene.fog`. */
  readonly fog: THREE.FogExp2;
  /** Normalized direction TOWARDS the sun. */
  readonly sunDirection: THREE.Vector3;
  /** Pre-filtered environment map of this sky, for glass / metal reflections. */
  readonly environment: THREE.Texture;

  private readonly material: THREE.ShaderMaterial;
  private readonly noiseTexture: THREE.DataTexture;
  private readonly environmentTarget: THREE.WebGLRenderTarget;
  private readonly cloudOffset = new THREE.Vector2(0.13, 0.42);

  constructor(renderer: THREE.WebGLRenderer) {
    this.sunDirection = new THREE.Vector3(SUN_DIRECTION[0], SUN_DIRECTION[1], SUN_DIRECTION[2]).normalize();
    this.noiseTexture = createCloudNoiseTexture(512, 4217);
    this.fog = new THREE.FogExp2(PALETTE.haze, FOG_DENSITY);

    this.material = this.createMaterial(false);
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), this.material);
    this.mesh.name = 'sky';
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    // Drawn after the opaque world so hidden sky pixels are rejected by the depth test.
    this.mesh.renderOrder = 10;

    this.environmentTarget = this.renderEnvironment(renderer);
    this.environment = this.environmentTarget.texture;
  }

  /** Slow cloud drift. */
  update(dt: number): void {
    this.cloudOffset.x += dt * 0.0016;
    this.cloudOffset.y += dt * 0.0006;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.noiseTexture.dispose();
    this.environmentTarget.dispose();
  }

  private createMaterial(forEnvironment: boolean): THREE.ShaderMaterial {
    const material = new THREE.ShaderMaterial({
      name: forEnvironment ? 'sky-environment' : 'sky',
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uZenith: { value: new THREE.Color(PALETTE.skyZenith).multiplyScalar(0.86) },
        uUpper: { value: new THREE.Color(0x58a6f2) },
        uHorizon: { value: new THREE.Color(PALETTE.skyHorizon) },
        uHaze: { value: new THREE.Color(PALETTE.haze) },
        // What a reflection sees when it looks down: sunlit pale rooftops in blue haze.
        uBelow: { value: new THREE.Color(forEnvironment ? 0xa9c3dc : 0x9fc0e2) },
        uSunDirection: { value: this.sunDirection },
        // A tiny, extremely bright sun would turn into sparkle noise in the pre-filtered
        // environment, so reflections get a much weaker disc.
        uSunStrength: { value: forEnvironment ? 4 : 14 },
        uCloudAmount: { value: forEnvironment ? 0.75 : 1 },
        uCloudOffset: { value: this.cloudOffset },
        uNoise: { value: this.noiseTexture },
      },
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: !forEnvironment,
      fog: false,
      dithering: true,
    });
    if (forEnvironment) material.defines = { RF_ENVIRONMENT: '' };
    else material.depthFunc = THREE.LessEqualDepth;
    return material;
  }

  /** Renders the sky into a cube map and pre-filters it for roughness-aware reflections. */
  private renderEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
    const environmentScene = new THREE.Scene();
    const material = this.createMaterial(true);
    const dome = new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), material);
    environmentScene.add(dome);
    const generator = new THREE.PMREMGenerator(renderer);
    const target = generator.fromScene(environmentScene, 0.02, 0.1, 100);
    generator.dispose();
    dome.geometry.dispose();
    material.dispose();
    return target;
  }
}
