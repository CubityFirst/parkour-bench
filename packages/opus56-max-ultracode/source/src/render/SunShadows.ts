import * as THREE from 'three';
import { SUN_DIRECTION } from './atmosphere';

/** Half the width of the sharp shadow area around the runner, in metres. */
const NEAR_REACH = 30;
/** How far ahead of the runner that area is centred. */
const NEAR_LEAD = 17;
/** Pixels across the baked map of the course and its neighbours, and room left around the course on it. */
const COURSE_MAP_SIZE = 4096;
const COURSE_MARGIN = 60;
/** The same for the coarser map that shades the city out to the middle distance. */
const CITY_MAP_SIZE = 2048;
const CITY_MARGIN = 650;
/** Objects on this layer never move, so the baked maps include them. */
export const FIXED_LAYER = 1;

/**
 * Average of a 5 by 5 block of shadow texels, weighted towards the middle and
 * fetched with nine hardware-filtered lookups. Unlike the stock filter it needs
 * no per-pixel noise, so soft edges stay clean.
 */
const SMOOTH_SHADOW_GLSL = /* glsl */ `
#ifndef SMOOTH_SHADOW
#define SMOOTH_SHADOW
float smoothShadow(highp sampler2DShadow map, vec3 coord, vec2 size) {
  vec2 texel = 1.0 / size;
  vec2 grid = coord.xy * size + 0.5;
  vec2 st = fract(grid);
  vec2 base = (floor(grid) - 0.5) * texel;
  vec3 wu = vec3(4.0 - 3.0 * st.x, 7.0, 1.0 + 3.0 * st.x);
  vec3 wv = vec3(4.0 - 3.0 * st.y, 7.0, 1.0 + 3.0 * st.y);
  vec3 u = (vec3(3.0 - 2.0 * st.x, 3.0 + st.x, st.x) / wu + vec3(-2.0, 0.0, 2.0)) * texel.x + base.x;
  vec3 v = (vec3(3.0 - 2.0 * st.y, 3.0 + st.y, st.y) / wv + vec3(-2.0, 0.0, 2.0)) * texel.y + base.y;
  vec3 row0 = vec3(texture(map, vec3(u.x, v.x, coord.z)), texture(map, vec3(u.y, v.x, coord.z)), texture(map, vec3(u.z, v.x, coord.z)));
  vec3 row1 = vec3(texture(map, vec3(u.x, v.y, coord.z)), texture(map, vec3(u.y, v.y, coord.z)), texture(map, vec3(u.z, v.y, coord.z)));
  vec3 row2 = vec3(texture(map, vec3(u.x, v.z, coord.z)), texture(map, vec3(u.y, v.z, coord.z)), texture(map, vec3(u.z, v.z, coord.z)));
  return dot(vec3(dot(row0, wu), dot(row1, wu), dot(row2, wu)), wv) / 144.0;
}
#endif
`;

/** Makes every material that receives shadows use the filter above. Call before anything is compiled. */
function installSmoothShadows(): void {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  if (chunk.includes('smoothShadow')) return;
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk
    .replace('float getShadow( sampler2DShadow', `${SMOOTH_SHADOW_GLSL}\nfloat getShadow( sampler2DShadow`)
    .replace(/float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/, 'shadow = smoothShadow( shadowMap, shadowCoord.xyz, shadowMapSize );');
}

/** Uniforms that go with `FAR_SHADOW_GLSL`. */
export const farShadowUniforms = {
  uCourseShadow: { value: null as THREE.Texture | null },
  uCourseShadowMatrix: { value: new THREE.Matrix4() },
  uCityShadow: { value: null as THREE.Texture | null },
  uCityShadowMatrix: { value: new THREE.Matrix4() },
  /** How far to step off a surface before looking it up on either map, so it does not shade itself. */
  uFarShadowOffset: { value: new THREE.Vector2() },
  /** Centre of the sharp area (xyz) and its reach (w). */
  uNearShadowArea: { value: new THREE.Vector4(0, 0, 0, NEAR_REACH) },
};

/**
 * Sunlight, with shadows in three rings. A small, sharp shadow map follows the
 * runner and is redrawn as they move. Everything further away uses two large
 * maps, one of the course and a coarser one of the city around it, each drawn a
 * single time because neither the sun nor the buildings move.
 */
