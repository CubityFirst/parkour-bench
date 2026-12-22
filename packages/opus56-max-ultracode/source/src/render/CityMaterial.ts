import * as THREE from 'three';
import { Pattern } from '../world/Kit';
import { ATMOSPHERE_GLSL, atmosphereUniforms } from './atmosphere';
import { FAR_SHADOW_GLSL, farShadowUniforms } from './SunShadows';

/**
 * The one material used by every static surface.
 *
 * Geometry from `world/Kit.ts` carries, per vertex, a colour, a pattern number
 * with its measurements, and coordinates in metres. The shader draws windows,
 * roofing seams, louvres and so on from those, which keeps the city to a few
 * draw calls and no image files. All repeating detail is filtered analytically,
 * so it stays calm and free of shimmer into the distance.
 */

const VERTEX_DECLARATIONS = /* glsl */ `
attribute vec4 aSurface;
attribute vec2 aFace;
varying vec2 vMetres;
varying vec3 vWorld;
flat varying vec4 vSurface;
flat varying vec2 vFace;
flat varying vec3 vFaceNormal;
`;

const VERTEX_MAIN = /* glsl */ `
vMetres = uv;
vSurface = aSurface;
vFace = aFace;
vec4 cityWorld = vec4(transformed, 1.0);
vec3 cityNormal = objectNormal;
#ifdef USE_INSTANCING
  cityWorld = instanceMatrix * cityWorld;
  cityNormal = mat3(instanceMatrix) * cityNormal;
#endif
vWorld = (modelMatrix * cityWorld).xyz;
vFaceNormal = normalize(mat3(modelMatrix) * cityNormal);
`;

const FRAGMENT_DECLARATIONS = /* glsl */ `
varying vec2 vMetres;
varying vec3 vWorld;
flat varying vec4 vSurface;
flat varying vec2 vFace;
flat varying vec3 vFaceNormal;
uniform sampler2D uNoise;
${ATMOSPHERE_GLSL}

float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

/**
 * Share of the pixel covered by a repeating bar that is on between lo and hi of
 * each period. This is the exact average, so bars fade to grey instead of
 * flickering once they get thinner than a pixel.
 */
float bars(float x, float lo, float hi) {
  float w = max(fwidth(x), 1e-4);
  float a = x - 0.5 * w;
  float b = x + 0.5 * w;
  float on = hi - lo;
  float ia = floor(a) * on + clamp(fract(a) - lo, 0.0, on);
  float ib = floor(b) * on + clamp(fract(b) - lo, 0.0, on);
  return clamp((ib - ia) / w, 0.0, 1.0);
}

/** A line of the given width centred on every multiple of the period. */
float lines(float x, float period, float width) {
  float half_ = 0.5 * width / period;
  return bars(x / period + 0.5, 0.5 - half_, 0.5 + half_);
}

/** Soft-edged step that is always about a pixel wide. */
float edge(float x) {
  return clamp(x / max(fwidth(x), 1e-4) + 0.5, 0.0, 1.0);
}

/** What a pane of glass mirrors: sky above, a hazy band of rooftops below. */
vec3 mirrored(vec3 dir) {
  vec3 sky = skyWithClouds(normalize(vec3(dir.x, max(dir.y, 0.012), dir.z)), 2.5);
  float azimuth = atan(dir.z, dir.x);
  float skyline = 0.05 + 0.10 * texture2D(uNoise, vec2(azimuth * 1.9, 0.37)).r + 0.07 * texture2D(uNoise, vec2(azimuth * 6.0, 0.71)).g;
  vec3 city = mix(vec3(0.30, 0.44, 0.58), vec3(0.075, 0.150, 0.250), clamp(-dir.y * 2.2 + 0.15, 0.0, 1.0));
  return mix(city, sky, smoothstep(-0.02, 0.03, dir.y - skyline));
}
`;

