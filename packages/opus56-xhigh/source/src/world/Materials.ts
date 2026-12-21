import { DoubleSide, MeshStandardMaterial, Texture, Vector2 } from 'three';
import type { Material, WebGLProgramParametersWithUniforms } from 'three';
import { shared } from './Atmosphere.ts';
import { posterTexture, roofTexture, grimeTexture } from './Textures.ts';

type Shader = WebGLProgramParametersWithUniforms;

/** Adds shared uniforms plus material-specific code to a standard material. */
function extend(material: MeshStandardMaterial, key: string, edit?: (shader: Shader) => void): MeshStandardMaterial {
  material.fog = true;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    edit?.(shader);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

function after(source: string, marker: string, code: string): string {
  if (!source.includes(marker)) throw new Error(`Shader marker not found: ${marker}`);
  return source.replace(marker, `${marker}\n${code}`);
}

/** Passes the batcher's per-vertex extras to the fragment shader. */
function withSurface(shader: Shader): void {
  shader.vertexShader = after(shader.vertexShader, '#include <common>', 'attribute vec2 surf;\nvarying vec2 vSurf;\nvarying vec2 vMetres;');
  shader.vertexShader = after(shader.vertexShader, '#include <begin_vertex>', 'vSurf = surf;\nvMetres = uv;');
  shader.fragmentShader = after(shader.fragmentShader, '#include <common>', 'varying vec2 vSurf;\nvarying vec2 vMetres;');
}

/** Painted metal, plastic and plaster. Roughness and metalness come per vertex. */
function paintMaterial(weathering: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: DoubleSide });
  return extend(material, `paint${weathering}`, (shader) => {
    withSurface(shader);
    let f = shader.fragmentShader;
    f = after(f, '#include <color_fragment>', /* glsl */`
      vec4 grimeA = texture2D(uGrime, vMetres * 0.045);
      vec4 grimeB = texture2D(uGrime, vMetres * vec2(0.21, 0.07));
      float worn = smoothstep(0.42, 0.78, grimeA.r * 0.6 + grimeB.g * 0.5);
      diffuseColor.rgb *= 1.0 - worn * ${weathering.toFixed(3)};
    `);
    f = after(f, '#include <roughnessmap_fragment>', 'roughnessFactor = clamp(vSurf.x + worn * 0.18, 0.04, 1.0);');
    f = after(f, '#include <metalnessmap_fragment>', 'metalnessFactor = vSurf.y;');
    shader.fragmentShader = f;
  });
}

/** Roof covering: membrane sheets with welded seams, patches and rain marks. */
function roofMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
  const map = { value: roofTexture() };
  return extend(material, 'roof', (shader) => {
    shader.uniforms['uRoof'] = map;
    withSurface(shader);
    let f = shader.fragmentShader;
    f = after(f, '#include <common>', /* glsl */`
      uniform sampler2D uRoof;
    `);
    f = after(f, '#include <color_fragment>', /* glsl */`
      vec3 sheet = texture2D(uRoof, vMetres / 8.0).rgb;
      float macro = texture2D(uGrime, vMetres * 0.013).r;
      float stains = smoothstep(0.38, 0.8, macro * 0.75 + texture2D(uGrime, vMetres * 0.061).g * 0.35);
      float tone = sheet.r * (1.0 - 0.34 * sheet.b * (0.35 + stains)) * (1.0 - 0.10 * stains);
      diffuseColor.rgb *= tone;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.95, 0.97, 1.0), stains);
    `);
    f = after(f, '#include <normal_fragment_maps>', /* glsl */`
      float nearby = 1.0 - smoothstep(12.0, 40.0, length(vViewPosition));
      if (nearby > 0.0) {
        // Roofs are level, so the bump can be taken straight in world axes.
        vec2 at = vMetres / 8.0;
        float e = 1.5 / 1024.0;
        float du = texture2D(uRoof, at + vec2(e, 0.0)).g - texture2D(uRoof, at - vec2(e, 0.0)).g;
        float dv = texture2D(uRoof, at + vec2(0.0, e)).g - texture2D(uRoof, at - vec2(0.0, e)).g;
        normal = normalize(mat3(viewMatrix) * vec3(-du * 0.8 * nearby, 1.0, dv * 0.8 * nearby));
      }
    `);
    shader.fragmentShader = f;
  });
}

/**
 * Building walls. Windows, mullions, blinds and panel joints are all computed
 * from the wall coordinates, so one material draws the entire city. Patterns
 * fade to their average before they get small enough to shimmer.
 */
function facadeMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  return extend(material, 'facade', (shader) => {
    withSurface(shader);
    let f = shader.fragmentShader;
    f = after(f, '#include <common>', /* glsl */`
      float hash21(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * 0.1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float edge(float at, float x, float w) { return clamp((x - at) / max(w, 1e-4) + 0.5, 0.0, 1.0); }
      float span(float a, float b, float x, float w) { return edge(a, x, w) - edge(b, x, w); }
    `);
    f = after(f, '#include <color_fragment>', /* glsl */`
      float style = floor(vSurf.x + 0.5);
      float accent = floor(vSurf.y * 0.5) * 0.1;
      // Interpolation leaves tiny errors that a hash would turn into speckle.
      float seed = floor((vSurf.y - 2.0 * floor(vSurf.y * 0.5)) * 256.0 + 0.5) / 256.0;
      vec2 size = vec2(1.5, 3.6);
      vec4 pane = vec4(0.04, 0.96, 0.24, 0.76);
      vec3 frame = diffuseColor.rgb;
      vec3 tone = vec3(0.10, 0.19, 0.28);
      float wobble = 0.010;
      if (style < 0.5) { /* ribbon windows */ }
      else if (style < 1.5) { size = vec2(2.7, 3.5); pane = vec4(0.24, 0.80, 0.22, 0.76); }
      else if (style < 2.5) { size = vec2(1.7, 3.9); pane = vec4(0.035, 0.965, 0.02, 0.98); tone = vec3(0.15, 0.32, 0.46); wobble = 0.022; }
      else if (style < 3.5) { size = vec2(1.35, 3.7); pane = vec4(0.36, 1.0, 0.03, 0.90); tone = vec3(0.12, 0.23, 0.34); }
      else if (style < 4.5) { size = vec2(3.2, 3.2); pane = vec4(2.0, 2.0, 2.0, 2.0); }
      else { size = vec2(2.3, 3.6); pane = vec4(0.07, 0.93, 0.05, 0.95); frame = vec3(0.045, 0.055, 0.068); tone = vec3(0.08, 0.17, 0.26); wobble = 0.016; }

      vec2 p = vec2(vMetres.x + floor(seed * 40.0) * 0.5, -vMetres.y) / size;
      vec2 id = floor(p);
      vec2 q = p - id;
      vec2 w = fwidth(p);
      float blur = max(w.x, w.y);
      float fine = 1.0 - smoothstep(0.35, 1.0, blur);
      float rnd = hash21(id + seed * 91.0);
      float rnd2 = hash21(id * 1.7 + 17.0 + seed * 53.0);

      float cover = max(0.0, pane.y - pane.x) * max(0.0, pane.w - pane.z);
      float pattern = span(pane.x, pane.y, q.x, w.x) * span(pane.z, pane.w, q.y, w.y);
      float glass = mix(cover, clamp(pattern, 0.0, 1.0), fine);

      // The reveal shades the top and sunward side of each pane.
      vec2 inPane = (q - pane.xz) / max(pane.yw - pane.xz, vec2(0.001));
      float reveal = 1.0 - 0.55 * fine * (1.0 - smoothstep(0.0, 0.16, inPane.y));
      float blind = step(0.86, rnd) * step(inPane.y, 0.2 + rnd2 * 0.6) * fine;
      vec3 paneColor = tone * (0.70 + 0.60 * mix(0.5, rnd2, fine)) * reveal;

      // Solid wall: joints, streaks and the occasional painted storey.
      vec3 wall = frame;
      float streak = texture2D(uGrime, vec2(vMetres.x * 0.11, vMetres.y * 0.012 + seed)).g;
      float patchy = texture2D(uGrime, vMetres * 0.021 + seed).r;
      wall *= 1.0 - 0.20 * smoothstep(0.35, 0.8, streak * 0.55 + patchy * 0.5);
      float joint = 1.0 - (1.0 - span(0.006, 0.994, q.x, w.x)) * 0.35 * fine;
      joint *= 1.0 - (1.0 - span(0.008, 0.992, q.y, w.y)) * 0.45 * fine;
      wall *= joint;
      if (accent > 0.0) {
        float bay = hash21(vec2(floor(p.x / 7.0), seed * 77.0));
        float storey = step(0.5, id.y) * step(id.y, 1.5);
        float lowBand = step(5.5 + floor(seed * 4.0), id.y) * step(id.y, 6.5 + floor(seed * 4.0));
        wall = mix(wall, vec3(0.95, 0.27, 0.02), max(storey * step(bay, accent), lowBand * step(1.0 - accent * 0.7, bay)));
      }
      diffuseColor.rgb = mix(wall, paneColor, glass);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.31, 0.35) * reveal, blind * glass);
      float mirror = glass * (1.0 - 0.75 * blind);
    `);
    f = after(f, '#include <roughnessmap_fragment>', 'roughnessFactor = mix(0.85, 0.09 + 0.22 * (1.0 - fine), mirror);');
    f = after(f, '#include <metalnessmap_fragment>', 'metalnessFactor = 0.88 * mirror;');
    // Panes are never perfectly parallel; a small tilt each breaks up reflections.
    f = after(f, '#include <normal_fragment_maps>', /* glsl */`
      normal = normalize(normal + (vec3(rnd, rnd2, fract(rnd * 7.0 + rnd2)) - 0.5) * wobble * 2.0 * mirror * fine);
    `);
    shader.fragmentShader = f;
  });
}