export class SunShadows {
  readonly light = new THREE.DirectionalLight(0xffefd8, 4.3);
  private baked: THREE.WebGLRenderTarget[] = [];
  private readonly right = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private readonly centre = new THREE.Vector3();

  constructor(mapSize: number) {
    installSmoothShadows();
    const { light } = this;
    light.castShadow = true;
    const { shadow } = light;
    const { camera } = shadow;
    camera.left = -NEAR_REACH;
    camera.right = NEAR_REACH;
    camera.top = NEAR_REACH;
    camera.bottom = -NEAR_REACH;
    camera.near = 1;
    camera.far = 190;
    shadow.bias = -0.0002;
    this.setMapSize(mapSize);
    this.right.crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIRECTION).normalize();
    this.up.crossVectors(SUN_DIRECTION, this.right).normalize();
  }

  setMapSize(size: number): void {
    const { shadow } = this.light;
    if (shadow.mapSize.x === size) return;
    shadow.mapSize.set(size, size);
    // The filter reaches two and a half texels, so that is how far a lit wall must stand clear of itself.
    shadow.normalBias = (2.5 * 2 * NEAR_REACH) / size;
    shadow.map?.dispose();
    shadow.map = null;
  }

  /** Keeps the sharp area just ahead of the viewer. */
  follow(eye: THREE.Vector3, yaw: number): void {
    const { centre, right, up, light } = this;
    centre.set(eye.x - Math.sin(yaw) * NEAR_LEAD, eye.y, eye.z - Math.cos(yaw) * NEAR_LEAD);
    // Move in whole texels, or every shadow edge would crawl as the runner moves.
    const texel = (NEAR_REACH * 2) / light.shadow.mapSize.x;
    const x = Math.round(centre.dot(right) / texel) * texel;
    const y = Math.round(centre.dot(up) / texel) * texel;
    const z = centre.dot(SUN_DIRECTION);
    centre.set(0, 0, 0).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(SUN_DIRECTION, z);
    light.position.copy(centre).addScaledVector(SUN_DIRECTION, 110);
    light.target.position.copy(centre);
    light.target.updateMatrixWorld();
    farShadowUniforms.uNearShadowArea.value.set(centre.x, centre.y, centre.z, NEAR_REACH);
  }

  /** Draws the shadows of everything that never moves. `outline` holds points around the roofs of the course. */
  bake(renderer: THREE.WebGLRenderer, scene: THREE.Scene, outline: readonly THREE.Vector3[]): void {
    for (const target of this.baked) target.dispose();
    const course = drawSunView(renderer, scene, sunCameraAround(outline, COURSE_MARGIN), COURSE_MAP_SIZE);
    const city = drawSunView(renderer, scene, sunCameraAround(outline, CITY_MARGIN), CITY_MAP_SIZE);
    this.baked = [course.target, city.target];
    farShadowUniforms.uCourseShadow.value = course.target.depthTexture;
    farShadowUniforms.uCourseShadowMatrix.value.copy(course.matrix);
    farShadowUniforms.uCityShadow.value = city.target.depthTexture;
    farShadowUniforms.uCityShadowMatrix.value.copy(city.matrix);
    // Two and a half texels: as far as the filter reaches.
    farShadowUniforms.uFarShadowOffset.value.set(2.5 * course.texel, 2.5 * city.texel);
  }

  dispose(): void {
    this.light.dispose();
    for (const target of this.baked) target.dispose();
  }
}

/** Draws one baked map, and works out how to look a point in the world up on it. */
function drawSunView(
  renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.OrthographicCamera, size: number,
): { target: THREE.WebGLRenderTarget; matrix: THREE.Matrix4; texel: number } {
  const depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedShortType);
  depthTexture.compareFunction = THREE.LessEqualCompare;
  depthTexture.minFilter = THREE.LinearFilter;
  depthTexture.magFilter = THREE.LinearFilter;
  const target = new THREE.WebGLRenderTarget(size, size, { depthTexture, format: THREE.RedFormat });

  const depthOnly = new THREE.MeshBasicMaterial({
    colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2,
  });
  const { overrideMaterial, background } = scene;
  const shadows = renderer.shadowMap.enabled;
  const previous = renderer.getRenderTarget();
  renderer.shadowMap.enabled = false;
  scene.overrideMaterial = depthOnly;
  scene.background = null;
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.setRenderTarget(previous);
  scene.overrideMaterial = overrideMaterial;
  scene.background = background;
  renderer.shadowMap.enabled = shadows;
  depthOnly.dispose();

  const matrix = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse);
  return { target, matrix, texel: Math.max(camera.right - camera.left, camera.top - camera.bottom) / size };
}

