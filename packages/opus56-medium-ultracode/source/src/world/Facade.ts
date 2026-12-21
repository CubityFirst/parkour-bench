import { CanvasTexture, Color, FrontSide, MeshStandardMaterial, NoColorSpace, RepeatWrapping, SRGBColorSpace } from 'three';
import { applyCityShading } from './CityShading';
import { PALETTE } from './Palette';

/**
 * Building facades shared by the course and the background city.
 *
 * Windows are projected in world space, so one material covers any box at any
 * size, instanced or not, with floors that line up across the whole city.
 * Upward faces are drawn as plain roof. Instance colours tint the walls only.
 */
export type FacadeStyle = 'bands' | 'grid' | 'glass' | 'dark' | 'ribs';

/** One texture tile is four floors high and eight window bays wide. */
const TILE_METRES = 16;
const FLOOR = 4;
const BAY = 2;
const COLOUR_SIZE = 1024;
const SURFACE_SIZE = 512;

/** Surface map: red is how much of a mirror it is, green is roughness. */
const GLASS = 'rgb(255,60,0)';
const PANEL = 'rgb(120,110,0)';
const WALL = 'rgb(0,225,0)';

/** Paints both maps at once. All measures are metres from the tile's top left. */
class FacadeCanvas {
  readonly colour = createContext(COLOUR_SIZE);
  readonly surface = createContext(SURFACE_SIZE);

  fill(colour: string, surface: string, x: number, y: number, width: number, height: number): void {
    this.colour.fillStyle = colour;
    this.colour.fillRect(x, y, width, height);
    this.surface.fillStyle = surface;
    this.surface.fillRect(x, y, width, height);
  }

  /** Colour only: used for soft shading over what is already painted. */
  shade(from: string, to: string, x: number, y: number, width: number, height: number): void {
    const gradient = this.colour.createLinearGradient(0, y, 0, y + height);
    gradient.addColorStop(0, from);
    gradient.addColorStop(1, to);
    this.colour.fillStyle = gradient;
    this.colour.fillRect(x, y, width, height);
  }
}

const PAINTERS: Record<FacadeStyle, (canvas: FacadeCanvas) => void> = {
  /** White concrete with one long window strip per floor. */
  bands(c) {
    c.fill('#eceff3', WALL, 0, 0, TILE_METRES, TILE_METRES);
    eachFloor((y, floor) => {
      for (let x = 0; x < TILE_METRES; x += BAY) c.fill('#d3dae1', WALL, x, y, 0.04, FLOOR);
      c.fill('#22303f', GLASS, 0, y + 1, TILE_METRES, 2);
      eachBay((x, bay) => {
        window(c, x + 0.05, y + 1.05, 0.93, 1.9, bay * 2, floor);
        window(c, x + 1.04, y + 1.05, 0.93, 1.9, bay * 2 + 1, floor);
        c.fill('#c7d0d8', WALL, x - 0.05, y + 1, 0.1, 2);
      });
      c.shade('rgba(12,24,44,0.75)', 'rgba(12,24,44,0)', 0, y + 1, TILE_METRES, 0.55);
      c.fill('#ffffff', WALL, 0, y + 3, TILE_METRES, 0.16);
      c.shade('rgba(70,95,125,0.45)', 'rgba(70,95,125,0)', 0, y + 3.16, TILE_METRES, 0.4);
    });
  },

  /** Separate punched windows, two metres apart. */
  grid(c) {
    c.fill('#e6eaef', WALL, 0, 0, TILE_METRES, TILE_METRES);
    eachFloor((y, floor) => {
      c.fill('#cfd7de', WALL, 0, y, TILE_METRES, 0.06);
      eachBay((x, bay) => {
        c.fill('#b9c4ce', WALL, x + 0.34, y + 0.9, 1.32, 2.1);
        c.fill('#1f2d3b', GLASS, x + 0.42, y + 0.98, 1.16, 1.94);
        window(c, x + 0.45, y + 1.0, 0.53, 1.88, bay, floor);
        window(c, x + 1.03, y + 1.0, 0.53, 1.88, bay, floor);
        c.shade('rgba(12,24,44,0.75)', 'rgba(12,24,44,0)', x + 0.42, y + 0.98, 1.16, 0.6);
        c.fill('#ffffff', WALL, x + 0.28, y + 2.94, 1.44, 0.13);
        c.shade('rgba(70,95,125,0.4)', 'rgba(70,95,125,0)', x + 0.28, y + 3.07, 1.44, 0.35);
      });
    });
  },

  /** Blue curtain wall: tall panes with a solid panel at every floor. */
  glass(c) {
    c.fill('#dbe8f1', WALL, 0, 0, TILE_METRES, TILE_METRES);
    const panes = ['#2f6b9c', '#2a6494', '#3777a8', '#255d8c', '#33719f'];
    eachFloor((y, floor) => {
      eachBay((x, bay) => {
        const pane = panes[(bay * 3 + floor * 7) % panes.length];
        c.fill(pane, GLASS, x + 0.05, y + 0.08, BAY - 0.09, 2.74);
        c.fill('#5e95bd', PANEL, x + 0.05, y + 2.9, BAY - 0.09, 1.04);
      });
      c.shade('rgba(10,35,70,0.3)', 'rgba(10,35,70,0)', 0, y + 0.08, TILE_METRES, 0.8);
    });
  },

  /** Near-black glass behind slim fins, with a pale line every other floor. */
  dark(c) {
    c.fill('#10171f', GLASS, 0, 0, TILE_METRES, TILE_METRES);
    eachFloor((y, floor) => {
      eachBay((x, bay) => {
        window(c, x + 0.08, y + 0.1, 0.88, 2.9, bay * 2, floor);
        window(c, x + 1.06, y + 0.1, 0.88, 2.9, bay * 2 + 1, floor);
        c.fill('#5c6976', WALL, x - 0.04, y, 0.09, FLOOR);
        c.fill('#39444f', WALL, x + 0.97, y, 0.07, FLOOR);
      });
      c.fill('#1b242d', PANEL, 0, y + 3.05, TILE_METRES, 0.95);
      if (floor % 2 === 0) c.fill('#dfe6ec', WALL, 0, y, TILE_METRES, 0.22);
    });
  },

  /** White vertical ribs with glass between them. */
  ribs(c) {
    c.fill('#1e2c3a', GLASS, 0, 0, TILE_METRES, TILE_METRES);
    eachFloor((y, floor) => {
      eachBay((x, bay) => {
        window(c, x + 0.42, y + 0.8, 0.58, 3.15, bay * 2, floor);
        window(c, x + 1.42, y + 0.8, 0.58, 3.15, bay * 2 + 1, floor);
      });
      c.fill('#9fadba', WALL, 0, y, TILE_METRES, 0.8);
      c.shade('rgba(12,24,44,0.6)', 'rgba(12,24,44,0)', 0, y + 0.8, TILE_METRES, 0.5);
    });
    for (let x = 0; x < TILE_METRES; x++) {
      c.fill('#f0f3f6', WALL, x, 0, 0.32, TILE_METRES);
      c.fill('#a9b6c2', WALL, x + 0.32, 0, 0.09, TILE_METRES);
    }
  },
};