/** Works out colour, roughness, relief and glass for the pattern on this face. */
const FRAGMENT_SURFACE = /* glsl */ `
int cityPattern = int(vSurface.x + 0.5);
vec2 m = vMetres;
vec2 pitch = vSurface.yz;
float seed = vSurface.w;
vec3 base = diffuseColor.rgb;
float glass = 0.0;
float cityRough = 0.88;
float relief = 0.0;          // Slope along u, for ribs and joints.
vec3 paneTilt = vec3(0.0);
float glassShade = 1.0;
// Dirt is laid out in world metres, so it runs on across joints between boxes.
vec2 onFace = abs(vFaceNormal.y) > 0.5 ? vWorld.xz : vec2(dot(vWorld.xz, vec2(-vFaceNormal.z, vFaceNormal.x)), vWorld.y);
vec3 grime = texture2D(uNoise, onFace * 0.021).rgb;
vec3 fineGrime = texture2D(uNoise, onFace * 0.17).rgb;
base *= 1.0 - 0.05 * (grime.r - 0.35) - 0.035 * (fineGrime.g - 0.5);

if (cityPattern == ${Pattern.roof}) {
  float row = floor(m.x / pitch.x);
  float seam = lines(m.x, pitch.x, 0.022);
  float weld = bars(m.x / pitch.x, 0.0, 0.05);
  float cross_ = lines(m.y + hash21(vec2(row, seed)) * pitch.y, pitch.y, 0.022);
  float sheet = hash21(vec2(row, floor((m.y + hash21(vec2(row, seed)) * pitch.y) / pitch.y) + seed * 7.0));
  base *= 1.0 - 0.055 * sheet;
  base *= 1.0 - 0.38 * max(seam, cross_) - 0.03 * weld;
  // Here and there a repair: a square of newer membrane welded over the old one.
  vec2 plot = m / vec2(4.3, 5.1);
  vec2 plotId = floor(plot) + seed * 3.0;
  float repair = step(0.70, hash21(plotId + 11.3));
  vec2 patchHalf = 0.28 + 0.42 * vec2(hash21(plotId + 2.7), hash21(plotId + 5.9));
  vec2 patchAt = (fract(plot) - 0.25 - 0.5 * vec2(hash21(plotId + 8.1), hash21(plotId + 4.3))) * vec2(4.3, 5.1);
  vec2 patchEdge = patchHalf - abs(patchAt);
  float patchArea = edge(patchEdge.x) * edge(patchEdge.y) * repair;
  float patchRim = patchArea * (1.0 - edge(patchEdge.x - 0.03) * edge(patchEdge.y - 0.03));
  base *= 1.0 - 0.05 * patchArea - 0.16 * patchRim;
  float stain = smoothstep(0.50, 0.80, grime.g) * 0.13 + smoothstep(0.58, 0.85, fineGrime.r) * 0.07;
  base = mix(base, base * vec3(0.76, 0.81, 0.87), stain * 2.0);
  cityRough = 0.80;
} else if (cityPattern == ${Pattern.ribbon} || cityPattern == ${Pattern.punched} || cityPattern == ${Pattern.curtain}) {
  float bay = m.x / pitch.x;
  float storey = m.y / pitch.y;
  vec2 cell = vec2(floor(bay), floor(storey));
  float chance = hash21(cell + seed * 13.7);
  vec2 inside;
  if (cityPattern == ${Pattern.ribbon}) {
    glass = bars(storey, 0.30, 0.80) * (1.0 - lines(m.x, pitch.x, 0.11));
    float margin = min(1.0, vFace.x * 0.06);
    glass *= edge(m.x - margin) * edge(vFace.x - margin - m.x);
    inside = vec2(fract(bay), (fract(storey) - 0.30) / 0.50);
    base *= 1.0 - 0.10 * lines(m.y - 0.80 * pitch.y, pitch.y, 0.10) - 0.05 * lines(m.x, pitch.x * 2.0, 0.03);
  } else if (cityPattern == ${Pattern.punched}) {
    glass = bars(storey, 0.28, 0.74) * bars(bay, 0.20, 0.80);
    inside = vec2((fract(bay) - 0.20) / 0.60, (fract(storey) - 0.28) / 0.46);
    base *= 1.0 - 0.16 * bars(storey, 0.74, 0.79) * bars(bay, 0.17, 0.83);
    base *= 1.0 - 0.06 * lines(m.y, pitch.y, 0.04);
  } else {
    glass = (1.0 - lines(m.x, pitch.x, 0.07)) * (1.0 - lines(m.y, pitch.y, 0.09));
    float spandrel = bars(storey, 0.80, 1.0);
    inside = vec2(fract(bay), fract(storey));
    glassShade = mix(1.0, 0.70, spandrel);
    // The curtain wall's own colour tints the glass; its frame is pale metal.
    base = mix(vec3(0.62, 0.68, 0.74), base, 0.15);
    vec2 wobble = vec2(hash21(cell + 3.1 + seed), hash21(cell + 7.7 + seed)) - 0.5;
    paneTilt = vec3(wobble.x, wobble.y, wobble.x) * 0.030;
  }
  // Glazing sits back in the wall: the head and one jamb throw a shadow on it.
  float detailFade = 1.0 - smoothstep(0.25, 0.9, fwidth(storey) + fwidth(bay));
  if (cityPattern != ${Pattern.curtain}) {
    float recess = max(1.0 - smoothstep(0.0, 0.32, inside.y), 1.0 - smoothstep(0.0, 0.12, inside.x));
    glassShade *= 1.0 - 0.55 * recess * detailFade;
    // Some rooms have their blinds down.
    float blind = step(0.72, chance) * step(inside.y, 0.35 + 0.6 * fract(chance * 17.0));
    base = mix(base, vec3(0.55, 0.60, 0.64), glass * blind * 0.8 * detailFade);
    glass *= 1.0 - 0.62 * blind * detailFade;
  }
} else if (cityPattern == ${Pattern.ribbed}) {
  float wave = m.x / pitch.x;
  float fade = 1.0 - smoothstep(0.15, 0.5, fwidth(wave));
  relief = 0.55 * sin(wave * 6.2831853) * fade;
  base *= 1.0 - 0.10 * bars(wave, 0.40, 0.60);
  cityRough = 0.55;
} else if (cityPattern == ${Pattern.louver}) {
  float slat = m.y / pitch.x;
  float inset = edge(m.x - 0.09) * edge(vFace.x - 0.09 - m.x) * edge(m.y - 0.09) * edge(vFace.y - 0.09 - m.y);
  // Two or three pixels per slat are too few to stay put as the view moves: even them out before that.
  float gap = mix(bars(slat, 0.0, 0.42), 0.42, smoothstep(0.25, 0.50, fwidth(slat)));
  base *= 1.0 - inset * (0.72 * gap + 0.10);
  cityRough = 0.6;
} else if (cityPattern == ${Pattern.skylight}) {
  float frame = max(lines(m.x, pitch.x, 0.08), lines(m.y, pitch.x, 0.08));
  float rim = 1.0 - edge(m.x - 0.07) * edge(vFace.x - 0.07 - m.x) * edge(m.y - 0.07) * edge(vFace.y - 0.07 - m.y);
  glass = 1.0 - max(frame, rim);
  vec2 cell = floor(m / pitch.x);
  vec2 wobble = vec2(hash21(cell + seed), hash21(cell + 5.0 + seed)) - 0.5;
  paneTilt = vec3(wobble.x, 0.0, wobble.y) * 0.035;
  cityRough = 0.5;
} else if (cityPattern == ${Pattern.chevron}) {
  float alongFace = pitch.y == 0.0 ? -m.y : m.x * pitch.y;
  float acrossFace = pitch.y == 0.0 ? abs(m.x - 0.5 * vFace.x) : abs(m.y - 0.5 * vFace.y);
  float mask = bars((alongFace + acrossFace) / pitch.x, 0.0, 0.52);
  base = mix(vec3(0.90, 0.92, 0.94), base, mask);
  cityRough = 0.62;
} else if (cityPattern == ${Pattern.panel}) {
  vec2 grid = vec2(m.x / pitch.x, m.y / pitch.y);
  float joint = max(lines(m.x, pitch.x, 0.035), lines(m.y, pitch.y, 0.035));
  base *= 1.0 - 0.05 * hash21(floor(grid) + seed);
  base *= 1.0 - 0.42 * joint;
} else if (cityPattern == ${Pattern.parapet}) {
  float fromFoot = vFace.y - m.y;
  base *= 1.0 - 0.30 * lines(m.x, pitch.x, 0.025) * edge(fromFoot - 0.13);
  base *= 1.0 - 0.10 * smoothstep(0.45, 0.10, fromFoot);
  base = mix(vec3(0.085, 0.115, 0.155), base, edge(fromFoot - 0.12));
} else if (cityPattern == ${Pattern.fan}) {
  vec2 p = m - 0.5 * vFace;
  float radius = length(p) / (0.5 * vFace.x);
  float blades = 0.5 + 0.5 * sin(atan(p.y, p.x) * 7.0 + radius * 5.0);
  float rings = bars(radius * 7.0, 0.0, 0.28);
  float well = edge(0.90 - radius) * edge(radius - 0.16);
  float fade = 1.0 - smoothstep(0.02, 0.12, fwidth(radius));
  base = mix(base, mix(vec3(0.030, 0.040, 0.050), vec3(0.10, 0.12, 0.14), blades * fade), well);
  base = mix(base, vec3(0.42, 0.46, 0.50), rings * well * 0.55);
  cityRough = 0.55;
} else if (cityPattern == ${Pattern.street}) {
  // u runs across the road: pavement, kerb, lanes, a double line down the middle.
  float side = min(m.x, vFace.x - m.x);
  float half_ = 0.5 * vFace.x;
  float pavement = 1.0 - edge(side - 3.0);
  base *= 0.90 + 0.20 * fineGrime.b;
  float dashes = lines(m.x - half_, 3.4, 0.16) * bars(m.y / 7.0, 0.0, 0.45) * edge(abs(m.x - half_) - 1.0) * edge(side - 4.4);
  float middle = max(lines(abs(m.x - half_) - 0.22, 1000.0, 0.13), 0.0);
  float ends = min(m.y, vFace.y - m.y);
  float crossing = bars(m.x / 1.1, 0.0, 0.5) * edge(ends - 1.2) * edge(4.6 - ends) * edge(side - 3.4);
  float paint = max(max(dashes, middle) * edge(ends - 6.0), crossing);
  base = mix(base, vec3(0.72, 0.75, 0.78), paint * 0.85);
  base = mix(base, vec3(0.46, 0.49, 0.52) * (1.0 - 0.18 * max(lines(m.x, 1.5, 0.05), lines(m.y, 1.5, 0.05))), pavement);
}

vec3 cityU = dFdx(vWorld) * dFdy(m.y) - dFdy(vWorld) * dFdx(m.y);
cityU = dot(cityU, cityU) > 1e-12 ? normalize(cityU) : vec3(1.0, 0.0, 0.0);
vec3 toEye = normalize(cameraPosition - vWorld);
vec3 paneNormal = normalize(vFaceNormal + paneTilt);
float facing = clamp(dot(toEye, paneNormal), 0.0, 1.0);
float fresnel = 0.10 + 0.90 * pow(1.0 - facing, 4.0);
vec3 glassTint = cityPattern == ${Pattern.curtain} || cityPattern == ${Pattern.skylight}
  ? mix(vec3(0.020, 0.055, 0.100), vec3(0.030, 0.110, 0.190), 0.6)
  : vec3(0.014, 0.028, 0.050);
float mirrorAmount = cityPattern == ${Pattern.curtain} ? 0.42 + 0.58 * fresnel : fresnel;
vec3 glassLight = glass > 0.001 ? (glassTint + mirrored(reflect(-toEye, paneNormal)) * mirrorAmount) * glassShade : vec3(0.0);
diffuseColor.rgb = mix(base, vec3(0.012), glass);
`;

