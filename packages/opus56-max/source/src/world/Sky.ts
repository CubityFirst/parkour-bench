import {
  BackSide,
  ClampToEdgeWrapping,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NearestFilter,
  PMREMGenerator,
  RepeatWrapping,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  WebGL3DRenderTarget,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { FullscreenPass } from '../render/FullscreenPass.ts';
import { SKY_GLSL } from './atmosphere.ts';

const NOISE_SIZE = 64;
const PANORAMA_WIDTH = 4096;
const PANORAMA_HEIGHT = 768;
const TILES = 48;
/** Extra rows painted around each strip, for the filter to reach into. */
const MARGIN = 2;

/** Panorama rows spend most of their pixels near the horizon. */
const PANORAMA_GLSL = /* glsl */ `
  const float LOWEST = 0.006;
  const float HIGHEST = 1.35;
  float rowToElevation(float row) { return LOWEST + (HIGHEST - LOWEST) * pow(row, 1.5); }
  float elevationToRow(float angle) {
    return pow(clamp((angle - LOWEST) / (HIGHEST - LOWEST), 0.0, 1.0), 1.0 / 1.5);
  }
`;

/** Tiling noise: billowy shapes in R, three finer cell octaves in GBA. */
const NOISE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float slice;

  vec3 hash3(vec3 p) {
    uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673U, 3812015801U, 2798796415U);
    q = (q.x ^ q.y ^ q.z) * uvec3(1597334673U, 3812015801U, 2798796415U);
    return vec3(q) / 4294967295.0;
  }
  float cells(vec3 p, float period) {
    p *= period;
    vec3 id = floor(p);
    vec3 f = fract(p);
    float nearest = 1.0;
    for (int x = -1; x <= 1; x++)
      for (int y = -1; y <= 1; y++)
        for (int z = -1; z <= 1; z++) {
          vec3 o = vec3(float(x), float(y), float(z));
          vec3 d = o + hash3(mod(id + o, period)) - f;
          nearest = min(nearest, dot(d, d));
        }
    return 1.0 - sqrt(nearest);
  }
  float smoothNoise(vec3 p, float period) {
    p *= period;
    vec3 id = floor(p);
    vec3 f = fract(p);
    vec3 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    #define G(o) dot(hash3(mod(id + o, period)) * 2.0 - 1.0, f - o)
    float a = mix(mix(G(vec3(0,0,0)), G(vec3(1,0,0)), w.x), mix(G(vec3(0,1,0)), G(vec3(1,1,0)), w.x), w.y);
    float b = mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), w.x), mix(G(vec3(0,1,1)), G(vec3(1,1,1)), w.x), w.y);
    return mix(a, b, w.z);
  }
  void main() {
    vec3 p = vec3(vUv, slice);
    float soft = 0.0;
    float weight = 0.6;
    float period = 4.0;
    for (int i = 0; i < 4; i++) {
      soft += weight * smoothNoise(p, period);
      weight *= 0.5;
      period *= 2.0;
    }
    float c1 = cells(p, 4.0);
    float c2 = cells(p, 8.0);
    float c3 = cells(p, 16.0);
    float c4 = cells(p, 30.0);
    float billow = c1 * 0.62 + c2 * 0.26 + c3 * 0.12;
    float shape = clamp(soft * 0.8 + 0.5, 0.0, 1.0);
    gl_FragColor = vec4(mix(shape, billow, 0.55), c2, c3, c4);
  }