function eachFloor(draw: (y: number, floor: number) => void): void {
  for (let floor = 0; floor * FLOOR < TILE_METRES; floor++) draw(floor * FLOOR, floor);
}

function eachBay(draw: (x: number, bay: number) => void): void {
  for (let bay = 0; bay * BAY < TILE_METRES; bay++) draw(bay * BAY, bay);
}

/** One pane. Some have a blind part of the way down, so no two floors match. */
function window(c: FacadeCanvas, x: number, y: number, width: number, height: number, column: number, floor: number): void {
  const pick = (column * 7 + floor * 13 + ((column * floor) % 5)) % 11;
  c.fill(['#1c2a38', '#223242', '#192633', '#2a3c4e'][pick % 4], GLASS, x, y, width, height);
  if (pick === 3 || pick === 8) c.fill('#8797a5', PANEL, x, y, width, height * (pick === 3 ? 0.35 : 0.6));
}

const cache = new Map<FacadeStyle, MeshStandardMaterial>();
const textures: CanvasTexture[] = [];

/** One shared material per style. Mesh and instance colours tint the result. */
export function facadeMaterial(style: FacadeStyle): MeshStandardMaterial {
  const existing = cache.get(style);
  if (existing) return existing;

  const canvas = new FacadeCanvas();
  PAINTERS[style](canvas);
  const uniforms = {
    facadeMap: { value: createTexture(canvas.colour, true) },
    facadeSurface: { value: createTexture(canvas.surface, false) },
    facadeRoof: { value: new Color(PALETTE.white) },
  };

  // Sunlit faces cast the shadows, for the same reason as in LevelMaterials.
  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, shadowSide: FrontSide });
  material.name = `facade-${style}`;
  material.onBeforeCompile = (shader) => {
    applyCityShading(shader, { colour: FACADE_TINT, light: FACADE_REFLECTION });
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', FACADE_PARS)
      .replace('#include <map_fragment>', FACADE_COLOUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = facadeSurf.g;')
      .replace('#include <normal_fragment_maps>', FACADE_NORMAL);
  };
  material.customProgramCacheKey = () => 'facade';
  cache.set(style, material);
  return material;
}

