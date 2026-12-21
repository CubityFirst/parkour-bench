import {
  BackSide, ClampToEdgeWrapping, Color, LinearFilter, LinearSRGBColorSpace, Mesh, NoToneMapping, OrthographicCamera,
  PlaneGeometry, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import { PALETTE, SUN_DIRECTION } from './Palette';

/** Elevation, in radians, covered by the baked cloud panorama. */
const CLOUD_TOP = 0.8;
/** Radians per second. One lap of the sky takes about two hours. */
const CLOUD_DRIFT = 0.0009;

/** Palette colours as raw display values: the sky and fog skip tone mapping. */
export const displayColour = (hex: number): Color => new Color().setHex(hex, LinearSRGBColorSpace);

const FULLSCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

/**
 * Paints three banks of cumulus, back to front, into a panorama.
 * Red is brightness multiplied by alpha, alpha is cover. This is far too slow
 * to run every frame, so it runs once and the sky only samples the result.
 */
const CLOUD_FRAGMENT = /* glsl */ `
  varying vec2 vUv;

  vec2 hash(ivec2 cell, int period, int seed) {
    uvec2 q = uvec2(ivec2((cell.x % period + period) % period, cell.y + 64) + seed * ivec2(37, 91));
    uint n = q.x * 1597334677u ^ q.y * 3812015801u;
    n = (n ^ (n >> 15)) * 2246822519u;
    n ^= n >> 13;
    return vec2(float(n & 65535u), float(n >> 16)) / 65535.0;
  }

  // Both noises repeat every 'period' cells in x, so the panorama has no seam.
  float valueNoise(vec2 p, int period, int seed) {
    ivec2 cell = ivec2(floor(p));
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(cell, period, seed).x, hash(cell + ivec2(1, 0), period, seed).x, f.x),
      mix(hash(cell + ivec2(0, 1), period, seed).x, hash(cell + ivec2(1, 1), period, seed).x, f.x), f.y);
  }

  /** Round bumps: one minus the distance to the nearest scattered point. */
  float bumps(vec2 p, int period, int seed) {
    ivec2 cell = ivec2(floor(p));
    vec2 f = fract(p);
    float nearest = 2.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 d = vec2(x, y) + hash(cell + ivec2(x, y), period, seed) - f;
      nearest = min(nearest, dot(d, d));
    }
    return 1.0 - sqrt(nearest);
  }

  float billow(vec2 p, int period, int seed) {
    float total = 0.0;
    float gain = 0.5;
    for (int octave = 0; octave < 5; octave++) {
      total += bumps(p, period, seed + octave) * gain;
      p *= 2.0;
      period *= 2;
      gain *= 0.5;
    }
    return total;
  }

  /** Positive inside the cloud, in units of elevation. */
  float cloud(vec2 p, float base, float rise, int seed) {
    // p.x runs over 0..8 round the horizon, p.y is elevation on the same scale.
    float swell = valueNoise(vec2(p.x, 0.5), 8, seed) * 0.6 + valueNoise(vec2(p.x * 3.0, 0.5), 24, seed + 3) * 0.4;
    float top = base + rise * smoothstep(0.28, 0.85, swell);
    return top - p.y + (billow(p * 4.0, 32, seed + 7) - 0.48) * (0.1 + 0.55 * rise);
  }

  void main() {
    vec2 p = vec2(vUv.x * 8.0, vUv.y * ${CLOUD_TOP.toFixed(2)} * 8.0 / 6.28318);
    vec2 result = vec2(0.0);
    for (int bank = 0; bank < 3; bank++) {
      float order = float(bank);
      float base = 0.17 - order * 0.055;
      float rise = 0.44 - order * 0.12;
      int seed = 11 + bank * 29;
      vec2 q = p + vec2(order * 2.37, 0.0);
      float here = cloud(q, base, rise, seed);
      // Sampling a little towards the light shows which side of a puff we see.
      float lit = clamp(0.5 + (here - cloud(q + vec2(-0.018, 0.03), base, rise, seed)) * 5.0, 0.0, 1.0);
      float cover = smoothstep(0.0, 0.035, here);
      float body = smoothstep(0.0, 0.5, here);
      float light = mix(0.55 + 0.45 * lit, 0.6 + 0.25 * lit, body);
      cover *= 0.94 - 0.12 * (2.0 - order);
      result = mix(result, vec2(light, 1.0), cover);
    }
    gl_FragColor = vec4(result.x, 0.0, 0.0, result.y);
  }`;

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // Pinned to the far plane, so the city hides it before it is ever shaded.
    gl_Position = clip.xyww;
  }`;

const SKY_FRAGMENT = /* glsl */ `
  uniform sampler2D clouds;
  uniform vec3 skyTop;
  uniform vec3 skyMid;
  uniform vec3 haze;
  uniform vec3 sunDirection;
  uniform float drift;
  varying vec3 vDirection;

  float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

  void main() {
    vec3 dir = normalize(vDirection);
    float up = max(dir.y, 0.0);
    vec3 colour = mix(haze, skyMid, smoothstep(-0.03, 0.26, up));
    colour = mix(colour, skyTop, smoothstep(0.12, 0.9, up));

    float azimuth = atan(dir.z, dir.x) / 6.2831853;
    float facing = max(dot(dir, sunDirection), 0.0);
    vec4 cloud = texture2D(clouds, vec2(azimuth + drift, clamp(asin(up) / ${CLOUD_TOP.toFixed(2)}, 0.0, 1.0)));
    float light = cloud.r / max(cloud.a, 0.001);
    vec3 cloudColour = mix(vec3(0.60, 0.77, 0.91), vec3(1.0, 1.0, 0.995), smoothstep(0.42, 0.92, light));
    // Low clouds sink into the haze, so the skyline has a soft backdrop.
    cloudColour = mix(haze, cloudColour, smoothstep(-0.02, 0.2, up) * 0.8 + 0.2);
    colour = mix(colour, cloudColour, cloud.a * smoothstep(0.0, 0.05, up));

    vec3 sunlight = vec3(1.0, 0.985, 0.93);
    float glow = pow(facing, 5.0) * 0.22 + pow(facing, 40.0) * 0.36 + pow(facing, 900.0) * 0.6;
    colour = mix(colour, sunlight, min(glow, 1.0));
    colour = mix(colour, sunlight, smoothstep(0.9992, 0.9998, facing));

    #ifdef FOR_REFLECTIONS
      // What glass sees below the horizon: other towers, then shaded streets.
      float column = floor(azimuth * 90.0);
      float skyline = 0.03 + 0.17 * hash(vec2(column * 13.0, 5.0)) * hash(vec2(column * 3.0, 41.0));
      vec3 city = mix(vec3(0.33, 0.47, 0.62), vec3(0.62, 0.75, 0.85), hash(vec2(column, 71.0)));
      city = mix(city, vec3(0.42, 0.52, 0.63), smoothstep(-0.05, -0.6, dir.y));
      colour = mix(colour, city, smoothstep(skyline + 0.012, skyline, dir.y));
      colour = pow(colour, vec3(2.2));
    #else
      // Half a level of noise hides banding in the smooth blue.
      colour += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    #endif
    gl_FragColor = vec4(colour, 1.0);
  }`;

/** Sky dome with baked clouds. It is drawn in display colours, not tone mapped. */
export class Sky {
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>;
  private clouds: WebGLRenderTarget;
  private readonly drift = { value: 0.13 };

  constructor(renderer: WebGLRenderer) {
    this.clouds = bakeClouds(renderer);
    this.mesh = new Mesh(new SphereGeometry(10, 48, 24), this.createMaterial(false));
    this.mesh.name = 'sky';
    this.mesh.frustumCulled = false;
    // After every opaque thing: only the sky that is really visible gets shaded.
    this.mesh.renderOrder = 100;
  }

  /** Paints the clouds again, after the graphics context has lost them. */
  rebake(renderer: WebGLRenderer): void {
    this.clouds.dispose();
    this.clouds = bakeClouds(renderer);
    this.mesh.material.uniforms.clouds.value = this.clouds.texture;
  }

  /** A scene holding this sky in linear light, for making a reflection map. */
  createReflectionScene(): { scene: Scene; dispose: () => void } {
    const scene = new Scene();
    const material = this.createMaterial(true);
    scene.add(new Mesh(this.mesh.geometry, material));
    return { scene, dispose: () => material.dispose() };
  }

  update(centre: Vector3, dt: number): void {
    this.mesh.position.copy(centre);
    this.drift.value += (dt * CLOUD_DRIFT) / (Math.PI * 2);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.clouds.dispose();
  }

  private createMaterial(forReflections: boolean): ShaderMaterial {
    return new ShaderMaterial({
      name: 'sky',
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      defines: forReflections ? { FOR_REFLECTIONS: 1 } : {},
      uniforms: {
        clouds: { value: this.clouds.texture },
        skyTop: { value: displayColour(PALETTE.skyTop) },
        skyMid: { value: displayColour(PALETTE.skyMid) },
        haze: { value: displayColour(PALETTE.haze) },
        sunDirection: { value: new Vector3(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z).normalize() },
        drift: this.drift,
      },
      side: BackSide,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
  }
}

function bakeClouds(renderer: WebGLRenderer): WebGLRenderTarget {
  // No mipmaps: the panorama is about one texel per pixel, and mipmaps would
  // show a line where the angle wraps round.
  const target = new WebGLRenderTarget(4096, 640, {
    minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false,
  });
  const material = new ShaderMaterial({ vertexShader: FULLSCREEN_VERTEX, fragmentShader: CLOUD_FRAGMENT, depthTest: false, depthWrite: false });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new Scene();
  scene.add(quad);

  const previousTarget = renderer.getRenderTarget();
  const previousToneMapping = renderer.toneMapping;
  renderer.toneMapping = NoToneMapping;
  renderer.setRenderTarget(target);
  renderer.render(scene, new OrthographicCamera());
  renderer.setRenderTarget(previousTarget);
  renderer.toneMapping = previousToneMapping;

  quad.geometry.dispose();
  material.dispose();
  return target;
}
