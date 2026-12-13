/**
 * Sky, light, haze and image-based lighting for ROOFTOP FLOW.
 *
 * Look target (Mirror's Edge): over-exposed sunlit white architecture, blue-tinted shadows,
 * a vivid cyan-blue sky with puffy clouds along the horizon and distant towers that melt into
 * a pale blue haze.
 *
 *  - Sky: one inverted dome with a cheap procedural shader (gradient, sun, drifting cumulus).
 *    It is drawn first, never writes depth and is not tone mapped, so its horizon colour is the
 *    exact colour of the distance fog (fog is applied after tone mapping) and far buildings
 *    dissolve into it without a seam.
 *  - IBL: the same sky is captured once into a PMREM cube so glass and metal reflect the sky.
 *  - Sun: one shadow-casting directional light whose orthographic frustum follows the player,
 *    snapped to shadow-map texels so shadows do not shimmer while moving.
 */
import * as THREE from 'three';
import type { Environment } from '../types';

/* -------------------------------------------------------------------------- */
/* Tuning                                                                      */
/* -------------------------------------------------------------------------- */

/** Unit vector towards the sun: ahead (-Z), right (+X) and high, so shadows fall behind-left. */
const SUN_DIRECTION = new THREE.Vector3(0.45, 0.72, -0.62).normalize();

const COLORS = {
  zenith: 0x2f7fe0,
  horizon: 0xd4e9ff,
  /** Below-horizon haze; only visible through gaps between buildings or in reflections. */
  ground: 0xb4cdea,
  sun: 0xfff1dc,
  cloudLit: 0xffffff,
  cloudShade: 0x9db8dc,
  hemiSky: 0xcfe3ff,
  hemiGround: 0xd6d3cf,
} as const;

const RENDER = {
  toneMapping: THREE.NeutralToneMapping,
  exposure: 1.0,
} as const;

const FOG_DENSITY = 0.0008;

const SKY_RADIUS = 1000;

const SUN = {
  intensity: 4.2,
  /** Distance of the light from the shadow focus; must exceed the tallest caster above the focus. */
  distance: 220,
  mapSize: 2048,
  /** Half extent of the orthographic shadow frustum in metres. */
  extent: 55,
  bias: -0.0004,
  normalBias: 0.05,
  /** PCF filter radius in shadow-map texels (soft penumbra). */
  radius: 2.2,
} as const;

const HEMI_INTENSITY = 1.0;
const ENVIRONMENT_INTENSITY = 0.85;

