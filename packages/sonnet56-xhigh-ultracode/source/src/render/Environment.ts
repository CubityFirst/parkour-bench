/**
 * Sky, sun, fill light, haze and reflections.
 *
 * The clouds are expensive to compute and never change shape, so they are ray-marched once into a
 * small cube map at start-up. Per frame the sky is then one gradient and one texture fetch. The
 * same sky (with a darker city painted below the horizon) is filtered into scene.environment so
 * glass reflects it.
 */
import {
  BackSide,
  Color,
  CubeCamera,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  LinearFilter,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  UnsignedByteType,
  Vector3,
  WebGLCubeRenderTarget,
} from 'three';
import type { WebGLRenderer } from 'three';
import type { EnvironmentView } from './contracts.ts';

/**
 * Unit vector from the ground toward the sun: high in the south-west. Faces looking +Z and -X (the
 * ones a runner heading north or east sees ahead) are lit, the others fall into blue shade.
 * Treat as read-only.
 */
export const SUN_DIRECTION: Vector3 = new Vector3(-0.5, 0.7, 0.5).normalize();

/** Horizon and fog colour (sRGB hex). The sky fades into exactly this, so far towers melt away. */
export const HAZE_COLOR = 0xc3dbf1;

const FOG_DENSITY = 0.0016;
const EXPOSURE = 1.0;

const SHADOW_HALF_SIZE = 48;
const SHADOW_MAP_SIZE = 2048;
const SHADOW_DISTANCE = 200;

const CLOUD_CUBE_SIZE = 768;

const DOME_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  // Rotation only, pinned to the far plane: the sky never moves with the camera and never clips.
  gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform samplerCube uClouds;
uniform vec3 uSunDir;
uniform vec3 uHaze;
uniform float uDrift;
varying vec3 vDir;

void main() {
  vec3 d = normalize(vDir);
  float y = max(d.y, 0.0);

  vec3 col = mix(vec3(0.34, 0.61, 0.90), vec3(0.15, 0.45, 0.85), smoothstep(0.03, 0.26, y));
  col = mix(col, vec3(0.040, 0.215, 0.70), smoothstep(0.2, 0.85, y));

  float c = cos(uDrift);
  float s = sin(uDrift);
  vec4 cloud = textureCube(uClouds, vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z));
  vec3 cloudColor = mix(vec3(0.42, 0.57, 0.83), vec3(1.22, 1.19, 1.15), cloud.r);
  col = mix(col, cloudColor, cloud.a);

  float mu = max(dot(d, uSunDir), 0.0);
  col += vec3(1.0, 0.82, 0.58) * (pow(mu, 6.0) * 0.12 + pow(mu, 80.0) * 0.4);
  #ifndef SKY_PROBE
    col += vec3(1.0, 0.93, 0.8) * smoothstep(0.99975, 0.9999, mu) * 9.0;
  #endif

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>

  // Applied after the output transform, the same place three.js applies fog, so they match.
  float haze = pow(1.0 - clamp(d.y / 0.27, 0.0, 1.0), 3.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, haze);
  #ifdef SKY_PROBE
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.19, 0.24, 0.33), 1.0 - smoothstep(-0.22, 0.0, d.y));
  #endif
}
`;

const BAKE_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** Red channel: how sunlit the cloud is. Alpha: coverage. */
const BAKE_FRAGMENT = /* glsl */ `
uniform vec3 uSunDir;
varying vec3 vDir;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}

float fbm(vec3 p) {
  float amplitude = 0.5;
  float sum = 0.0;
  for (int i = 0; i < 6; i++) {
    sum += amplitude * noise(p);
    p = p * 2.03 + 11.7;
    amplitude *= 0.5;
  }
  return sum / 0.984375;
}

// Stretched vertically and domain-warped: rounded, billowing cumulus.
float cumulus(vec3 d) {
  vec3 p = vec3(d.x, d.y * 1.8, d.z) * 3.3;
  p += (vec3(noise(p * 1.8), noise(p * 1.8 + 5.2), noise(p * 1.8 + 9.1)) - 0.5) * 0.75;
  return fbm(p);
}

