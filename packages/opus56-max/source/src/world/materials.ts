import {
  CustomBlending,
  DataTexture,
  DoubleSide,
  DstColorFactor,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  ZeroFactor,
  type Material,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { createRandom } from '../core/math.ts';
import { SKY_GLSL } from './atmosphere.ts';
import type { ContactShade } from './LevelKit.ts';

/**
 * Tiling noise for wear and dirt. R fine grain, G blotches, B vertical
 * streaks, A broad stains.
 */
function createDetailMap(): DataTexture {
  const size = 256;
  const random = createRandom(4021);
  const lattice = (period: number): Float32Array => {
    const values = new Float32Array(period * period);
    for (let i = 0; i < values.length; i++) values[i] = random();
    return values;
  };
  const sample = (values: Float32Array, period: number, u: number, v: number): number => {
    const x = u * period;
    const y = v * period;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const at = (ix: number, iy: number): number =>
      values[(iy % period) * period + (ix % period)] ?? 0;
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
    const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
    return top + (bottom - top) * sy;
  };
  const layered = (periods: readonly number[]): ((u: number, v: number) => number) => {
    const layers = periods.map((period) => ({ period, values: lattice(period) }));
    return (u, v) => {
      let sum = 0;
      let weight = 1;
      let total = 0;
      for (const { period, values } of layers) {
        sum += weight * sample(values, period, u, v);
        total += weight;
        weight *= 0.55;
      }
      return sum / total;
    };
  };
  const grain = layered([128, 64]);
  const blotch = layered([8, 16, 32, 64]);
  const stain = layered([3, 6, 12, 24, 48]);
  const streakLayers = [64, 32].map((period) => ({ period, values: lattice(period) }));

  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let streak = 0;
      for (const { period, values } of streakLayers) {
        const column = Math.floor(u * period);
        const next = (column + 1) % period;
        const f = u * period - column;
        const row = Math.floor(v * 4);
        const g = v * 4 - row;
        const at = (c: number, r: number): number => values[((r % 4) + 4) * period + c] ?? 0;
        const a = at(column, row) + (at(next, row) - at(column, row)) * f;
        const b = at(column, row + 1) + (at(next, row + 1) - at(column, row + 1)) * f;
        streak += (a + (b - a) * g * g * (3 - 2 * g)) / streakLayers.length;
      }
      const i = (y * size + x) * 4;
      data[i] = grain(u, v) * 255;
      data[i + 1] = blotch(u, v) * 255;
      data[i + 2] = streak * 255;
      data[i + 3] = stain(u, v) * 255;
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

const STRIPES_GLSL = /* glsl */ `
  /**
   * How much of a pixel is covered by stripes from 'a' to 'b' that repeat
   * every 'period'. Exact at any distance, so nothing shimmers.
   */
  float stripes(float x, float period, float a, float b, float blur) {
    float lo = (x - 0.5 * blur) / period;
    float hi = (x + 0.5 * blur) / period;
    float covered =
      (floor(hi) - floor(lo)) * (b - a) +
      clamp(fract(hi) * period - a, 0.0, b - a) -
      clamp(fract(lo) * period - a, 0.0, b - a);
    return clamp(covered / max(blur, 1e-4), 0.0, 1.0);
  }
  float hash21(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
`;

const PAINT_VERTEX_PARS = /* glsl */ `
  attribute vec4 surface;
  varying vec2 vPlane;
  varying float vLift;
  flat varying vec3 vTraits;
`;

const PAINT_VERTEX = /* glsl */ `
  vPlane = uv;
  vLift = surface.y;
  vTraits = surface.xzw;
`;

const PAINT_FRAGMENT_PARS = /* glsl */ `
  uniform sampler2D detailMap;
  varying vec2 vPlane;
  varying float vLift;
  flat varying vec3 vTraits;
  ${STRIPES_GLSL}
`;

const PAINT_ALBEDO = /* glsl */ `
  float glassy = 0.0;
  {
    vec2 p = vPlane;
    vec2 blur = fwidth(p) + 1e-4;
    vec4 broad = texture2D(detailMap, p * 0.021);
    vec4 middle = texture2D(detailMap, p * 0.137);
    vec4 close = texture2D(detailMap, p * 0.83);
    int finish = int(vTraits.x + 0.5);
    float wear = (close.r - 0.5) * 0.05 + smoothstep(0.46, 0.8, middle.g) * 0.045;

    if (finish == 1) {
      // Roof membrane: welded sheets, faded stains, the odd repair.
      vec2 sheet = vec2(p.x / 2.4, p.y / 11.0);
      sheet.y += floor(sheet.x) * 0.37;
      float seam = max(
        stripes(p.x, 2.4, 0.0, 0.03, blur.x),
        stripes(sheet.y * 11.0, 11.0, 0.0, 0.03, blur.y));
      float along = min(fract(sheet.x), 1.0 - fract(sheet.x)) * 2.4;
      wear += 0.05 * exp(-along * 7.0) + smoothstep(0.47, 0.75, broad.a) * 0.13;
      wear += smoothstep(0.62, 0.8, middle.a) * 0.06;
      wear += (hash21(floor(sheet)) - 0.5) * 0.035;
      // Scuffs where two unrelated noises agree, so no pattern can be spotted.
      float scuff = smoothstep(0.52, 0.72, texture2D(detailMap, p * 0.31).g) *
        smoothstep(0.5, 0.7, texture2D(detailMap, p.yx * 0.173 + 0.31).g);
      wear += scuff * 0.1 * (1.0 - smoothstep(0.02, 0.12, blur.x));
      diffuseColor.rgb *= 1.0 - seam * 0.26;
    } else if (finish == 2) {
      // Cast panels with shadow joints and formwork holes.
      vec2 joints = vec2(stripes(p.x, 3.0, 0.0, 0.028, blur.x), stripes(p.y, 2.4, 0.0, 0.028, blur.y));
      vec2 cell = vec2(fract(p.x / 3.0) * 3.0, fract(p.y / 2.4) * 2.4);
      vec2 corner = min(cell, vec2(3.0, 2.4) - cell) - vec2(0.55, 0.5);
      float hole = (1.0 - smoothstep(0.022, 0.03 + blur.x, length(corner))) * (1.0 - smoothstep(0.01, 0.05, blur.x));
      wear += smoothstep(0.5, 0.95, texture2D(detailMap, vec2(p.x * 0.31, p.y * 0.05)).b) * 0.07;
      wear += (hash21(floor(vec2(p.x / 3.0, p.y / 2.4))) - 0.5) * 0.045;
      diffuseColor.rgb *= 1.0 - max(max(joints.x, joints.y) * 0.42, hole * 0.5);
    } else if (finish == 3) {
      // Folded sheet metal.
      diffuseColor.rgb *= 1.0 - 0.22 * stripes(p.x, 1.15, 0.0, 0.014, blur.x);
      wear += (middle.b - 0.5) * 0.06;
    } else if (finish == 4) {
      // Louvre blades: a bright lip over a dark gap.
      float slat = fract(p.y / 0.125);
      float shape = mix(0.26, 1.0, smoothstep(0.12, 0.62, slat)) - 0.25 * smoothstep(0.9, 1.0, slat);
      diffuseColor.rgb *= mix(shape, 0.68, smoothstep(0.25, 0.9, blur.y / 0.125));
    } else if (finish == 5) {
      // Open grating.
      float bars = max(stripes(p.x, 0.11, 0.0, 0.03, blur.x), stripes(p.y, 0.045, 0.0, 0.014, blur.y));
      diffuseColor.rgb *= mix(0.2, 1.0, bars);
    } else if (finish == 6) {
      // Walkway slabs.
      vec2 slab = floor(p / 0.85);
      float joint = max(stripes(p.x, 0.85, 0.0, 0.026, blur.x), stripes(p.y, 0.85, 0.0, 0.026, blur.y));
      wear += (hash21(slab) - 0.5) * 0.12 * (1.0 - smoothstep(0.2, 0.8, blur.y));
      diffuseColor.rgb *= 1.0 - joint * 0.4;
    } else if (finish == 7) {
      // Glazing bars over dark glass.
      float bars = max(stripes(p.x, 0.8, 0.0, 0.07, blur.x), stripes(p.y, 0.68, 0.0, 0.07, blur.y));
      glassy = 1.0 - bars;
      diffuseColor.rgb = mix(vec3(0.8, 0.85, 0.88), diffuseColor.rgb, glassy);
    }
    diffuseColor.rgb *= 1.0 - wear;
  }
`;

/** Red route pieces glow a little, more so as the player closes in. */
const PAINT_EMISSIVE = /* glsl */ `
  #ifdef USE_FOG
    totalEmissiveRadiance += diffuseColor.rgb * vTraits.z *
      mix(0.2, 0.42, 1.0 - smoothstep(6.0, 48.0, length(vEyeOffset)));
    clearAir = 0.6 * vTraits.z;
  #endif
`;

const PAINT_SHADE = /* glsl */ `
  {
    // Things darken towards the floor they stand on, and in the deep streets.
    float grounded = mix(0.5, 1.0, smoothstep(0.0, 1.2, abs(vLift)));
    #ifdef USE_FOG
      grounded *= mix(0.42, 1.0, smoothstep(-105.0, -30.0, cameraPosition.y + vEyeOffset.y));
    #endif
    reflectedLight.indirectDiffuse *= grounded;
    reflectedLight.directDiffuse *= mix(1.0, grounded, 0.3);
    // Sun and sky mirrored in red look pink, and the route has to stay red.
    reflectedLight.directSpecular *= 1.0 - 0.8 * vTraits.z;
    reflectedLight.indirectSpecular *= 1.0 - 0.7 * vTraits.z;
  }
`;

function injectAfter(source: string, chunk: string, code: string): string {
  const marker = `#include <${chunk}>`;
  if (!source.includes(marker)) throw new Error(`Shader chunk ${chunk} not found`);
  return source.replace(marker, `${marker}\n${code}`);
}

/**
 * The hemisphere light already stands in for the sky's soft light on every
 * material, so reflective ones take only their mirror image from the sky map.
 */
function withoutSkyDiffuse(source: string): string {
  const marker = '#include <lights_fragment_maps>';
  if (!source.includes(marker)) throw new Error('Shader chunk lights_fragment_maps not found');
  return source.replace(marker, `vec3 softLight = irradiance;\n${marker}\nirradiance = softLight;`);
}

function applyPaint(material: MeshLambertMaterial | MeshStandardMaterial, detailMap: Texture): void {
  const polished = material instanceof MeshStandardMaterial;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms['detailMap'] = { value: detailMap };
    shader.vertexShader = injectAfter(shader.vertexShader, 'common', PAINT_VERTEX_PARS);
    shader.vertexShader = injectAfter(shader.vertexShader, 'begin_vertex', PAINT_VERTEX);
    let fragment = injectAfter(shader.fragmentShader, 'common', PAINT_FRAGMENT_PARS);
    fragment = injectAfter(fragment, 'color_fragment', PAINT_ALBEDO);
    fragment = injectAfter(fragment, 'emissivemap_fragment', PAINT_EMISSIVE);
    fragment = injectAfter(fragment, 'aomap_fragment', PAINT_SHADE);
    if (polished) {
      fragment = withoutSkyDiffuse(fragment);
      fragment = injectAfter(
        fragment,
        'roughnessmap_fragment',
        'roughnessFactor = mix(0.85, 0.2, vTraits.y) + (texture2D(detailMap, vPlane * 0.4).g - 0.5) * 0.16; roughnessFactor = mix(roughnessFactor, 0.06, glassy);',
      );
      fragment = injectAfter(
        fragment,
        'metalnessmap_fragment',
        'metalnessFactor = vTraits.x > 2.5 && vTraits.x < 3.5 ? 0.3 * (1.0 - vTraits.z) : 0.72 * glassy;',
      );
    }
    shader.fragmentShader = fragment;
  };
  material.customProgramCacheKey = () => (polished ? 'paint-polished' : 'paint-matte');
}

const FACADE_VERTEX_PARS = /* glsl */ `
  attribute vec4 span;
  attribute vec4 facade;
  attribute vec3 wallColor;
  attribute vec3 glassColor;
  varying vec4 vSpan;
  flat varying vec4 vFacade;
  flat varying vec3 vWall;
  flat varying vec3 vGlass;
  varying vec3 vAcross;
`;

const FACADE_VERTEX = /* glsl */ `
  vSpan = span;
  vFacade = facade;
  vWall = wallColor;
  vGlass = glassColor;
  vAcross = normalize(cross(vec3(0.0, 1.0, 0.0), normal));
`;

const FACADE_FRAGMENT_PARS = /* glsl */ `
  uniform sampler2D detailMap;
  varying vec4 vSpan;
  flat varying vec4 vFacade;
  flat varying vec3 vWall;
  flat varying vec3 vGlass;
  varying vec3 vAcross;
  ${STRIPES_GLSL}
`;

const FACADE_ALBEDO = /* glsl */ `
  float pane = 0.0;
  float blind = 0.0;
  float revealShade = 1.0;
  vec2 paneRandom = vec2(0.5);
  float nearby = 0.0;
  {
    vec2 size = vSpan.zw;
    vec2 blur = fwidth(vSpan.xy) + 1e-4;
    vec2 p = clamp(vSpan.xy, vec2(0.0), size);
    int pattern = int(vFacade.x + 0.5);
    float storey = vFacade.y;
    float bay = vFacade.z;
    float seed = vFacade.w;

    // Bays are centred on the wall, leaving equal margins at the corners.
    float margin = pattern == 2 ? 0.12 : 0.85;
    float bays = max(1.0, floor((size.x - 2.0 * margin) / bay));
    float u = p.x - 0.5 * (size.x - bays * bay);
    float y = p.y - 0.35;
    float inside = smoothstep(-blur.x, blur.x, u) * (1.0 - smoothstep(bays * bay - blur.x, bays * bay + blur.x, u));
    inside *= smoothstep(-blur.y, blur.y, y);

    // Window rectangle within one bay and storey: x from/to, y from/to.
    vec4 hole = vec4(0.0);
    float mullion = 0.0;
    if (pattern == 0) { hole = vec4(0.0, bay, 0.62, 2.5); mullion = 0.045; }
    else if (pattern == 1) { hole = vec4(0.62, bay - 0.62, 0.7, 2.45); mullion = 0.0; }
    else if (pattern == 2) { hole = vec4(0.0, bay, 0.0, storey); mullion = 0.035; }
    else if (pattern == 3) { hole = vec4(0.24, bay - 0.24, 0.3, storey - 0.18); mullion = 0.0; }

    float across = pattern == 0 || pattern == 2 ? 1.0 : stripes(u, bay, hole.x, hole.y, blur.x);
    float down = stripes(y, storey, hole.z, hole.w, blur.y);
    if (pattern == 2) down = 1.0;
    pane = pattern == 4 ? 0.0 : across * down * inside;

    vec2 cell = vec2(floor(u / bay), floor(y / storey));
    nearby = 1.0 - smoothstep(0.18, 0.7, max(blur.x / bay, blur.y / storey));
    paneRandom = vec2(hash21(cell + seed * 17.0), hash21(cell * 1.7 + seed * 31.0 + 5.0));

    // Frames: vertical mullions, and slab edges on the glass towers.
    float frame = 0.0;
    if (mullion > 0.0) frame = stripes(u + mullion, bay, 0.0, mullion * 2.0, blur.x) * inside * down;
    if (pattern == 2) {
      float slab = stripes(y, storey, 0.0, 0.09, blur.y);
      float spandrel = stripes(y, storey, storey - 0.95, storey, blur.y);
      frame = max(frame, slab * inside);
      revealShade *= 1.0 - 0.34 * spandrel;
      blind = 0.25 * spandrel;
    } else if (pattern != 4) {
      // The lintel throws a shadow across the top of every opening.
      float lintel = stripes(y, storey, hole.z, hole.z + 0.42, blur.y);
      revealShade *= 1.0 - 0.55 * lintel;
      float edge = across * inside * (stripes(y, storey, hole.w - 0.07, hole.w, blur.y) + stripes(y, storey, hole.z, hole.z + 0.05, blur.y));
      frame = max(frame, edge);
      if (pattern == 1 || pattern == 3) {
        float jamb = stripes(u, bay, hole.x, hole.x + 0.06, blur.x) + stripes(u, bay, hole.y - 0.06, hole.y, blur.x);
        float centre = pattern == 1 ? stripes(u, bay, bay * 0.5 - 0.03, bay * 0.5 + 0.03, blur.x) : 0.0;
        frame = max(frame, (jamb + centre) * down * inside);
      }
    }

    // Some blinds are drawn, each to its own height.
    float share = pattern == 2 ? 0.1 : 0.34;
    float drawn = step(1.0 - share, paneRandom.x) * nearby + share * 0.8 * (1.0 - nearby);
    float height = hole.z + (hole.w - hole.z) * mix(0.25, 1.0, paneRandom.y);
    float inStorey = fract(y / storey) * storey;
    blind = max(blind, drawn * mix(0.5, 1.0 - smoothstep(height - 0.02, height + 0.02, inStorey), nearby) * 0.62);

    vec4 stain = texture2D(detailMap, vec2(p.x * 0.09, p.y * 0.012));
    vec3 wall = vWall * (1.0 - 0.10 * stain.b - 0.05 * smoothstep(0.5, 0.8, texture2D(detailMap, p * 0.05).g));
    if (pattern == 4) {
      // Plain cast concrete: big panels, so a wall run has clean ground.
      float joint = max(stripes(p.x, 4.2, 0.0, 0.035, blur.x), stripes(p.y - 0.1, 3.1, 0.0, 0.035, blur.y));
      wall *= 1.0 - 0.34 * joint;
      wall *= 1.0 + (hash21(floor(vec2(p.x / 4.2, (p.y - 0.1) / 3.1)) + seed) - 0.5) * 0.05;
    } else if (pattern != 2) {
      wall *= 1.0 - 0.22 * stripes(y, storey, 0.0, 0.035, blur.y);
      float sill = across * inside * stripes(y, storey, hole.w, hole.w + 0.09, blur.y);
      wall = mix(wall, vec3(0.92), sill * 0.6);
      wall *= 1.0 - 0.2 * across * inside * stripes(y, storey, hole.w + 0.09, hole.w + 0.32, blur.y);
    }
    if (pattern == 3) {
      // Fins: light leading edge, shaded return.
      wall *= 1.0 - 0.3 * stripes(u, bay, 0.13, 0.24, blur.x) * inside;
    }

    frame = clamp(frame, 0.0, 1.0);
    vec3 frameColor = pattern == 2 ? vec3(0.62, 0.7, 0.76) : vec3(0.12, 0.17, 0.22);
    if (pattern == 0) frameColor = vec3(0.3, 0.38, 0.45);
    float tint = pattern == 2 ? 0.1 : 0.22;
    vec3 glass = vGlass * (1.0 + (paneRandom.y - 0.5) * 2.0 * tint * nearby);
    pane *= 1.0 - frame;
    float opening = clamp(pane + frame, 0.0, 1.0);
    vec3 fill = mix(glass, vec3(0.66, 0.72, 0.76), blind);
    diffuseColor.rgb = mix(wall, mix(fill, frameColor, frame), opening);
    diffuseColor.rgb *= mix(1.0, revealShade, opening);
  }
`;

const FACADE_NORMAL = /* glsl */ `
  {
    // No pane hangs perfectly true, which is what breaks up reflections.
    vec2 tilt = (paneRandom - 0.5) * 0.03 * pane * nearby;
    vec3 across = normalize((viewMatrix * vec4(vAcross, 0.0)).xyz);
    vec3 upward = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    normal = normalize(normal + across * tilt.x + upward * tilt.y);
  }
`;

const FACADE_SHADE = /* glsl */ `
  {
    float depth = 1.0;
    #ifdef USE_FOG
      depth = smoothstep(-122.0, -14.0, cameraPosition.y + vEyeOffset.y);
    #endif
    // Pixels on an edge are sampled a little outside the wall, hence the max().
    float eaves = 1.0 - 0.38 * exp(-max(vSpan.y, 0.0) * 2.2);
    reflectedLight.indirectDiffuse *= mix(0.34, 1.0, depth) * eaves;
    reflectedLight.indirectSpecular *= mix(0.22, 1.0, depth) * mix(1.0, revealShade, 0.85);
    reflectedLight.directDiffuse *= mix(1.0, revealShade, pane * 0.6);
  }
`;

function applyFacade(material: MeshStandardMaterial, detailMap: Texture): void {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms['detailMap'] = { value: detailMap };
    shader.vertexShader = injectAfter(shader.vertexShader, 'common', FACADE_VERTEX_PARS);
    shader.vertexShader = injectAfter(shader.vertexShader, 'begin_vertex', FACADE_VERTEX);
    let fragment = injectAfter(shader.fragmentShader, 'common', FACADE_FRAGMENT_PARS);
    fragment = injectAfter(fragment, 'color_fragment', FACADE_ALBEDO);
    fragment = injectAfter(
      fragment,
      'roughnessmap_fragment',
      'roughnessFactor = mix(0.86, mix(0.07, 0.4, blind), pane);',
    );
    fragment = injectAfter(
      fragment,
      'metalnessmap_fragment',
      'metalnessFactor = pane * mix(0.86, 0.35, blind);',
    );
    fragment = withoutSkyDiffuse(fragment);
    fragment = injectAfter(fragment, 'normal_fragment_maps', FACADE_NORMAL);
    fragment = injectAfter(fragment, 'aomap_fragment', FACADE_SHADE);
    shader.fragmentShader = fragment;
  };
  material.customProgramCacheKey = () => 'facade';
}

