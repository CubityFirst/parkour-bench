import * as THREE from 'three';
import { FOG_COLOR, HAZE_GLSL, SUN_DIRECTION } from './Atmosphere.ts';

export { createFog, FOG_COLOR, SUN_DIRECTION } from './Atmosphere.ts';

const DOME_RADIUS = 1000;
/** Radians per second; the cloud bank drifts slowly around the horizon. */
const CLOUD_DRIFT = 0.00035;

/**
 * The cloud map covers all headings (u) and elevations from the horizon to
 * CLOUD_MAP_TOP (v, stretched so the detail sits near the horizon).
 */
const CLOUD_MAP_TOP = 0.75;
const CLOUD_MAP_WIDTH = 4096;
const CLOUD_MAP_HEIGHT = 640;
/** The bake is split into slices so slow GPUs never stall on one huge draw. */
const BAKE_SLICES = 16;

const FULLSCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Ray-marches a ring of cumulus around the city, once, into a texture.
 * Distances are kilometres. rgb: light scattered to the eye, a: opacity.
 */
const CLOUD_BAKE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 sunDirection;
  uniform sampler2D noiseMap;

  const float BASE = 0.55;
  const float CEILING = 3.6;
  const float NEAREST = 5.0;
  const float FARTHEST = 21.0;

  // Value noise in 3D from one 2D texture: green holds the slice above red.
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = i.xy + vec2(37.0, 239.0) * i.z + f.xy;
    vec2 pair = textureLod(noiseMap, (uv + 0.5) / 256.0, 0.0).rg;
    return mix(pair.x, pair.y, f.z);
  }

  // Round lumps with sharp creases between them, like the head of a cumulus.
  float billow(vec3 p, int octaves) {
    float sum = 0.0;
    float weight = 0.5;
    float total = 0.0;
    for (int i = 0; i < octaves; i++) {
      sum += weight * abs(noise(p) * 2.0 - 1.0);
      total += weight;
      p = p.yzx * 2.07 + vec3(3.7, 1.9, 7.3);
      weight *= 0.55;
    }
    return sum / total;
  }

  // How far a point is inside the smooth body of a heap, negative outside.
  float body(vec3 p) {
    vec2 bend = vec2(noise(vec3(p.xz * 0.6, 21.5)), noise(vec3(p.xz * 0.6, 33.5))) - 0.5;
    vec2 q = p.xz + bend * 1.6;
    float heap = noise(vec3(q * 0.27, 4.5)) * 0.58 + noise(vec3(q * 0.7, 9.5)) * 0.42;
    float height = (p.y - BASE) / (CEILING - BASE);
    float range = length(p.xz);
    float ring = smoothstep(NEAREST, NEAREST + 3.0, range);
    // Heaps narrow towards the top; the square root rounds the shoulders off.
    float inside = heap - 0.485 - 0.41 * pow(max(height, 0.0), 1.1) - (1.0 - ring) * 0.5;
    return min(inside, (p.y - BASE) * 1.2);
  }

  float density(vec3 p, float inside, int octaves) {
    float height = clamp((p.y - BASE) / 1.0, 0.0, 1.0);
    float lumps = billow(p * 1.5, octaves);
    float crisp = mix(5.0, 16.0, height);
    return clamp((inside + (lumps - 0.12) * 0.24) * crisp, 0.0, 1.0);
  }

  float sunTransmittance(vec3 p) {
    float depth = 0.0;
    float stepLength = 0.06;
    for (int i = 0; i < 5; i++) {
      p += sunDirection * stepLength;
      float inside = body(p);
      if (inside > -0.2) depth += density(p, inside, 2) * stepLength;
      stepLength *= 1.7;
    }
    // Two lobes stand in for multiple scattering inside the cloud.
    return exp(-depth * 11.0) * 0.82 + exp(-depth * 1.4) * 0.18;
  }

  void main() {
    float azimuth = vUv.x * 6.2831853;
    float elevation = vUv.y * vUv.y * ${CLOUD_MAP_TOP.toFixed(2)} + 0.0015;
    vec3 ray = vec3(cos(azimuth) * cos(elevation), sin(elevation), sin(azimuth) * cos(elevation));
    float t = max(BASE / ray.y, NEAREST / cos(elevation));
    float far = min(CEILING / ray.y, FARTHEST);
    vec3 light = vec3(0.0);
    float transmittance = 1.0;
    float forward = 0.9 + 0.7 * pow(max(dot(ray, sunDirection), 0.0), 6.0);
    t += 0.05 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    for (int i = 0; i < 150; i++) {
      if (t > far || transmittance < 0.02) break;
      vec3 p = ray * t;
      float inside = body(p);
      if (inside < -0.22) {
        // Open air: stride ahead, further the more distant the next heap is.
        t += clamp(-inside * 0.9, 0.14, 0.5);
        continue;
      }
      const float STEP = 0.055;
      float d = density(p, inside, 5);
      if (d > 0.01) {
        float absorbed = 1.0 - exp(-d * STEP * 16.0);
        float height = clamp((p.y - BASE) / 1.6, 0.0, 1.0);
        vec3 ambient = mix(vec3(0.13, 0.30, 0.56), vec3(0.24, 0.45, 0.74), height);
        vec3 sun = vec3(1.5, 1.42, 1.3) * forward * sunTransmittance(p);
        // Air between the cloud and the city.
        vec3 color = mix(vec3(0.32, 0.68, 1.0), ambient + sun, exp(-t * 0.04));
        light += transmittance * absorbed * color;
        transmittance *= 1.0 - absorbed;
      }
      t += STEP * (1.0 + float(i) * 0.012);
    }
    gl_FragColor = vec4(light, 1.0 - transmittance);
  }
