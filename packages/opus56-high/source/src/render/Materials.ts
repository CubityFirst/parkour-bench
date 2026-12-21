import * as THREE from 'three';
import type { Finish } from '../world/CourseBuilder';

/** Linear-space colour, roughness and metalness for each prop finish. */
export const FINISHES: Record<Finish, { color: [number, number, number]; roughness: number; metalness: number }> = {
  white: { color: [0.82, 0.83, 0.84], roughness: 0.62, metalness: 0 },
  plaster: { color: [0.7, 0.72, 0.75], roughness: 0.82, metalness: 0 },
  concrete: { color: [0.42, 0.45, 0.49], roughness: 0.9, metalness: 0 },
  steel: { color: [0.36, 0.4, 0.45], roughness: 0.42, metalness: 0.45 },
  dark: { color: [0.035, 0.045, 0.06], roughness: 0.55, metalness: 0.1 },
  red: { color: [0.8, 0.012, 0.014], roughness: 0.42, metalness: 0 },
  redDeep: { color: [0.42, 0.006, 0.01], roughness: 0.5, metalness: 0 },
  glass: { color: [0.12, 0.22, 0.32], roughness: 0.07, metalness: 0.85 },
  blue: { color: [0.02, 0.16, 0.6], roughness: 0.5, metalness: 0 },
  amber: { color: [0.9, 0.42, 0.03], roughness: 0.55, metalness: 0 },
};

/** Uniforms every world material shares. */
export interface WorldUniforms {
  /** Top-down heights of the course, used for contact shading. */
  heightMap: { value: THREE.Texture };
  /** x0, z0, 1/width, 1/depth of the area covered by the height map. */
  heightArea: { value: THREE.Vector4 };
  noiseMap: { value: THREE.Texture };
}

const SURFACE_PARS = /* glsl */ `
varying vec3 vWorld;
varying vec3 vWorldNormal;
uniform sampler2D heightMap;
uniform vec4 heightArea;
uniform sampler2D noiseMap;

float roofHeight(vec2 xz) {
  return textureLod(heightMap, (xz - heightArea.xy) * heightArea.zw, 0.0).r;
}

// Ambient occlusion from the course height field: darkens the foot of walls,
// the ground beside obstacles, and anything tucked underneath a duct.
float contactShade(vec3 p, vec3 n) {
  vec2 uv = (p.xz - heightArea.xy) * heightArea.zw;
  if (min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0) return 1.0;
  float occlusion = 0.0;
  float vertical = 1.0 - abs(n.y);
  vec3 q = p + n * 0.14;
  float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  for (int i = 0; i < 10; i++) {
    float r = 0.25 + 2.1 * (float(i) + 0.5) / 10.0;
    float a = spin + float(i) * 2.399963;
    vec2 o = vec2(cos(a), sin(a));
    if (vertical > 0.5 && dot(o, n.xz) < 0.0) o = -o;
    occlusion += clamp((roofHeight(q.xz + o * r) - q.y) / (r * 1.1), 0.0, 1.0) / (0.7 + r * 0.5);
  }
  occlusion *= 0.085;
  if (vertical > 0.5) occlusion += 0.42 * exp(-max(q.y - roofHeight(p.xz + n.xz * 0.45), 0.0) * 2.4);
  return clamp(1.0 - occlusion, 0.25, 1.0);
}
`;

const VERTEX_PARS = 'varying vec3 vWorld;\nvarying vec3 vWorldNormal;';
const VERTEX_BODY = /* glsl */ `
#ifdef USE_INSTANCING
  vWorld = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
#else
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
#endif
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
`;

const APPLY_SHADE = /* glsl */ `
  #include <lights_fragment_end>
  float shade = contactShade(vWorld, normalize(vWorldNormal)) * surfaceShade;
  reflectedLight.indirectDiffuse *= shade;
  reflectedLight.indirectSpecular *= shade;
  reflectedLight.directDiffuse *= mix(1.0, shade, 0.35);
`;