`;

/**
 * Marches rays through a slab of cumulus. Distances are kilometres. The result
 * is light in RGB, already weighted by coverage, and coverage in A.
 */
const CLOUD_FRAGMENT = /* glsl */ `
  precision highp sampler3D;
  varying vec2 vUv;
  uniform sampler3D noise;
  uniform float firstRow;
  ${SKY_GLSL}
  ${PANORAMA_GLSL}

  const float BASE = 1.15;
  const float TOP = 4.1;

  float density(vec3 p, bool fine) {
    float h = (p.y - BASE) / (TOP - BASE);
    if (h < 0.0 || h > 1.0) return 0.0;
    // Large patches decide where cloud can grow, and how tall.
    float field = textureLod(noise, vec3(p.xz * 0.021, 0.37), 0.0).r;
    float field2 = textureLod(noise, vec3(p.zx * 0.052 + 0.31, 0.72), 0.0).r;
    float grow = smoothstep(0.44, 0.66, field * 0.7 + field2 * 0.36);
    float height = mix(0.16, 1.0, grow * grow);
    float profile = smoothstep(0.0, 0.05, h) * (1.0 - smoothstep(height * 0.45, height, h));
    float shape = textureLod(noise, p * vec3(0.115, 0.15, 0.115), 0.0).r;
    float d = shape - (1.0 - profile * (0.18 + 0.62 * grow));
    if (d <= 0.0) return 0.0;
    if (fine) {
      vec3 detail = textureLod(noise, p * 0.42 + vec3(0.2, 0.0, 0.5), 0.0).gba;
      vec3 crisp = textureLod(noise, p * 1.35, 0.0).gba;
      float erode = dot(detail, vec3(0.5, 0.3, 0.2)) * 0.62 + dot(crisp, vec3(0.5, 0.3, 0.2)) * 0.38;
      d -= (1.0 - erode) * 0.2 * (1.0 - smoothstep(0.1, 0.45, d));
    }
    return max(d, 0.0);
  }

  void main() {
    vec2 pixel = gl_FragCoord.xy + vec2(0.0, firstRow);
    float elevation = rowToElevation(clamp(pixel.y / ${PANORAMA_HEIGHT.toFixed(1)}, 0.0, 1.0));
    float azimuth = vUv.x * 6.28318530718;
    vec3 dir = vec3(cos(azimuth) * cos(elevation), sin(elevation), sin(azimuth) * cos(elevation));

    float near = BASE / dir.y;
    float far = min(TOP / dir.y, near + 26.0);
    const int STEPS = 88;
    float stepSize = (far - near) / float(STEPS);
    float jitter = fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
    float t = near + stepSize * jitter;

    float cosSun = dot(dir, SUN_DIRECTION);
    float phase = 0.72 + 0.5 * pow(max(cosSun, 0.0), 3.0) + 1.1 * pow(max(cosSun, 0.0), 18.0);
    vec3 sunlight = vec3(1.0, 0.95, 0.87) * 1.5;
    vec3 light = vec3(0.0);
    float through = 1.0;
    float weightedDistance = 0.0;
    float weight = 0.0;

    for (int i = 0; i < STEPS; i++) {
      if (through < 0.02) break;
      vec3 p = dir * t;
      float d = density(p, true);
      if (d > 0.0) {
        // Shade towards the sun, with longer strides further out.
        float depth = 0.0;
        float reach = 0.09;
        for (int k = 0; k < 5; k++) {
          depth += density(p + SUN_DIRECTION * reach, k < 2) * reach * 1.1;
          reach *= 1.85;
        }
        float direct = exp(-depth * 15.0) + 0.32 * exp(-depth * 3.6);
        float h = clamp((p.y - BASE) / (TOP - BASE), 0.0, 1.0);
        vec3 ambient = mix(vec3(0.34, 0.45, 0.62), vec3(0.58, 0.72, 0.92), sqrt(h)) * 0.72;
        vec3 glow = sunlight * direct * phase + ambient;
        float absorbed = 1.0 - exp(-d * stepSize * 34.0);
        light += through * absorbed * glow;
        weightedDistance += through * absorbed * t;
        weight += through * absorbed;
        through *= 1.0 - absorbed;
      }
      t += stepSize;
    }

    float cover = 1.0 - through;
    if (weight > 0.0) {
      // Far banks sink into the haze along the horizon.
      float away = weightedDistance / weight;
      float clear = exp(-away / 40.0);
      vec3 flat_ = clearSky(normalize(vec3(dir.x, 0.05, dir.z)));
      light = mix(flat_ * cover, light, clear);
      float fade = 1.0 - smoothstep(28.0, 75.0, away);
      light *= fade;
      cover *= fade;
    }
    gl_FragColor = vec4(light, cover);
  }
`;

/**
 * Every ray starts at a different depth, which trades banding for a fine
 * pattern. Neighbouring pixels cover all the depths, so averaging a few of
 * them leaves a smooth cloud.
 */
const SMOOTH_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D strip;
  uniform vec2 span;
  void main() {
    vec2 texel = 1.0 / vec2(textureSize(strip, 0));
    vec2 at = vec2(vUv.x, mix(span.x, span.y, vUv.y));
    vec4 sum = vec4(0.0);
    for (int y = -2; y <= 2; y++) {
      for (int x = -2; x <= 2; x++) {
        float weight = (3.0 - abs(float(x))) * (3.0 - abs(float(y)));
        sum += weight * textureLod(strip, at + vec2(float(x), float(y)) * texel, 0.0);
      }
    }
    gl_FragColor = sum / 81.0;
  }
`;

const DOME_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    vec4 at = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0);
    gl_Position = at.xyww;
  }