/** Billboards: a printed sheet with visible panel joints. */
function posterMaterial(): MeshStandardMaterial {
  const map = posterTexture();
  return extend(new MeshStandardMaterial({
    map, color: 0xc4c4c4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.22, roughness: 0.7, metalness: 0,
  }), 'poster');
}

export interface StreetGrid {
  /** Distance between street centres and carriageway width. */
  pitch: number;
  width: number;
  /** World offset of the grid. */
  offset: Vector2;
  /** The wide avenue: its two kerb lines along Z. */
  avenue: Vector2;
}

/** The ground far below: carriageways, lane paint, crossings and pavements. */
export function streetMaterial(grid: StreetGrid): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
  return extend(material, 'street', (shader) => {
    shader.uniforms['uGrid'] = { value: [grid.offset.x, grid.offset.y, grid.pitch, grid.width] };
    shader.uniforms['uAvenue'] = { value: grid.avenue };
    let f = shader.fragmentShader;
    f = after(f, '#include <common>', /* glsl */`
      uniform vec4 uGrid;
      uniform vec2 uAvenue;
      float line(float x, float at, float half_, float w) { return clamp((half_ - abs(x - at)) / max(w, 0.02) + 0.5, 0.0, 1.0); }
    `);
    f = after(f, '#include <color_fragment>', /* glsl */`
      vec2 g = vWorldPoint.xz - uGrid.xy;
      vec2 s = (fract(g / uGrid.z + 0.5) - 0.5) * uGrid.z;
      float w = max(fwidth(vWorldPoint.x), fwidth(vWorldPoint.z)) * 1.2;
      float halfRoad = uGrid.w * 0.5;
      float roadX = clamp((halfRoad - abs(s.x)) / w + 0.5, 0.0, 1.0);
      float roadZ = clamp((halfRoad - abs(s.y)) / w + 0.5, 0.0, 1.0);
      float mid = 0.5 * (uAvenue.x + uAvenue.y);
      float halfAvenue = 0.5 * abs(uAvenue.y - uAvenue.x);
      float az = vWorldPoint.z - mid;
      float avenue = clamp((halfAvenue - abs(az)) / w + 0.5, 0.0, 1.0);
      float grain = texture2D(uGrime, vWorldPoint.xz * 0.03).r;
      vec3 pavement = vec3(0.50, 0.53, 0.55) * (0.8 + 0.35 * grain);
      vec3 asphalt = vec3(0.085, 0.10, 0.12) * (0.8 + 0.5 * grain);
      float road = max(max(roadX, roadZ), avenue);
      vec3 ground = mix(pavement, asphalt, road);
      float dashX = step(0.45, fract(vWorldPoint.z / 7.0)) * roadX * (1.0 - max(roadZ, avenue));
      float dashZ = step(0.45, fract(vWorldPoint.x / 7.0)) * roadZ * (1.0 - max(roadX, avenue));
      float paint = max(line(s.x, 0.0, 0.14, w) * dashX, line(s.y, 0.0, 0.14, w) * dashZ);
      float dashA = step(0.4, fract(vWorldPoint.x / 9.0)) * avenue;
      for (int i = 1; i < 6; i++) {
        float lane = 4.0 + float(i) * 3.7;
        paint = max(paint, line(abs(az), lane, 0.12, w) * dashA);
      }
      paint = max(paint, line(abs(az), halfAvenue - 1.0, 0.12, w) * avenue);
      ground = mix(ground, vec3(0.62), paint * 0.8);
      // Planted strip down the middle of the avenue.
      float strip = clamp((4.6 - abs(az)) / w + 0.5, 0.0, 1.0);
      ground = mix(ground, mix(vec3(0.42, 0.45, 0.46), vec3(0.055, 0.16, 0.045) * (0.6 + grain), clamp((3.9 - abs(az)) / w + 0.5, 0.0, 1.0)), strip);
      diffuseColor.rgb = ground;
    `);
    shader.fragmentShader = f;
  });
}

/** One plain vertex-coloured material for moving things: hands, legs, fans. */
export function plainMaterial(side: 'front' | 'double' = 'front'): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
  if (side === 'double') material.side = DoubleSide;
  return extend(material, `plain${side}`);
}

/** Applies the shared look to a material built elsewhere. */
export function extendMaterial(material: MeshStandardMaterial, key: string, edit?: (shader: Shader) => void): MeshStandardMaterial {
  return extend(material, key, edit);
}

/** Every material the static world needs, keyed by batch layer. */
export class MaterialLibrary {
  readonly layers: Record<string, Material>;
  readonly poster: MeshStandardMaterial;

  constructor() {
    shared.uGrime.value = grimeTexture();
    this.layers = {
      paint: paintMaterial(0.1),
      wall: paintMaterial(0.17),
      roof: roofMaterial(),
      facade: facadeMaterial(),
    };
    this.poster = posterMaterial();
  }

  dispose(): void {
    for (const m of [...Object.values(this.layers), this.poster]) {
      if (m instanceof MeshStandardMaterial && m.map instanceof Texture) m.map.dispose();
      m.dispose();
    }
    shared.uGrime.value?.dispose();
  }
}