/* -------------------------------------------------------------------------- */
/* Sky shader                                                                  */
/* -------------------------------------------------------------------------- */

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position; // the dome is centred on the camera, so local == world direction
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uCloudLit;
  uniform vec3 uCloudShade;
  uniform float uTime;
  varying vec3 vDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  // Four octaves of value noise: soft puffy masses with a little fine detail.
  float fbm4(vec2 p) {
    float a = 0.5;
    float s = 0.0;
    for (int i = 0; i < 4; i++) {
      s += a * vnoise(p);
      p = p * 2.03 + vec2(11.7, 5.3);
      a *= 0.5;
    }
    return s / 0.9375;
  }

  // Cheaper two-octave version used for the self-shadowing probe.
  float fbm2(vec2 p) {
    return (0.5 * vnoise(p) + 0.25 * vnoise(p * 2.03 + vec2(11.7, 5.3))) / 0.75;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;

    // Vertical gradient: pale haze at the horizon rising to a vivid blue zenith.
    // Blended in a square-root (gamma-like) space: a linear mix of a dark blue and a pale haze
    // washes the whole mid sky out, this keeps it saturated much closer to the zenith.
    float up = clamp(h, 0.0, 1.0);
    vec3 gradient = mix(sqrt(uHorizon), sqrt(uZenith), pow(up, 0.62));
    vec3 col = gradient * gradient;
    // Below the horizon continue the haze, deepening slowly (seen through gaps in the city).
    col = mix(col, uGround, smoothstep(-0.05, -0.7, h));

    float sd = max(dot(dir, uSunDir), 0.0);

    // Cumulus: project the view ray on a plane above the viewer so the clouds converge towards the
    // horizon, concentrated in a low band like the references.
    if (h > 0.0 && h < 0.8) {
      vec2 p = dir.xz / (h + 0.3);
      p = p * 1.35 + vec2(uTime * 0.010, uTime * 0.004);
      float d = fbm4(p);
      // Coverage thins out with height so the upper sky stays clear blue.
      float thr = mix(0.50, 0.72, smoothstep(0.04, 0.6, h));
      float c = smoothstep(thr, thr + 0.2, d);
      if (c > 0.0) {
        // Self-shadowing: density a little way towards the sun; thicker there means this
        // point is on the shaded side.
        vec2 toSun = normalize(uSunDir.xz + 1e-4) * 0.16;
        float dl = fbm2(p + toSun);
        float lit = clamp(0.62 + (d - dl) * 4.5, 0.0, 1.0);
        float core = smoothstep(thr + 0.08, thr + 0.5, d);
        vec3 cloud = mix(uCloudShade, uCloudLit, lit * (1.0 - 0.35 * core));
        cloud += uSunColor * pow(sd, 6.0) * 0.35 * (1.0 - core); // silver lining towards the sun
        // Fade into the haze right at the horizon where the projection is very dense.
        c *= smoothstep(0.0, 0.07, h);
        col = mix(col, cloud, c * 0.96);
      }
    }

    // Sun: wide warm glow, tight corona and a stylised disc (HDR so it also glints in reflections).
    col += uSunColor * (0.16 * pow(sd, 5.0) + 0.45 * pow(sd, 90.0));
    col += uSunColor * smoothstep(0.99955, 0.9999, sd) * 8.0;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // Cheap blue-noise-ish dither against gradient banding (a few 1/255 levels, invisible otherwise).
    gl_FragColor.rgb += (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
  }
`;

interface SkyUniforms {
  [uniform: string]: THREE.IUniform;
  uZenith: THREE.IUniform<THREE.Color>;
  uHorizon: THREE.IUniform<THREE.Color>;
  uGround: THREE.IUniform<THREE.Color>;
  uSunDir: THREE.IUniform<THREE.Vector3>;
  uSunColor: THREE.IUniform<THREE.Color>;
  uCloudLit: THREE.IUniform<THREE.Color>;
  uCloudShade: THREE.IUniform<THREE.Color>;
  uTime: THREE.IUniform<number>;
}

function createSkyMaterial(sunDirection: THREE.Vector3, time: number): THREE.ShaderMaterial {
  const uniforms: SkyUniforms = {
    uZenith: { value: new THREE.Color(COLORS.zenith) },
    uHorizon: { value: new THREE.Color(COLORS.horizon) },
    uGround: { value: new THREE.Color(COLORS.ground) },
    uSunDir: { value: sunDirection },
    uSunColor: { value: new THREE.Color(COLORS.sun) },
    uCloudLit: { value: new THREE.Color(COLORS.cloudLit) },
    uCloudShade: { value: new THREE.Color(COLORS.cloudShade) },
    uTime: { value: time },
  };
  return new THREE.ShaderMaterial({
    name: 'rf-sky',
    uniforms,
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    toneMapped: false, // keeps the horizon colour identical to the fog colour on screen
  });
}

/* -------------------------------------------------------------------------- */
/* Environment                                                                 */
/* -------------------------------------------------------------------------- */

const _camPos = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _snapped = new THREE.Vector3();
const WORLD_UP = new THREE.Vector3(0, 1, 0);

/**
 * Configure `renderer` and `scene` for the bright, hazy, sunlit look and return the handle used by
 * the game loop. Everything added to the scene is removed again by `dispose()`.
 */
export function createEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene): Environment {
  /* ----- renderer ----- */
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = RENDER.toneMapping;
  renderer.toneMappingExposure = RENDER.exposure;
  renderer.shadowMap.enabled = true;
  // three r187 removed PCFSoftShadowMap; PCFShadowMap is now a soft multi-tap filter whose width
  // is controlled by `shadow.radius`.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Anything the dome does not cover shows haze instead of black.
  renderer.setClearColor(COLORS.horizon, 1);

  const sunDirection = SUN_DIRECTION.clone();

  /* ----- sky dome ----- */
  const skyGeometry = new THREE.SphereGeometry(SKY_RADIUS, 32, 20);
  const skyMaterial = createSkyMaterial(sunDirection, 0);
  const sky = new THREE.Mesh(skyGeometry, skyMaterial);
  sky.name = 'rf-sky';
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  scene.add(sky);
  const skyTime = skyMaterial.uniforms.uTime as THREE.IUniform<number>;

  /* ----- fog: same colour as the sky horizon ----- */
  const fog = new THREE.FogExp2(COLORS.horizon, FOG_DENSITY);
  scene.fog = fog;

  /* ----- image-based lighting from a small copy of the sky (one-off) ----- */
  const envScene = new THREE.Scene();
  const envGeometry = new THREE.SphereGeometry(10, 24, 16);
  const envMaterial = createSkyMaterial(sunDirection, 37);
  const envSky = new THREE.Mesh(envGeometry, envMaterial);
  envSky.frustumCulled = false;
  envScene.add(envSky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(envScene, 0, 0.1, 100, { size: 256 });
  pmrem.dispose();
  envGeometry.dispose();
  envMaterial.dispose();
  scene.environment = envTarget.texture;
  scene.environmentIntensity = ENVIRONMENT_INTENSITY;

  /* ----- lights ----- */
  const hemisphere = new THREE.HemisphereLight(COLORS.hemiSky, COLORS.hemiGround, HEMI_INTENSITY);
  hemisphere.name = 'rf-hemisphere';
  scene.add(hemisphere);

  const sun = new THREE.DirectionalLight(COLORS.sun, SUN.intensity);
  sun.name = 'rf-sun';
  sun.castShadow = true;
  sun.shadow.mapSize.set(SUN.mapSize, SUN.mapSize);
  sun.shadow.camera.left = -SUN.extent;
  sun.shadow.camera.right = SUN.extent;
  sun.shadow.camera.top = SUN.extent;
  sun.shadow.camera.bottom = -SUN.extent;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = SUN.distance * 2;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = SUN.bias;
  sun.shadow.normalBias = SUN.normalBias;
  sun.shadow.radius = SUN.radius;
  sun.position.copy(sunDirection).multiplyScalar(SUN.distance);
  scene.add(sun);
  scene.add(sun.target);

  // Orthonormal basis of the light camera (matches Object3D.lookAt for a camera with +Y up);
  // the focus is snapped to whole shadow texels along its X and Y axes.
  const lightRight = _right.crossVectors(WORLD_UP, sunDirection).normalize().clone();
  const lightUp = _up.crossVectors(sunDirection, lightRight).normalize().clone();
  const texelSize = (2 * SUN.extent) / SUN.mapSize;

  let time = 0;
  let disposed = false;

  return {
    sun,
    sunDirection,

    update(dt: number, focus: THREE.Vector3, camera: THREE.Camera): void {
      time += dt;
      skyTime.value = time;

      camera.getWorldPosition(_camPos);
      sky.position.copy(_camPos);

      // Snap in light space so the shadow raster stays glued to the world while the frustum moves.
      const x = Math.round(focus.dot(lightRight) / texelSize) * texelSize;
      const y = Math.round(focus.dot(lightUp) / texelSize) * texelSize;
      const z = focus.dot(sunDirection);
      _snapped
        .set(0, 0, 0)
        .addScaledVector(lightRight, x)
        .addScaledVector(lightUp, y)
        .addScaledVector(sunDirection, z);
      sun.target.position.copy(_snapped);
      sun.position.copy(_snapped).addScaledVector(sunDirection, SUN.distance);
      sun.target.updateMatrixWorld();
      sun.updateMatrixWorld();
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      scene.remove(sky, hemisphere, sun, sun.target);
      skyGeometry.dispose();
      skyMaterial.dispose();
      sun.shadow.dispose();
      hemisphere.dispose();
      envTarget.dispose();
      if (scene.environment === envTarget.texture) scene.environment = null;
      if (scene.fog === fog) scene.fog = null;
    },
  };
}