/** Material for all merged course props; finish values come from vertex attributes. */
export function createPropMaterial(shared: WorldUniforms): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_PARS}\nattribute vec2 surface;\nvarying vec2 vSurface;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_BODY}\nvSurface = surface;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SURFACE_PARS}\nvarying vec2 vSurface;\nconst float surfaceShade = 1.0;`)
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        vec3 an = abs(vWorldNormal);
        vec2 grainUv = an.y > 0.5 ? vWorld.xz : (an.x > 0.5 ? vWorld.zy : vWorld.xy);
        float grain = texture2D(noiseMap, grainUv * 0.11).r * 0.6 + texture2D(noiseMap, grainUv * 0.6).g * 0.4;
        diffuseColor.rgb *= 0.9 + 0.2 * grain;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSurface.x + (grain - 0.5) * 0.12, 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurface.y;')
      .replace('#include <lights_fragment_end>', APPLY_SHADE);
  };
  return material;
}

const FACADE_PARS = /* glsl */ `
varying vec3 vLocal;
flat varying vec3 vSize;
flat varying vec4 vLook; // style, seed, shade, 1 when part of the course

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
// Box-filtered pulse train: coverage of [0, duty] in each unit period. Stays
// free of moire at any distance, which a plain step() pattern would not.
float pulseIntegral(float t, float duty) { return floor(t) * duty + min(fract(t), duty); }
float pulse(float t, float duty, float w) {
  w = max(w, 1e-4);
  return (pulseIntegral(t + w * 0.5, duty) - pulseIntegral(t - w * 0.5, duty)) / w;
}
`;

const FACADE_SURFACE = /* glsl */ `
  float roughnessFactor = 0.85;
  float metalnessFactor = 0.0;
  float surfaceShade = 1.0;
  vec3 paneTilt = vec3(0.0);
  float style = vLook.x;
  float seed = vLook.y;
  vec3 cladding = mix(vec3(0.80, 0.82, 0.85), vec3(0.10, 0.13, 0.17), vLook.z);

  if (vWorldNormal.y > 0.5) {
    // Roof: pale membrane with seams, soft staining and a darker drained border.
    vec2 p = vWorld.xz;
    float stain = texture2D(noiseMap, p * 0.021 + seed).r;
    float fine = texture2D(noiseMap, p * 0.23).g;
    vec2 w = fwidth(p) / 3.0;
    float seams = max(pulse(p.x / 3.0, 0.010, w.x), pulse(p.y / 3.0 + 0.4, 0.010, w.y));
    float slab = hash21(floor(vec2(p.x / 3.0, p.y / 3.0 + 0.4)) + seed);
    diffuseColor.rgb = mix(vec3(0.70, 0.72, 0.74), vec3(0.83, 0.84, 0.85), stain) * (0.94 + 0.1 * fine);
    diffuseColor.rgb *= 1.0 - 0.05 * slab;
    diffuseColor.rgb *= 1.0 - 0.45 * seams;
    if (vLook.w < 0.5) {
      vec2 edge = min(vLocal.xz, vSize.xz - vLocal.xz);
      float rim = min(edge.x, edge.y);
      diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.5, 0.75, rim)) * mix(1.0, 0.86, step(0.5, hash21(floor(p / 7.0) + seed)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86), 1.0 - smoothstep(0.4, 0.5, rim));
    }
    roughnessFactor = 0.86 - 0.2 * stain;
  } else {
    bool alongZ = abs(vWorldNormal.x) > 0.5;
    float u = alongZ ? vLocal.z : vLocal.x;
    float width = alongZ ? vSize.z : vSize.x;
    float v = vSize.y - vLocal.y; // measured down from the roofline
    float wu = fwidth(u), wv = fwidth(v);
    float margin = 0.7;
    float inner = max(width - margin * 2.0, 1.0);
    float floorHeight = 3.5, bay = 1.6, rowDuty = 0.55, colDuty = 0.94;
    if (style < 0.5) { floorHeight = 3.4; bay = 1.55; rowDuty = 0.50; colDuty = 0.95; }
    else if (style < 1.5) { floorHeight = 3.3; bay = 2.3; rowDuty = 0.50; colDuty = 0.62; }
    else if (style < 2.5) { floorHeight = 3.7; bay = 1.5; rowDuty = 0.965; colDuty = 0.955; }
    else if (style < 3.5) { floorHeight = 3.6; bay = 0.95; rowDuty = 0.86; colDuty = 0.74; }
    else { floorHeight = 3.0; bay = 4.0; rowDuty = 0.985; colDuty = 0.99; }
    bay = inner / max(floor(inner / bay), 1.0); // whole bays, so corners come out even

    float row = (v - 1.5) / floorHeight;
    float col = (u - margin) / bay;
    float rowCover = pulse(row, rowDuty, wv / floorHeight);
    float colCover = pulse(col, colDuty, wu / bay);
    float inside = smoothstep(0.0, 0.05, u - margin) * smoothstep(0.0, 0.05, width - margin - u) * smoothstep(1.45, 1.5, v);
    float pane = rowCover * colCover * inside;
    float near = 1.0 - smoothstep(0.25, 0.9, max(wv / floorHeight, wu / bay));
    vec2 cell = vec2(floor(row), floor(col)) + seed * 91.0;

    float weather = texture2D(noiseMap, vec2(u, v) * 0.035 + seed).r;
    vec3 wall = cladding * (0.88 + 0.18 * weather);
    // A few city blocks carry warm bands below the roofline. Red stays reserved for the route.
    if (vLook.w < 0.5 && fract(seed * 13.7) > 0.8) {
      float band = step(abs(row - 0.77 - floor(fract(seed * 5.3) * 3.0)), 0.25);
      wall = mix(wall, vec3(0.86, 0.34, 0.03), band);
    }

    if (style > 3.5) {
      // Panel cladding: large plates with fine joints.
      diffuseColor.rgb = wall * mix(0.62, 1.0, pane) * (1.0 + 0.05 * (hash21(cell) - 0.5) * near);
      roughnessFactor = 0.7;
    } else {
      float lit = hash21(cell + 3.7);
      vec3 glassTint = mix(vec3(0.20, 0.34, 0.50), vec3(0.32, 0.46, 0.60), fract(seed * 7.3));
      if (style > 2.5) glassTint *= 0.6;
      glassTint *= mix(1.0, 0.72 + 0.55 * lit, near);
      // Blinds drawn in a few windows; a shadow under each lintel gives depth.
      float blind = step(0.86, hash21(cell + 9.1)) * near * step(style, 1.5);
      float lintel = near * (1.0 - smoothstep(0.0, 0.16, fract(row)));
      vec3 glassColor = mix(glassTint, vec3(0.62, 0.68, 0.74), blind * 0.7) * (1.0 - 0.6 * lintel);
      diffuseColor.rgb = mix(wall, glassColor, pane);
      metalnessFactor = 0.88 * pane * (1.0 - blind * 0.8);
      roughnessFactor = mix(0.8, 0.09, pane);
      paneTilt = (vec3(hash21(cell), hash21(cell + 1.3), hash21(cell + 2.9)) - 0.5) * 0.035 * pane * near;
    }
    // Light thins out towards the street.
    surfaceShade = mix(0.42, 1.0, smoothstep(-100.0, -15.0, vWorld.y));
    diffuseColor.rgb *= mix(0.7, 1.0, smoothstep(-100.0, -30.0, vWorld.y));
  }
