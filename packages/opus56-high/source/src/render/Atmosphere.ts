import * as THREE from 'three';

/** Direction towards the sun. Behind and to the right of a runner heading north. */
export const SUN_DIRECTION = new THREE.Vector3(0.62, 0.86, 0.5).normalize();

/** Shared by the sky and by distance haze, so far buildings dissolve into the horizon. */
const HAZE_GLSL = /* glsl */ `
vec3 hazeColor(vec3 dir) {
  float toSun = max(dot(normalize(dir.xz + 1e-5), normalize(vec2(${SUN_DIRECTION.x.toFixed(4)}, ${SUN_DIRECTION.z.toFixed(4)}))), 0.0);
  vec3 haze = mix(vec3(0.33, 0.62, 0.92), vec3(0.78, 0.88, 0.97), pow(toSun, 2.0));
  return mix(haze, vec3(0.12, 0.30, 0.55), smoothstep(-0.02, -0.7, dir.y));
}
`;

/**
 * Replaces three's fog with height-aware aerial haze. This edits the shared shader
 * chunks, so it must run before any material is compiled.
 */
export function installHaze(): void {
  THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogView;\n#endif';
  THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogView = mvPosition.xyz;\n#endif';
  THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor;
    uniform float fogDensity;
    varying vec3 vFogView;
    ${HAZE_GLSL}
  #endif`;
  THREE.ShaderChunk.fog_fragment = /* glsl */ `#ifdef USE_FOG
    vec3 fogRay = (vec4(vFogView, 0.0) * viewMatrix).xyz;
    float fogDistance = length(fogRay);
    // Haze is thickest at street level and thins with altitude.
    float fogHere = exp(-max(cameraPosition.y + 105.0, 0.0) / 130.0);
    float fogThere = exp(-max(cameraPosition.y + fogRay.y + 105.0, 0.0) / 130.0);
    float fogAmount = 1.0 - exp(-max(fogDistance - 25.0, 0.0) * fogDensity * mix(fogHere, fogThere, 0.6));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(fogRay / max(fogDistance, 1e-4)), fogAmount);
  #endif`;
}

const SKY_FRAGMENT = /* glsl */ `
varying vec2 vUv;
${HAZE_GLSL}
const vec3 SUN = vec3(${SUN_DIRECTION.toArray().map((v) => v.toFixed(5)).join(', ')});

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 6; i++) { sum += amp * noise(p); p = p * 2.03 + 11.7; amp *= 0.5; }
  return sum;
}
// Heaped cumulus: a noise field cut by a threshold that rises with elevation.
float cloudField(vec3 d) {
  vec3 p = vec3(d.x, d.y * 2.1, d.z) * 3.1;
  float shape = fbm(p + 3.1) * 0.72 + fbm(p * 3.3 + 7.0) * 0.28;
  float banks = noise(vec3(d.x, 0.0, d.z) * 1.7 + 5.0);
  float ceiling = mix(0.40, 0.66, smoothstep(0.04, 0.75, d.y));
  return shape + (banks - 0.5) * 0.42 - ceiling;
}
void main() {
  float phi = (vUv.x - 0.5) * 6.2831853;
  float theta = (vUv.y - 0.5) * 3.14159265;
  vec3 d = vec3(cos(theta) * sin(phi), sin(theta), cos(theta) * cos(phi));

  float up = max(d.y, 0.0);
  vec3 col = mix(hazeColor(vec3(d.x, 0.0, d.z)), vec3(0.085, 0.36, 0.86), smoothstep(0.0, 0.42, up));
  col = mix(col, vec3(0.03, 0.20, 0.68), smoothstep(0.35, 1.0, up));

  float cloud = cloudField(d);
  float cover = smoothstep(0.0, 0.075, cloud) * smoothstep(0.015, 0.09, d.y);
  if (cover > 0.0) {
    vec3 towardSun = normalize(d + SUN * 0.07);
    float lit = clamp(0.62 + (cloud - cloudField(towardSun)) * 5.0, 0.0, 1.0);
    vec3 shade = mix(vec3(0.42, 0.60, 0.82), vec3(1.12, 1.12, 1.1), lit);
    shade = mix(shade, hazeColor(d), 0.55 * (1.0 - smoothstep(0.02, 0.28, d.y)));
    col = mix(col, shade, cover * 0.95);
  }

  float s = max(dot(d, SUN), 0.0);
  col += vec3(1.0, 0.93, 0.8) * (pow(s, 900.0) * 14.0 + pow(s, 60.0) * 0.45 + pow(s, 8.0) * 0.16);

  // Below the horizon: a stand-in for the city, seen only in reflections.
  col = mix(col, hazeColor(vec3(d.x, min(d.y, 0.0), d.z)) * 0.55, smoothstep(0.0, -0.08, d.y));
  gl_FragColor = vec4(col, 1.0);
}
`;

const QUAD_VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export interface Sky {
  dome: THREE.Mesh;
  environment: THREE.Texture;
}

/** Renders the detailed sky once into a panorama, then reuses it for the dome and reflections. */
export function createSky(renderer: THREE.WebGLRenderer): Sky {
  const target = new THREE.WebGLRenderTarget(4096, 2048, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    wrapS: THREE.RepeatWrapping,
  });
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: QUAD_VERTEX, fragmentShader: SKY_FRAGMENT, depthTest: false, depthWrite: false }),
  );
  quad.frustumCulled = false;
  const bakeScene = new THREE.Scene().add(quad);
  renderer.setRenderTarget(target);
  renderer.render(bakeScene, new THREE.Camera());
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.ShaderMaterial({
      uniforms: { panorama: { value: target.texture } },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform sampler2D panorama;
        void main() {
          vec3 d = normalize(vDir);
          vec2 uv = vec2(atan(d.x, d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5);
          gl_FragColor = vec4(textureLod(panorama, uv, 0.0).rgb, 1.0);
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = 10; // After opaque geometry, so covered sky costs nothing.

  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new THREE.Scene().add(dome.clone()), 0, 0.1, 10).texture;
  pmrem.dispose();
  return { dome, environment };
}
