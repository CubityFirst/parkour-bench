import {
  BackSide, CubeCamera, HalfFloatType, LinearFilter, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry,
  Vector3, WebGLCoordinateSystem, WebGLCubeRenderTarget,
} from 'three';
import type { PerspectiveCamera, Texture, WebGLRenderer } from 'three';
import { SKY_GLSL, SUN_DIRECTION } from './Atmosphere.ts';
import { cloudNoise } from './Textures.ts';

const VERTEX = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
}
`;

/**
 * Clouds are ray-marched through a slab of 3D noise with a few light samples
 * towards the sun. Far too slow to run every frame, which is why the result is
 * baked into a cube map while the game loads.
 */
const FRAGMENT = /* glsl */`
precision highp float;
precision highp sampler3D;
uniform sampler3D uNoise;
uniform vec3 uSunDir;
varying vec3 vDir;
${SKY_GLSL}

const float BASE = 700.0;
const float TOP = 1900.0;

float density(vec3 p, bool detailed) {
  float h = (p.y - BASE) / (TOP - BASE);
  if (h < 0.0 || h > 1.0) return 0.0;
  // Flat bases, rounded tops.
  float profile = smoothstep(0.0, 0.07, h) * smoothstep(1.0, 0.25, h);
  float field = textureLod(uNoise, vec3(p.xz * 0.000043, 0.37).xzy, 0.0).r;
  field = field * 0.65 + 0.35 * textureLod(uNoise, vec3(p.xz * 0.00011, 0.71).xzy, 0.0).r;
  float cover = smoothstep(0.555, 0.76, field);
  if (cover <= 0.0) return 0.0;
  float shape = textureLod(uNoise, p * vec3(0.00042, 0.00052, 0.00042), 0.0).r;
  float d = shape * 0.95 + cover * 0.80 - 1.02 - h * 0.45 * (1.0 - cover);
  if (d <= -0.05) return 0.0;
  if (detailed) {
    float fine = textureLod(uNoise, p * 0.0021, 0.0).r * 0.62 + textureLod(uNoise, p * 0.0058, 0.0).r * 0.38;
    d -= (1.0 - fine) * 0.26;
    d = d * 3.2;
  }
  return max(d, 0.0) * profile;
}

float lightThrough(vec3 p) {
  float sum = 0.0;
  float stride = 55.0;
  for (int i = 0; i < 6; i++) {
    p += uSunDir * stride;
    sum += density(p, i < 2) * stride;
    stride *= 1.55;
  }
  return sum;
}