`;

/** One material for every building, near or far; the facade is drawn in the shader. */
export function createFacadeMaterial(shared: WorldUniforms): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${VERTEX_PARS}\nattribute vec4 look;\nvarying vec3 vLocal;\nflat varying vec3 vSize;\nflat varying vec4 vLook;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${VERTEX_BODY}
        vSize = vec3(instanceMatrix[0][0], instanceMatrix[1][1], instanceMatrix[2][2]);
        vLocal = (position + 0.5) * vSize;
        vLook = look;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SURFACE_PARS}\n${FACADE_PARS}`)
      .replace('#include <color_fragment>', FACADE_SURFACE)
      .replace('#include <roughnessmap_fragment>', '')
      .replace('#include <metalnessmap_fragment>', '')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + mat3(viewMatrix) * paneTilt);')
      .replace('#include <lights_fragment_end>', APPLY_SHADE);
  };
  return material;
}

/** Small tiling value-noise texture; two different octave mixes in R and G. */
export function createNoiseTexture(): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const lattice = Float32Array.from({ length: size * size }, (_, i) => {
    const v = Math.sin(i * 91.345 + 47.853) * 47453.5453;
    return v - Math.floor(v);
  });
  const sample = (x: number, y: number, cells: number, salt: number) => {
    const fx = (x / size) * cells;
    const fy = (y / size) * cells;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const sx = fx - ix;
    const sy = fy - iy;
    const at = (a: number, b: number) => lattice[(((b % cells) * 57 + salt) % size) * size + (((a % cells) * 31 + salt * 3) % size)];
    const ux = sx * sx * (3 - 2 * sx);
    const uy = sy * sy * (3 - 2 * sy);
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * ux;
    const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * ux;
    return top + (bottom - top) * uy;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let amp = 0.5;
      for (let o = 0; o < 5; o++) {
        r += amp * sample(x, y, 4 << o, o * 17 + 1);
        g += amp * sample(x, y, Math.min(128, 16 << o), o * 23 + 5);
        amp *= 0.5;
      }
      const i = (y * size + x) * 4;
      data[i] = Math.min(255, r * 262);
      data[i + 1] = Math.min(255, g * 262);
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