`;

const DOME_FRAGMENT = /* glsl */ `
  varying vec3 vDirection;
  uniform sampler2D clouds;
  uniform float cloudAmount;
  uniform float drift;
  ${SKY_GLSL}
  ${PANORAMA_GLSL}

  void main() {
    vec3 dir = normalize(vDirection);
    vec3 color = clearSky(dir);
    float towardsSun = max(dot(dir, SUN_DIRECTION), 0.0);
    vec3 sun = vec3(1.0, 0.93, 0.8) * (smoothstep(0.99955, 0.9998, towardsSun) * 26.0 + pow(towardsSun, 900.0) * 3.0);
    if (dir.y > 0.0) {
      vec2 at = vec2(atan(dir.z, dir.x) / 6.28318530718 + drift, elevationToRow(asin(dir.y)));
      vec4 cloud = textureLod(clouds, at, 0.0) * cloudAmount * smoothstep(0.0, 0.03, dir.y);
      color = (color + sun) * (1.0 - cloud.a) + cloud.rgb;
    } else {
      color = mix(color, hazeColor(dir, -120.0), 1.0 - smoothstep(-0.16, 0.0, dir.y));
    }
    gl_FragColor = vec4(color, 1.0);
  }
`;

/** Sky dome with procedural clouds, and the light it reflects into glass. */
export class Sky {
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>;
  private readonly panorama: WebGLRenderTarget;

  constructor() {
    this.panorama = new WebGLRenderTarget(PANORAMA_WIDTH, PANORAMA_HEIGHT, {
      type: HalfFloatType,
      format: RGBAFormat,
      depthBuffer: false,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      wrapS: RepeatWrapping,
      wrapT: ClampToEdgeWrapping,
    });
    this.mesh = new Mesh(
      new SphereGeometry(1, 48, 24),
      new ShaderMaterial({
        vertexShader: DOME_VERTEX,
        fragmentShader: DOME_FRAGMENT,
        uniforms: {
          clouds: { value: this.panorama.texture },
          cloudAmount: { value: 0 },
          drift: { value: 0 },
        },
        side: BackSide,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.mesh.name = 'sky';
    this.mesh.frustumCulled = false;
    // Last of the opaque objects, so only visible sky pixels are shaded.
    this.mesh.renderOrder = 100;
  }

  /**
   * Paints the clouds, a strip at a time so that a slow graphics chip never
   * stalls. Yields its progress from 0 to 1 after each strip.
   */
  *paintClouds(renderer: WebGLRenderer): Generator<number> {
    const volume = new WebGL3DRenderTarget(NOISE_SIZE, NOISE_SIZE, NOISE_SIZE, {
      depthBuffer: false,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      wrapS: RepeatWrapping,
      wrapT: RepeatWrapping,
    });
    volume.texture.wrapR = RepeatWrapping;
    const noisePass = new FullscreenPass(NOISE_FRAGMENT, { slice: { value: 0 } });
    for (let i = 0; i < NOISE_SIZE; i++) {
      noisePass.uniforms.slice.value = (i + 0.5) / NOISE_SIZE;
      noisePass.render(renderer, volume, i);
    }
    noisePass.dispose();
    renderer.setRenderTarget(null);
    yield 0.1;

    const rows = PANORAMA_HEIGHT / TILES;
    const stripRows = rows + MARGIN * 2;
    const strip = new WebGLRenderTarget(PANORAMA_WIDTH, stripRows, {
      type: HalfFloatType,
      depthBuffer: false,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      wrapS: RepeatWrapping,
    });
    const cloudPass = new FullscreenPass(CLOUD_FRAGMENT, {
      noise: { value: volume.texture },
      firstRow: { value: 0 },
    });
    const smoothPass = new FullscreenPass(SMOOTH_FRAGMENT, {
      strip: { value: strip.texture },
      span: { value: [MARGIN / stripRows, 1 - MARGIN / stripRows] },
    });
    for (let i = 0; i < TILES; i++) {
      cloudPass.uniforms.firstRow.value = i * rows - MARGIN;
      cloudPass.render(renderer, strip);
      this.panorama.viewport.set(0, i * rows, PANORAMA_WIDTH, rows);
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      smoothPass.render(renderer, this.panorama);
      renderer.autoClear = autoClear;
      renderer.setRenderTarget(null);
      yield 0.1 + 0.9 * ((i + 1) / TILES);
    }
    this.panorama.viewport.set(0, 0, PANORAMA_WIDTH, PANORAMA_HEIGHT);
    cloudPass.dispose();
    smoothPass.dispose();
    strip.dispose();
    volume.dispose();
    this.uniform('cloudAmount').value = 1;
  }

  private uniform(name: string): { value: number } {
    return this.mesh.material.uniforms[name] as { value: number };
  }

  /** Prefiltered reflections of this sky for glass and metal. */
  createEnvironment(renderer: WebGLRenderer): Texture {
    const scene = new Scene();
    const dome = new Mesh(this.mesh.geometry, this.mesh.material);
    dome.frustumCulled = false;
    scene.add(dome);
    const generator = new PMREMGenerator(renderer);
    const { texture } = generator.fromScene(scene, 0, 0.1, 10);
    generator.dispose();
    return texture;
  }

  /** Clouds creep along, slowly enough that you only notice after a while. */
  update(time: number): void {
    this.uniform('drift').value = time * 0.00006;
  }

  dispose(): void {
    this.panorama.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