void main() {
  vec3 d = normalize(vDir);
  if (d.y < -0.02) {
    gl_FragColor = vec4(0.0);
    return;
  }
  // Big banks low over the skyline, scattered puffs higher up, clear blue overhead.
  float groups = noise(d * 2.2 + 3.7);
  float threshold = mix(0.505, 0.665, smoothstep(0.12, 0.55, d.y)) - (groups - 0.5) * 0.36;
  float n = cumulus(d);
  float body = smoothstep(threshold, threshold + 0.11, n) * smoothstep(0.012, 0.05, d.y);

  float toward = cumulus(normalize(d + uSunDir * 0.05 + vec3(0.0, 0.05, 0.0)));
  float lit = clamp(0.64 + (n - toward) * 4.4, 0.0, 1.0);

  float streak = fbm(vec3(d.x * 2.4, d.y * 10.0, d.z * 2.4) + 31.0);
  float wisp = smoothstep(0.53, 0.84, streak) * 0.42 * smoothstep(0.18, 0.45, d.y);

  float alpha = body + wisp * (1.0 - body);
  gl_FragColor = vec4(mix(0.92, lit, body / max(alpha, 0.001)), 0.0, 0.0, alpha);
}
`;

/** Renders the clouds once into a cube map. */
function bakeClouds(renderer: WebGLRenderer, dome: SphereGeometry): WebGLCubeRenderTarget {
  const target = new WebGLCubeRenderTarget(CLOUD_CUBE_SIZE, {
    type: UnsignedByteType,
    generateMipmaps: false,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });
  const material = new ShaderMaterial({
    vertexShader: BAKE_VERTEX,
    fragmentShader: BAKE_FRAGMENT,
    uniforms: { uSunDir: { value: SUN_DIRECTION } },
    side: BackSide,
    depthTest: false,
    depthWrite: false,
  });
  const scene = new Scene();
  const mesh = new Mesh(dome, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  new CubeCamera(0.1, 100, target).update(renderer, scene);
  material.dispose();
  return target;
}

function createSkyMaterial(clouds: WebGLCubeRenderTarget, probe: boolean): ShaderMaterial {
  // The probe renders into a linear target, the screen sky into sRGB.
  const haze = new Color(HAZE_COLOR);
  if (!probe) haze.convertLinearToSRGB();
  return new ShaderMaterial({
    vertexShader: DOME_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    defines: probe ? { SKY_PROBE: '' } : {},
    uniforms: {
      uClouds: { value: clouds.texture },
      uSunDir: { value: SUN_DIRECTION },
      uHaze: { value: haze },
      uDrift: { value: 0 },
    },
    side: BackSide,
    depthWrite: false,
  });
}

export function createEnvironment(renderer: WebGLRenderer, scene: Scene): EnvironmentView {
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(HAZE_COLOR, 1);

  // Sky ---------------------------------------------------------------------------------------
  const dome = new SphereGeometry(10, 32, 16);
  const clouds = bakeClouds(renderer, dome);

  const skyMaterial = createSkyMaterial(clouds, false);
  const sky = new Mesh(dome, skyMaterial);
  sky.name = 'sky';
  sky.frustumCulled = false;
  // After every other opaque object, so hidden sky pixels are never shaded.
  sky.renderOrder = 10;
  sky.matrixAutoUpdate = false;
  scene.add(sky);

  const probeMaterial = createSkyMaterial(clouds, true);
  const probeScene = new Scene();
  const probeSky = new Mesh(dome, probeMaterial);
  probeSky.frustumCulled = false;
  probeScene.add(probeSky);
  const pmrem = new PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(probeScene, 0, 0.1, 100);
  pmrem.dispose();
  probeMaterial.dispose();

  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.45;
  scene.fog = new FogExp2(HAZE_COLOR, FOG_DENSITY);

  // Lights -------------------------------------------------------------------------------------
  const hemisphere = new HemisphereLight(0xbcd6ff, 0xa3a9b8, 1.2);
  scene.add(hemisphere);

  const sun = new DirectionalLight(0xfff0d8, 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  const shadowCamera = sun.shadow.camera;
  shadowCamera.left = -SHADOW_HALF_SIZE;
  shadowCamera.right = SHADOW_HALF_SIZE;
  shadowCamera.top = SHADOW_HALF_SIZE;
  shadowCamera.bottom = -SHADOW_HALF_SIZE;
  shadowCamera.near = 20;
  shadowCamera.far = 420;
  shadowCamera.updateProjectionMatrix();
  sun.shadow.bias = -0.00008;
  sun.shadow.normalBias = 0.045;
  sun.shadow.radius = 2.5;
  scene.add(sun, sun.target);

  // Axes of the shadow map in world space (the same basis Camera.lookAt builds), for snapping.
  const axisZ = SUN_DIRECTION.clone();
  const axisX = new Vector3(0, 1, 0).cross(axisZ).normalize();
  const axisY = new Vector3().crossVectors(axisZ, axisX);
  const texel = (SHADOW_HALF_SIZE * 2) / SHADOW_MAP_SIZE;
  const centre = new Vector3();

  const follow = (focus: Vector3): void => {
    // Move the shadow frustum only in whole texels so shadow edges never crawl.
    const x = Math.round(focus.dot(axisX) / texel) * texel;
    const y = Math.round(focus.dot(axisY) / texel) * texel;
    const z = Math.round(focus.dot(axisZ));
    centre.set(0, 0, 0).addScaledVector(axisX, x).addScaledVector(axisY, y).addScaledVector(axisZ, z);
    sun.target.position.copy(centre);
    sun.position.copy(centre).addScaledVector(axisZ, SHADOW_DISTANCE);
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
  };
  follow(new Vector3());

  const drift = skyMaterial.uniforms.uDrift!;

  return {
    update(focus, time) {
      follow(focus);
      drift.value = time * 0.0016;
    },
    dispose() {
      scene.remove(sky, hemisphere, sun, sun.target);
      scene.environment = null;
      scene.fog = null;
      sun.dispose();
      hemisphere.dispose();
      dome.dispose();
      skyMaterial.dispose();
      clouds.dispose();
      reflections.dispose();
    },
  };
}