export interface WorldMaterials {
  /** Roofs, walls and other dry surfaces. */
  matte: MeshLambertMaterial;
  /** Metal, enamel and glazing, which pick up reflections. */
  gloss: MeshStandardMaterial;
  /** Flat paint that lies on another surface. */
  decal: MeshLambertMaterial;
  facade: MeshStandardMaterial;
  detailMap: Texture;
}

export function createWorldMaterials(): WorldMaterials {
  const detailMap = createDetailMap();
  const matte = new MeshLambertMaterial({ vertexColors: true });
  const gloss = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide });
  const decal = new MeshLambertMaterial({
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetFactor: -1.5,
    polygonOffsetUnits: -3,
  });
  const facade = new MeshStandardMaterial({ color: 0xffffff });
  applyPaint(matte, detailMap);
  applyPaint(gloss, detailMap);
  applyPaint(decal, detailMap);
  applyFacade(facade, detailMap);
  return { matte, gloss, decal, facade, detailMap };
}

/**
 * Soft shade where objects meet a floor. One instanced quad per object, drawn
 * as a multiply over the lit surface, does the work of ambient occlusion for
 * a tiny fraction of the cost.
 */
export function createContactShades(shades: readonly ContactShade[]): Mesh {
  const plane = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.getAttribute('position'));
  const place = new Float32Array(shades.length * 4);
  const shape = new Float32Array(shades.length * 4);
  shades.forEach((shade, i) => {
    place.set([shade.x, shade.y + 0.02, shade.z, shade.yaw], i * 4);
    shape.set([shade.halfWidth, shade.halfDepth, shade.spread, shade.strength], i * 4);
  });
  geometry.setAttribute('place', new InstancedBufferAttribute(place, 4));
  geometry.setAttribute('shape', new InstancedBufferAttribute(shape, 4));
  geometry.instanceCount = shades.length;

  const material = new ShaderMaterial({
    uniforms: UniformsUtils.merge([UniformsLib.fog]),
    fog: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2.5,
    polygonOffsetUnits: -6,
    blending: CustomBlending,
    blendSrc: DstColorFactor,
    blendDst: ZeroFactor,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute vec4 place;
      attribute vec4 shape;
      varying vec2 vAt;
      flat varying vec4 vShape;
      varying vec3 vEyeOffset;
      void main() {
        vShape = shape;
        vAt = position.xz * (shape.xy + shape.z);
        float c = cos(place.w);
        float s = sin(place.w);
        vec3 world = place.xyz + vec3(vAt.x * c + vAt.y * s, 0.0, -vAt.x * s + vAt.y * c);
        vEyeOffset = world - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      flat varying vec4 vShape;
      varying vec3 vEyeOffset;
      ${SKY_GLSL}
      void main() {
        vec2 q = abs(vAt) - vShape.xy;
        float away = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
        float fade = 1.0 - clamp(away / vShape.z, 0.0, 1.0);
        float shade = vShape.w * fade * fade * (0.6 + 0.4 * fade);
        shade *= 1.0 - hazeAmount(length(vEyeOffset), cameraPosition.y + vEyeOffset.y);
        gl_FragColor = vec4(mix(vec3(1.0), vec3(0.20, 0.29, 0.42), shade), 1.0);
      }
    `,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'contact shades';
  mesh.frustumCulled = false;
  mesh.renderOrder = 110;
  return mesh;
}

export function disposeMaterials(materials: WorldMaterials): void {
  const list: Material[] = [materials.matte, materials.gloss, materials.decal, materials.facade];
  for (const material of list) material.dispose();
  materials.detailMap.dispose();
}