const NOISE_SIZE = 256;

/** Tileable grey noise in three independent channels, for grime and variation. */
function createNoise(): THREE.DataTexture {
  let state = 1234567;
  const next = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const pixels = new Float32Array(NOISE_SIZE * NOISE_SIZE * 3);
  for (let channel = 0; channel < 3; channel++) {
    let weight = 0.5;
    for (let cells = 4; cells <= 128; cells *= 2) {
      const lattice = Float32Array.from({ length: cells * cells }, next);
      const at = (x: number, y: number): number => lattice[(y % cells) * cells + (x % cells)]!;
      for (let y = 0; y < NOISE_SIZE; y++) {
        for (let x = 0; x < NOISE_SIZE; x++) {
          const gx = (x / NOISE_SIZE) * cells;
          const gy = (y / NOISE_SIZE) * cells;
          const ix = Math.floor(gx);
          const iy = Math.floor(gy);
          const sx = (gx - ix) ** 2 * (3 - 2 * (gx - ix));
          const sy = (gy - iy) ** 2 * (3 - 2 * (gy - iy));
          const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
          const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
          const index = (y * NOISE_SIZE + x) * 3 + channel;
          pixels[index] = pixels[index]! + (top + (bottom - top) * sy) * weight;
        }
      }
      weight *= 0.55;
    }
  }
  const bytes = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
  for (let i = 0; i < NOISE_SIZE * NOISE_SIZE; i++) {
    for (let channel = 0; channel < 3; channel++) {
      const value = (pixels[i * 3 + channel]! - 0.25) * 1.9;
      bytes[i * 4 + channel] = Math.round(255 * Math.min(1, Math.max(0, value)));
    }
    bytes[i * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(bytes, NOISE_SIZE, NOISE_SIZE);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createCityMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.9, metalness: 0,
    // Casting from lit faces keeps shadows attached to the foot of thin walls.
    shadowSide: THREE.FrontSide,
  });
  const noise = { value: createNoise() };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, atmosphereUniforms, farShadowUniforms, { uNoise: noise });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_DECLARATIONS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_MAIN}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_DECLARATIONS}`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${FAR_SHADOW_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAGMENT_SURFACE}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(cityRough, 0.12, glass);')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        if (relief != 0.0) normal = normalize(normal + relief * mat3(viewMatrix) * cityU);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glassLight * glass;')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(
        'getDirectionalLightInfo( directionalLight, directLight );',
        `getDirectionalLightInfo( directionalLight, directLight );
        directLight.color *= farShadow(vWorld, vFaceNormal);`,
      ))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // Little sky reaches the bottom of a street.
        reflectedLight.indirectDiffuse *= mix(0.30, 1.0, smoothstep(-94.0, -6.0, vWorld.y));`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = applyHaze(gl_FragColor.rgb, vWorld, cameraPosition);`);
  };
  return material;
}