void main() {
  vec3 dir = normalize(vDir);
  vec3 sky = clearSky(vec3(dir.x, max(dir.y, 0.0), dir.z), uSunDir);
  float s = max(dot(dir, uSunDir), 0.0);
  sky += vec3(1.0, 0.93, 0.80) * smoothstep(0.99935, 0.99975, s) * 26.0;

  if (dir.y > 0.012) {
    float t0 = BASE / dir.y;
    float t1 = min(TOP / dir.y, t0 + 5200.0);
    const int STEPS = 72;
    float dt = (t1 - t0) / float(STEPS);
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    float t = t0 + dt * jitter;
    float through = 1.0;
    vec3 glow = vec3(0.0);
    float reach = 0.0;
    float weight = 0.0;
    float forward = 0.55 + 0.9 * pow(s, 7.0);
    for (int i = 0; i < STEPS; i++) {
      vec3 p = dir * t;
      float d = density(p, true);
      if (d > 0.0) {
        float depth = lightThrough(p);
        float direct = exp(-depth * 0.013) * 0.68 + exp(-depth * 0.0026) * 0.32;
        float h = clamp((p.y - BASE) / (TOP - BASE), 0.0, 1.0);
        vec3 lit = vec3(1.0, 0.96, 0.90) * direct * (1.25 + forward * 0.6)
                 + mix(vec3(0.38, 0.52, 0.72), vec3(0.62, 0.78, 0.98), h) * 0.66;
        float a = 1.0 - exp(-d * dt * 0.034);
        glow += lit * a * through;
        reach += t * a * through;
        weight += a * through;
        through *= 1.0 - a;
        if (through < 0.01) break;
      }
      t += dt;
    }
    if (weight > 0.0) {
      // Distant clouds sink into the haze.
      float far = reach / weight;
      float fade = exp(-max(far - 1500.0, 0.0) * 0.000085);
      vec3 behind = clearSky(dir, uSunDir);
      glow = mix(behind * weight, glow, fade);
      sky = sky * through + glow;
    }
  } else {
    // Below the horizon only reflections look here: hazy city, darkening down.
    vec3 haze = hazeTint(dir, uSunDir);
    vec3 depths = vec3(0.075, 0.125, 0.19);
    sky = mix(haze, depths, smoothstep(0.0, 0.42, -dir.y));
  }
  gl_FragColor = vec4(sky, 1.0);
}
`;

export interface SkyMaps {
  background: Texture;
  target: WebGLCubeRenderTarget;
}

/**
 * Renders the sky into a cube map, a tile at a time with pauses in between so
 * the page stays responsive on slow GPUs.
 */
export async function bakeSky(renderer: WebGLRenderer, size: number, onProgress: (done: number) => void): Promise<SkyMaps> {
  const target = new WebGLCubeRenderTarget(size, { type: HalfFloatType, magFilter: LinearFilter, minFilter: LinearFilter });
  const noise = cloudNoise();
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uNoise: { value: noise }, uSunDir: { value: SUN_DIRECTION } },
    side: BackSide,
    depthTest: false,
    depthWrite: false,
  });
  const scene = new Scene();
  const dome = new Mesh(new SphereGeometry(10, 32, 16), material);
  dome.frustumCulled = false;
  scene.add(dome);
  const rig = new CubeCamera(0.1, 100, target);
  rig.coordinateSystem = WebGLCoordinateSystem;
  rig.updateCoordinateSystem();
  rig.updateMatrixWorld(true);

  const previous = renderer.getRenderTarget();
  const autoClear = renderer.autoClear;
  renderer.autoClear = false;
  const tiles = 2;
  const step = size / tiles;
  target.scissorTest = true;
  for (let face = 0; face < 6; face++) {
    for (let i = 0; i < tiles * tiles; i++) {
      target.scissor.set((i % tiles) * step, Math.floor(i / tiles) * step, step, step);
      renderer.setRenderTarget(target, face);
      renderer.render(scene, rig.children[face] as PerspectiveCamera);
    }
    renderer.setRenderTarget(previous);
    onProgress((face + 1) / 6);
    await nextFrame();
  }
  target.scissorTest = false;
  renderer.autoClear = autoClear;
  dome.geometry.dispose();
  material.dispose();
  noise.dispose();
  return { background: target.texture, target };
}

/** Lets the browser paint. Falls back to a timer when the tab is hidden. */
export function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (): void => {
      if (settled) return;
      settled = true;
      resolve();
    };
    requestAnimationFrame(finish);
    setTimeout(finish, 120);
  });
}

/** Photographs the finished scene from one spot, for ambient light and reflections. */
export function bakeSurroundings(renderer: WebGLRenderer, scene: Scene, at: Vector3, size = 256): Texture {
  const target = new WebGLCubeRenderTarget(size, { type: HalfFloatType });
  const rig = new CubeCamera(1, 5000, target);
  rig.position.copy(at);
  scene.add(rig);
  rig.update(renderer, scene);
  scene.remove(rig);
  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromCubemap(target.texture).texture;
  generator.dispose();
  target.dispose();
  return environment;
}

/** Ambient light from the bare sky, used while the surroundings are photographed. */
export function skyEnvironment(renderer: WebGLRenderer, sky: Texture): Texture {
  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromCubemap(sky as Parameters<PMREMGenerator['fromCubemap']>[0]).texture;
  generator.dispose();
  return environment;
}