/**
 * The sun's view of a set of points with some room around them. The course is
 * long and narrow, so the view is turned to lie along it, which spends the map's
 * pixels where they are needed.
 */
function sunCameraAround(outline: readonly THREE.Vector3[], margin: number): THREE.OrthographicCamera {
  const box = new THREE.Box3().setFromPoints([...outline]);
  const focus = box.getCenter(new THREE.Vector3());
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2);
  camera.position.copy(focus).addScaledVector(SUN_DIRECTION, 1200);
  camera.layers.set(FIXED_LAYER);

  let best = Infinity;
  const point = new THREE.Vector3();
  const seen = new THREE.Box3();
  const chosen = new THREE.Box3();
  const chosenUp = new THREE.Vector3(0, 0, -1);
  for (let turn = 0; turn < 36; turn++) {
    const angle = (turn / 36) * Math.PI;
    camera.up.set(Math.cos(angle), 0, Math.sin(angle));
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    seen.makeEmpty();
    for (const corner of outline) seen.expandByPoint(point.copy(corner).applyMatrix4(camera.matrixWorldInverse));
    const size = seen.getSize(point);
    const area = (size.x + 2 * margin) * (size.y + 2 * margin);
    if (area >= best) continue;
    best = area;
    chosen.copy(seen);
    chosenUp.copy(camera.up);
  }

  camera.up.copy(chosenUp);
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  camera.left = chosen.min.x - margin;
  camera.right = chosen.max.x + margin;
  camera.bottom = chosen.min.y - margin;
  camera.top = chosen.max.y + margin;
  // Leave room for towers that stand well above the course and for the streets below it.
  camera.near = 1;
  camera.far = -chosen.min.z + 300 + margin;
  camera.updateProjectionMatrix();
  return camera;
}

/**
 * `farShadow` looks up the baked maps: 1 in sunlight, 0 in shade, and always 1
 * inside the sharp area. Goes after three's own shadow code.
 */
export const FAR_SHADOW_GLSL = /* glsl */ `
${SMOOTH_SHADOW_GLSL}
uniform highp sampler2DShadow uCourseShadow;
uniform mat4 uCourseShadowMatrix;
uniform highp sampler2DShadow uCityShadow;
uniform mat4 uCityShadowMatrix;
uniform vec2 uFarShadowOffset;
uniform vec4 uNearShadowArea;

/** 1 well inside a map, fading to 0 at its rim. */
float mapCover(vec3 coord) {
  vec3 inside = min(coord, 1.0 - coord);
  return clamp(min(inside.x, min(inside.y, inside.z)) * 24.0, 0.0, 1.0);
}

float farShadow(vec3 worldPosition, vec3 worldNormal) {
  float outside = smoothstep(uNearShadowArea.w * 0.74, uNearShadowArea.w * 0.96, distance(worldPosition, uNearShadowArea.xyz));
  if (outside <= 0.0) return 1.0;
  float light = 1.0;
  vec3 onCourse = (uCourseShadowMatrix * vec4(worldPosition + worldNormal * uFarShadowOffset.x, 1.0)).xyz;
  float courseCover = mapCover(onCourse);
  if (courseCover < 1.0) {
    vec3 onCity = (uCityShadowMatrix * vec4(worldPosition + worldNormal * uFarShadowOffset.y, 1.0)).xyz;
    float cityCover = mapCover(onCity);
    if (cityCover > 0.0) light = mix(1.0, smoothShadow(uCityShadow, onCity, vec2(${CITY_MAP_SIZE.toFixed(1)})), cityCover);
  }
  if (courseCover > 0.0) light = mix(light, smoothShadow(uCourseShadow, onCourse, vec2(${COURSE_MAP_SIZE.toFixed(1)})), courseCover);
  return mix(1.0, light, outside);
}
`;