`;

const DOME_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // Pin the dome to the back so the camera's far plane never cuts it.
    gl_Position.z = gl_Position.w * 0.99999;
  }
`;

const DOME_FRAGMENT = /* glsl */ `
  varying vec3 vDirection;
  uniform vec3 sunDirection;
  uniform vec3 hazeColor;
  uniform sampler2D cloudMap;
  uniform float cloudTurn;
  uniform float sunDisc;
  ${HAZE_GLSL}

  void main() {
    vec3 direction = normalize(vDirection);
    float up = max(direction.y, 0.0);
    float cosine = max(dot(direction, sunDirection), 0.0);

    vec3 zenith = vec3(0.012, 0.115, 0.50);
    vec3 middle = vec3(0.05, 0.37, 0.93);
    vec3 horizon = hazeTowards(hazeColor, direction, sunDirection);
    vec3 color = mix(middle, zenith, smoothstep(0.12, 0.85, up));
    color = mix(color, horizon, exp(-up * 7.5));

    // Sun: wide pale veil, warm halo and a small hot disc.
    color += vec3(0.62, 0.86, 1.0) * pow(cosine, 6.0) * 0.42;
    color += vec3(1.0, 0.95, 0.84) * (pow(cosine, 40.0) * 0.6 + pow(cosine, 600.0) * 2.4);

    float elevation = asin(clamp(direction.y, 0.0, 1.0));
    if (elevation > 0.0 && elevation < ${CLOUD_MAP_TOP.toFixed(2)}) {
      vec2 uv = vec2(atan(direction.z, direction.x) / 6.2831853 + cloudTurn, sqrt(elevation / ${CLOUD_MAP_TOP.toFixed(2)}));
      vec4 cloud = textureLod(cloudMap, uv, 0.0);
      // The bank sinks into the haze towards the horizon.
      float visible = smoothstep(0.012, 0.13, elevation);
      vec3 veil = color + vec3(1.0, 0.93, 0.80) * pow(cosine, 7.0) * 0.3 * cloud.a;
      color = mix(color, veil * (1.0 - cloud.a) + cloud.rgb, visible);
    }
    color += vec3(1.0, 0.95, 0.86) * smoothstep(0.99965, 0.99985, cosine) * 26.0 * sunDisc;
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** 256 x 256 noise whose green channel is the red channel one z-slice up. */
function createNoiseTexture(): THREE.DataTexture {
  const size = 256;
  const values = new Uint8Array(size * size);
  let state = 1337;
  for (let i = 0; i < values.length; i++) {
    state = Math.imul(state ^ (state >>> 15), 2246822519) + 374761393 >>> 0;
    values[i] = (state >>> 13) & 255;
  }
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      data[i * 4] = values[i];
      data[i * 4 + 1] = values[((y + 239) % size) * size + (x + 37) % size];
      data[i * 4 + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Sky dome with a baked cumulus bank, plus the matching reflection map. */
export class Sky {
  readonly object: THREE.Object3D;
  readonly environment: THREE.Texture;
  private readonly clouds: THREE.WebGLRenderTarget;
  private readonly environmentTarget: THREE.WebGLRenderTarget;
  private readonly material: THREE.ShaderMaterial;
  private readonly dome: THREE.Mesh;

  constructor(renderer: THREE.WebGLRenderer) {
    this.clouds = bakeClouds(renderer);
    this.material = new THREE.ShaderMaterial({
      vertexShader: DOME_VERTEX,
      fragmentShader: DOME_FRAGMENT,
      uniforms: {
        sunDirection: { value: SUN_DIRECTION },
        hazeColor: { value: FOG_COLOR },
        cloudMap: { value: this.clouds.texture },
        cloudTurn: { value: 0 },
        sunDisc: { value: 1 },
      },
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
    });
    this.dome = new THREE.Mesh(new THREE.IcosahedronGeometry(DOME_RADIUS, 4), this.material);
    this.dome.name = 'sky';
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -1000;
    this.object = this.dome;

    // The disc would sparkle in every window; the sun light adds its own highlight.
    this.material.uniforms.sunDisc.value = 0;
    this.environmentTarget = this.renderEnvironment(renderer);
    this.material.uniforms.sunDisc.value = 1;
    this.environment = this.environmentTarget.texture;
  }

  update(cameraPosition: THREE.Vector3, time: number): void {
    this.dome.position.copy(cameraPosition);
    this.material.uniforms.cloudTurn.value = time * CLOUD_DRIFT;
  }

  dispose(): void {
    this.dome.geometry.dispose();
    this.material.dispose();
    this.clouds.dispose();
    this.environmentTarget.dispose();
  }

  /** What glass reflects: the sky, a ring of towers and the city floor. */
  private renderEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
    const scene = new THREE.Scene();
    scene.add(this.dome);
    const towers: THREE.Mesh[] = [];
    const box = new THREE.BoxGeometry(1, 1, 1);
    const shades = [[0.30, 0.46, 0.60], [0.46, 0.63, 0.76], [0.62, 0.76, 0.86]]
      .map(([r, g, b]) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(r, g, b) }));
    const ground = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.17, 0.27, 0.40) });
    for (let i = 0; i < 46; i++) {
      const angle = (i / 46) * Math.PI * 2;
      const wobble = Math.sin(i * 12.9898) * 43758.5453;
      const random = wobble - Math.floor(wobble);
      const tower = new THREE.Mesh(box, shades[i % 3]);
      const height = 30 + random * random * 95;
      tower.scale.set(14 + random * 22, height, 14 + random * 14);
      tower.position.set(Math.cos(angle) * 230, height / 2 - 30, Math.sin(angle) * 230);
      tower.rotation.y = -angle;
      towers.push(tower);
      scene.add(tower);
    }
    const floor = new THREE.Mesh(box, ground);
    floor.scale.set(900, 1, 900);
    floor.position.y = -30;
    scene.add(floor);

    const generator = new THREE.PMREMGenerator(renderer);
    const target = generator.fromScene(scene, 0.01, 0.1, DOME_RADIUS * 2);
    generator.dispose();
    scene.remove(this.dome);
    box.dispose();
    for (const material of [...shades, ground]) material.dispose();
    return target;
  }
}

function bakeClouds(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const target = new THREE.WebGLRenderTarget(CLOUD_MAP_WIDTH, CLOUD_MAP_HEIGHT, {
    type: THREE.HalfFloatType,
    wrapS: THREE.RepeatWrapping,
    depthBuffer: false,
  });
  const noiseMap = createNoiseTexture();
  const material = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: CLOUD_BAKE_FRAGMENT,
    uniforms: { sunDirection: { value: SUN_DIRECTION }, noiseMap: { value: noiseMap } },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const camera = new THREE.Camera();
  const previousTarget = renderer.getRenderTarget();
  target.scissorTest = true;
  for (let slice = 0; slice < BAKE_SLICES; slice++) {
    const width = CLOUD_MAP_WIDTH / BAKE_SLICES;
    target.scissor.set(slice * width, 0, width, CLOUD_MAP_HEIGHT);
    renderer.setRenderTarget(target);
    renderer.render(quad, camera);
  }
  renderer.setRenderTarget(previousTarget);
  quad.geometry.dispose();
  material.dispose();
  noiseMap.dispose();
  return target;
}