/** Frees every facade. Call once nothing in the scene uses them any more. */
export function disposeFacades(): void {
  for (const material of cache.values()) material.dispose();
  for (const map of textures) map.dispose();
  cache.clear();
  textures.length = 0;
}

const FACADE_PARS = /* glsl */ `#include <clipping_planes_pars_fragment>
  uniform sampler2D facadeMap;
  uniform sampler2D facadeSurface;
  uniform vec3 facadeRoof;

  vec3 facadeHash(vec2 cell) {
    vec3 p = fract(vec3(cell.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yzz) * p.zyx);
  }

  /** A soft line every 'spacing' metres that fades out before it can shimmer. */
  float facadeLine(float at, float spacing, float width) {
    float blur = fwidth(at);
    float offset = abs(fract(at / spacing + 0.5) - 0.5) * spacing;
    return (1.0 - smoothstep(width, width + blur, offset)) * clamp(width / max(blur, 1e-4), 0.0, 1.0);
  }`;

const FACADE_COLOUR = /* glsl */ `
  bool facadeIsRoof = vCityNormal.y > 0.5;
  // Walls: metres along the wall and up. Faces are flat, so this never swims.
  vec3 facadeSide = normalize(vec3(vCityNormal.z, 0.0, -vCityNormal.x) + vec3(1e-5, 0.0, 0.0));
  vec2 facadeAt = vec2(dot(vCityPos, facadeSide), vCityPos.y);
  vec4 facadeTexel = texture2D(facadeMap, facadeAt / ${TILE_METRES.toFixed(1)});
  vec3 facadeSurf = texture2D(facadeSurface, facadeAt / ${TILE_METRES.toFixed(1)}).rgb;

  // Each window gets its own brightness and tilt, which hides the tiling.
  vec2 facadeWindow = facadeAt / vec2(${BAY.toFixed(1)}, ${FLOOR.toFixed(1)});
  vec3 facadeRandom = facadeHash(floor(facadeWindow));
  vec2 facadeBlur = fwidth(facadeWindow);
  float facadeDetail = 1.0 - smoothstep(0.15, 0.6, max(facadeBlur.x, facadeBlur.y));
  facadeTexel.rgb *= mix(1.0, 0.65 + 0.7 * facadeRandom.x, facadeSurf.r * facadeDetail);
  // Plant floors: the only detail big enough to read on a distant tower.
  facadeTexel.rgb *= 1.0 - 0.35 * facadeLine(facadeAt.y - 14.0, 32.0, 1.0);

  if (facadeIsRoof) {
    vec2 slab = floor(vCityPos.xz / 6.0);
    float joint = max(facadeLine(vCityPos.x, 6.0, 0.04), facadeLine(vCityPos.z, 6.0, 0.04));
    facadeTexel.rgb = facadeRoof * (0.95 + 0.05 * facadeHash(slab).x) * (1.0 - 0.22 * joint);
    facadeSurf = vec3(0.0, 0.92, 0.0);
  }
  diffuseColor.rgb *= facadeTexel.rgb;`;

const FACADE_TINT = /* glsl */ `
  #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
    if (!facadeIsRoof) diffuseColor.rgb *= vColor.rgb;
  #endif
  diffuseColor.rgb *= cityStreetShade();`;

const FACADE_NORMAL = /* glsl */ `#include <normal_fragment_maps>
  // Real panes are never quite parallel, so each one mirrors its own patch of sky.
  normal = normalize(normal + (facadeRandom - 0.5) * 0.07 * facadeSurf.r * facadeDetail);`;

const FACADE_REFLECTION = /* glsl */ `#include <lights_fragment_end>
  applyCitySunlight(reflectedLight);
  #ifdef USE_ENVMAP
    float facadeFresnel = pow(1.0 - saturate(dot(normal, geometryViewDir)), 4.0);
    vec3 facadeMirror = getIBLRadiance(geometryViewDir, normal, 0.08);
    reflectedLight.indirectSpecular += facadeMirror * facadeSurf.r * mix(0.3, 0.95, facadeFresnel)
      * mix(0.45, 1.0, smoothstep(-90.0, -25.0, vCityPos.y));
  #endif`;

function createContext(size: number): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = element.height = size;
  const context = element.getContext('2d');
  if (!context) throw new Error('A 2D canvas is needed to paint the city.');
  context.scale(size / TILE_METRES, size / TILE_METRES);
  return context;
}

function createTexture(context: CanvasRenderingContext2D, isColour: boolean): CanvasTexture {
  const result = new CanvasTexture(context.canvas);
  result.wrapS = result.wrapT = RepeatWrapping;
  result.anisotropy = 8;
  result.colorSpace = isColour ? SRGBColorSpace : NoColorSpace;
  textures.push(result);
  return result;
}
