import * as THREE from 'three';
import type { FacadeStyle } from '../world/types';
import { canvasTexture, gray, speckle } from './textures';

/**
 * Window grids for all buildings, near and far. One tile covers TILE_BAYS x TILE_FLOORS, so use
 * UVs in metres and snap wall lengths to whole bays / floors where it matters.
 *
 * Every style is described once, in metres, and drawn into three canvases at the same time: colour,
 * roughness / metalness and normals. Depth is painted twice on purpose: as shade inside the window
 * reveals (visible at any distance) and as bevelled normals (visible up close, where the sun moves
 * across them).
 */
export const BAY = 3;
export const FLOOR = 3.5;
const TILE_BAYS = 4;
const TILE_FLOORS = 4;

export const FACADE_STYLES: readonly FacadeStyle[] = ['ribbon', 'grid', 'curtainDark', 'curtainBlue', 'panel', 'louvre'];

export interface FacadeMaps {
  map: THREE.Texture;
  /** G = roughness, B = metalness. */
  orm: THREE.Texture;
  /** Tangent-space normals: bevelled reveals and slightly uneven panes. */
  normal: THREE.Texture;
}

/** Pixels per tile: the colour map is sharp at 5 m, the other two only carry broad shapes. */
const COLOR_PX = 1024;
const DETAIL_PX = 512;
const TILE = { x: BAY * TILE_BAYS, y: FLOOR * TILE_FLOORS };

/** Draws one facade tile in metres, measured from its top left corner. */
class Elevation {
  constructor(
    private readonly color: CanvasRenderingContext2D,
    private readonly orm: CanvasRenderingContext2D,
    private readonly normal: CanvasRenderingContext2D,
    readonly random: () => number,
  ) {}

  paint(x: number, y: number, w: number, h: number, style: string | CanvasGradient): void {
    this.color.fillStyle = style;
    this.color.fillRect(x, y, w, h);
  }

  surface(x: number, y: number, w: number, h: number, roughness: number, metalness: number): void {
    this.orm.fillStyle = `rgb(255,${Math.round(roughness * 255)},${Math.round(metalness * 255)})`;
    this.orm.fillRect(x, y, w, h);
  }

  /** Tilts a rectangle: +nx leans to the right, +ny leans up. */
  tilt(x: number, y: number, w: number, h: number, nx: number, ny: number): void {
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const channel = (n: number): number => Math.round((n * 0.5 + 0.5) * 255);
    this.normal.fillStyle = `rgb(${channel(nx)},${channel(ny)},${channel(nz)})`;
    this.normal.fillRect(x, y, w, h);
  }

  /** Fades from `alpha` at the first edge to nothing. */
  fade(x: number, y: number, w: number, h: number, direction: 'down' | 'right' | 'up', rgb: string, alpha: number): void {
    const [x1, y1] = direction === 'right' ? [x + w, y] : [x, direction === 'down' ? y + h : y - h];
    const from = direction === 'up' ? y + h : y;
    const gradient = this.color.createLinearGradient(x, from, x1, direction === 'up' ? y : y1);
    gradient.addColorStop(0, `rgba(${rgb},${alpha})`);
    gradient.addColorStop(1, `rgba(${rgb},0)`);
    this.paint(x, y, w, h, gradient);
  }

  /** Soft groove between two cladding panels. */
  joint(x: number, y: number, w: number, h: number, alpha = 0.2): void {
    this.paint(x, y, w, h, `rgba(52,66,84,${alpha})`);
    if (w > h) this.tilt(x, y, w, h, 0, 0.35);
    else this.tilt(x, y, w, h, 0.35, 0);
  }

  /** The four sides of an opening that is set back into the wall. */
  reveal(x: number, y: number, w: number, h: number, depth: number, shade = 0.62): void {
    this.fade(x, y, w, depth * 2.4, 'down', '8,20,38', shade);
    this.fade(x, y, depth * 1.3, h, 'right', '8,20,38', shade * 0.7);
    const edge = 0.09;
    this.tilt(x, y, w, edge, 0, -0.75);
    this.tilt(x, y + h - edge, w, edge, 0, 0.75);
    this.tilt(x, y, edge, h, 0.75, 0);
    this.tilt(x + w - edge, y, edge, h, -0.75, 0);
  }

  /** One pane: tinted glass, a bit of the room behind it, sometimes a blind. */
  pane(x: number, y: number, w: number, h: number, glass: GlassLook): void {
    const { random } = this;
    const light = glass.lightness * (0.86 + random() * 0.3);
    this.paint(x, y, w, h, `hsl(${glass.hue + (random() - 0.5) * 8},${glass.saturation}%,${light}%)`);
    // Lighter towards the bottom, where the pane mirrors the bright street haze.
    this.fade(x, y, w, h, 'up', '176,212,236', glass.sheen * (0.6 + random() * 0.8));
    this.surface(x, y, w, h, glass.roughness * (0.8 + random() * 0.5), glass.metalness);
    this.tilt(x, y, w, h, (random() - 0.5) * 0.05, (random() - 0.5) * 0.05);

    const mood = random();
    if (mood < glass.blinds) {
      const drop = h * (0.22 + random() * 0.7);
      const tone = glass.blindTone + Math.round(random() * 40);
      this.paint(x, y, w, drop, `rgba(${tone - 8},${tone},${tone + 5},${0.5 + random() * 0.35})`);
      for (let s = 0.16; s < drop - 0.04; s += 0.16) this.paint(x, y + s, w, 0.05, 'rgba(60,78,98,0.22)');
      this.surface(x, y, w, drop, 0.3, glass.metalness * 0.35);
      this.paint(x, y + drop - 0.05, w, 0.05, 'rgba(30,44,60,0.4)');
    } else if (mood > 0.86) {
      // Ceiling light of an occupied office.
      this.paint(x + w * 0.12, y + h * 0.16, w * 0.76, 0.09, 'rgba(255,246,222,0.55)');
    }
  }
}

interface GlassLook {
  hue: number;
  saturation: number;
  lightness: number;
  sheen: number;
  roughness: number;
  metalness: number;
  /** Share of panes with a lowered blind, and how bright it is behind this glass (0..255). */
  blinds: number;
  blindTone: number;
}

const OFFICE_GLASS: GlassLook = {
  hue: 209, saturation: 30, lightness: 24, sheen: 0.2, roughness: 0.14, metalness: 0.58, blinds: 0.36, blindTone: 188,
};
const DARK_GLASS: GlassLook = {
  hue: 212, saturation: 34, lightness: 14, sheen: 0.14, roughness: 0.09, metalness: 0.78, blinds: 0.14, blindTone: 74,
};
const BLUE_GLASS: GlassLook = {
  hue: 203, saturation: 46, lightness: 44, sheen: 0.24, roughness: 0.08, metalness: 0.8, blinds: 0.12, blindTone: 150,
};

/** Calls `draw` for every cell of the tile with its top left corner. */
function eachCell(draw: (x: number, y: number, bay: number, floor: number) => void): void {
  for (let floor = 0; floor < TILE_FLOORS; floor++) {
    for (let bay = 0; bay < TILE_BAYS; bay++) draw(bay * BAY, floor * FLOOR, bay, floor);
  }
}

/** Slightly different whites from panel to panel, so big walls read as assembled, not as plastic. */
function claddingPanel(e: Elevation, x: number, y: number, w: number, h: number): void {
  const dark = e.random() < 0.5;
  e.paint(x, y, w, h, gray(dark ? 0.6 : 1, dark ? e.random() * 0.055 : e.random() * 0.3));
}

/** Projecting window sill: bright top edge, short shadow below. */
function sill(e: Elevation, x: number, y: number, w: number): void {
  e.paint(x, y, w, 0.12, '#ffffff');
  e.tilt(x, y, w, 0.1, 0, 0.6);
  e.fade(x, y + 0.12, w, 0.26, 'down', '40,62,90', 0.42);
  e.tilt(x, y + 0.1, w, 0.08, 0, -0.5);
}

const PAINTERS: Record<FacadeStyle, { wall: string; roughness: number; metalness: number; draw(e: Elevation): void }> = {
  // Continuous bands of windows between white spandrels.
  ribbon: {
    wall: '#f1f3f4',
    roughness: 0.78,
    metalness: 0,
    draw(e) {
      eachCell((x, y) => {
        claddingPanel(e, x, y, BAY, 0.72);
        claddingPanel(e, x, y + 2.62, BAY, 0.88);
        for (let p = 0; p < 3; p++) e.pane(x + p, y + 0.72, 1, 1.9, OFFICE_GLASS);
        for (const m of [1, 2]) {
          e.paint(x + m - 0.045, y + 0.72, 0.09, 1.9, '#dbe1e6');
          e.paint(x + m + 0.045, y + 0.72, 0.07, 1.9, 'rgba(10,22,40,0.35)');
          e.surface(x + m - 0.045, y + 0.72, 0.09, 1.9, 0.5, 0.1);
          e.tilt(x + m - 0.09, y + 0.72, 0.09, 1.9, -0.5, 0);
          e.tilt(x + m, y + 0.72, 0.09, 1.9, 0.5, 0);
        }
        e.joint(x - 0.03, y, 0.06, 0.72);
        e.joint(x - 0.03, y + 2.74, 0.06, 0.76);
      });
      for (let floor = 0; floor < TILE_FLOORS; floor++) {
        const y = floor * FLOOR;
        e.reveal(0, y + 0.72, TILE.x, 1.9, 0.3);
        sill(e, 0, y + 2.62, TILE.x);
        e.joint(0, y + 3.44, TILE.x, 0.06, 0.24);
      }
      eachCell((x, y) => {
        // Columns stand in front of the glass, flush with the wall.
        e.paint(x - 0.16, y + 0.7, 0.32, 1.94, '#edf0f2');
        e.surface(x - 0.16, y + 0.7, 0.32, 1.94, 0.78, 0);
        e.tilt(x - 0.16, y + 0.7, 0.32, 1.94, 0, 0);
        e.fade(x + 0.16, y + 0.72, 0.3, 1.9, 'right', '8,20,38', 0.5);
      });
    },
  },

  // Punched windows, two leaves each, in a plain white wall.
  grid: {
    wall: '#f3f3f1',
    roughness: 0.82,
    metalness: 0,
    draw(e) {
      eachCell((x, y) => {
        claddingPanel(e, x, y, BAY, FLOOR);
        const [wx, wy, ww, wh] = [x + 0.48, y + 0.62, 2.04, 2.1];
        for (let p = 0; p < 2; p++) e.pane(wx + (p * ww) / 2, wy, ww / 2, wh, OFFICE_GLASS);
        e.reveal(wx, wy, ww, wh, 0.3, 0.7);
        const frame = '#d5dce1';
        e.paint(wx + ww / 2 - 0.05, wy, 0.1, wh, frame);
        e.paint(wx, wy + 0.56, ww, 0.08, frame);
        e.surface(wx + ww / 2 - 0.05, wy, 0.1, wh, 0.5, 0.1);
        e.surface(wx, wy + 0.56, ww, 0.08, 0.5, 0.1);
        e.tilt(wx + ww / 2, wy, 0.08, wh, 0.5, 0);
        sill(e, wx - 0.1, wy + wh, ww + 0.2);
      });
      for (let floor = 0; floor < TILE_FLOORS; floor++) e.joint(0, floor * FLOOR + 3.45, TILE.x, 0.05, 0.16);
    },
  },

  // Black glass skin behind slim light mullions.
  curtainDark: {
    wall: '#1a232d',
    roughness: 0.3,
    metalness: 0.5,
    draw(e) {
      eachCell((x, y) => {
        for (let p = 0; p < 2; p++) {
          e.pane(x + p * 1.5, y + 0.06, 1.5, 2.66, DARK_GLASS);
          // Opaque spandrel glass in front of the slab.
          const px = x + p * 1.5;
          e.paint(px, y + 2.72, 1.5, 0.78, `hsl(212,26%,${17 + e.random() * 5}%)`);
          e.surface(px, y + 2.72, 1.5, 0.78, 0.22, 0.62);
          e.tilt(px, y + 2.72, 1.5, 0.78, (e.random() - 0.5) * 0.04, 0.03);
        }
        for (const [mx, width, tone] of [[x, 0.13, '#c3ccd4'], [x + 1.5, 0.08, '#7f8c98']] as const) {
          e.paint(mx - width / 2, y, width, FLOOR, tone);
          e.paint(mx + width / 2, y, 0.1, FLOOR, 'rgba(4,10,18,0.55)');
          e.surface(mx - width / 2, y, width, FLOOR, 0.42, 0.3);
          e.tilt(mx - 0.12, y, 0.1, FLOOR, -0.55, 0);
          e.tilt(mx + 0.02, y, 0.1, FLOOR, 0.55, 0);
        }
      });
      for (let floor = 0; floor < TILE_FLOORS; floor++) {
        const y = floor * FLOOR;
        for (const [my, height, tone] of [[y - 0.05, 0.11, '#95a1ac'], [y + 2.68, 0.08, '#5d6a77']] as const) {
          e.paint(0, my, TILE.x, height, tone);
          e.fade(0, my + height, TILE.x, 0.22, 'down', '2,8,16', 0.6);
          e.surface(0, my, TILE.x, height, 0.45, 0.3);
          e.tilt(0, my, TILE.x, height, 0, 0.4);
        }
      }
    },
  },

  // Sky-blue tower glass with pale spandrel stripes.
  curtainBlue: {
    wall: '#a5c6da',
    roughness: 0.3,
    metalness: 0.4,
    draw(e) {
      eachCell((x, y) => {
        for (let p = 0; p < 2; p++) {
          const px = x + p * 1.5;
          e.pane(px, y + 0.05, 1.5, 2.6, BLUE_GLASS);
          e.paint(px, y + 2.65, 1.5, 0.85, `hsl(203,40%,${70 + e.random() * 6}%)`);
          e.surface(px, y + 2.65, 1.5, 0.85, 0.28, 0.4);
          e.tilt(px, y + 2.65, 1.5, 0.85, (e.random() - 0.5) * 0.04, 0.02);
        }
        for (const [mx, width] of [[x, 0.12], [x + 1.5, 0.07]] as const) {
          e.paint(mx - width / 2, y, width, FLOOR, '#dfeaf1');
          e.paint(mx + width / 2, y, 0.09, FLOOR, 'rgba(12,44,72,0.4)');
          e.surface(mx - width / 2, y, width, FLOOR, 0.4, 0.25);
          e.tilt(mx - 0.11, y, 0.09, FLOOR, -0.55, 0);
          e.tilt(mx + 0.02, y, 0.09, FLOOR, 0.55, 0);
        }
      });
      for (let floor = 0; floor < TILE_FLOORS; floor++) {
        const y = floor * FLOOR;
        e.paint(0, y - 0.05, TILE.x, 0.11, '#e8f1f6');
        e.fade(0, y + 0.06, TILE.x, 0.3, 'down', '6,34,60', 0.45);
        e.joint(0, y + 2.61, TILE.x, 0.07, 0.4);
      }
    },
  },

  // Precast concrete panels with tall slots, shifted from floor to floor.
  panel: {
    wall: '#eaedee',
    roughness: 0.84,
    metalness: 0,
    draw(e) {
      eachCell((x, y, _bay, floor) => {
        claddingPanel(e, x, y, BAY, FLOOR);
        const shift = floor % 2 ? 0.34 : 0;
        for (const slot of [0.26, 1.62]) {
          const [wx, wy, ww, wh] = [x + slot + shift, y + 0.5, 0.78, 2.42];
          // Splayed right jamb: catches the light next to the dark slot.
          e.paint(wx + ww, wy, 0.2, wh, 'rgba(255,255,255,0.9)');
          e.tilt(wx + ww, wy, 0.2, wh, -0.45, 0);
          e.paint(wx + ww + 0.2, wy, 0.03, wh, 'rgba(60,78,98,0.22)');
          e.pane(wx, wy, ww, wh, OFFICE_GLASS);
          e.reveal(wx, wy, ww, wh, 0.34, 0.72);
          e.paint(wx, wy + 1.74, ww, 0.08, '#c7d0d7');
          sill(e, wx - 0.05, wy + wh, ww + 0.25);
        }
        e.joint(x - 0.035, y, 0.07, FLOOR, 0.22);
      });
      for (let floor = 0; floor < TILE_FLOORS; floor++) e.joint(0, floor * FLOOR + 3.43, TILE.x, 0.07, 0.3);
    },
  },

  // Horizontal sun blades in front of a glazed wall.
  louvre: {
    wall: '#33475a',
    roughness: 0.4,
    metalness: 0.3,
    draw(e) {
      const pitch = FLOOR / 7;
      for (let k = 0; k < 7 * TILE_FLOORS; k++) {
        const y = k * pitch;
        const tone = 226 + Math.round(e.random() * 14);
        e.paint(0, y, TILE.x, pitch * 0.62, `rgb(${tone - 6},${tone},${tone + 3})`);
        e.paint(0, y, TILE.x, 0.05, '#ffffff');
        e.fade(0, y + pitch * 0.22, TILE.x, pitch * 0.4, 'up', '70,96,124', 0.38);
        e.surface(0, y, TILE.x, pitch * 0.62, 0.48, 0.22);
        e.tilt(0, y, TILE.x, pitch * 0.62, 0, 0.3);
        e.fade(0, y + pitch * 0.62, TILE.x, pitch * 0.38, 'down', '6,16,30', 0.6);
        e.surface(0, y + pitch * 0.62, TILE.x, pitch * 0.38, 0.2, 0.28);
        e.tilt(0, y + pitch * 0.62, TILE.x, pitch * 0.38, 0, -0.4);
      }
      eachCell((x, y) => {
        e.paint(x - 0.09, y, 0.18, FLOOR, '#eef2f4');
        e.fade(x + 0.09, y, 0.2, FLOOR, 'right', '20,40,64', 0.4);
        e.surface(x - 0.09, y, 0.18, FLOOR, 0.5, 0.15);
        e.tilt(x - 0.13, y, 0.13, FLOOR, -0.5, 0);
        e.tilt(x, y, 0.13, FLOOR, 0.5, 0);
      });
      for (let floor = 0; floor < TILE_FLOORS; floor++) {
        const y = floor * FLOOR + 3.2;
        e.paint(0, y, TILE.x, 0.3, '#f3f6f7');
        e.surface(0, y, TILE.x, 0.3, 0.6, 0.05);
        e.tilt(0, y, TILE.x, 0.3, 0, 0);
      }
    },
  },
};

export function createFacadeMaps(style: FacadeStyle, seed: number): FacadeMaps {
  const { wall, roughness, metalness, draw } = PAINTERS[style];
  const orm = canvasTexture(DETAIL_PX, DETAIL_PX, TILE, seed, () => undefined, false);
  const normal = canvasTexture(DETAIL_PX, DETAIL_PX, TILE, seed, () => undefined, false);
  const map = canvasTexture(COLOR_PX, COLOR_PX, TILE, seed, (color, { w, h }, random) => {
    const contexts = [color, contextOf(orm), contextOf(normal)] as const;
    const background = [wall, `rgb(255,${Math.round(roughness * 255)},${Math.round(metalness * 255)})`, 'rgb(128,128,255)'];
    contexts.forEach((ctx, i) => {
      ctx.fillStyle = background[i];
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.setTransform(ctx.canvas.width / TILE.x, 0, 0, ctx.canvas.height / TILE.y, 0, 0);
    });
    draw(new Elevation(...contexts, random));
    color.setTransform(1, 0, 0, 1, 0, 0);
    speckle(color, w, h, random, 1500, 0.55, 0.05);
  });
  return { map, orm, normal };
}

function contextOf(texture: THREE.CanvasTexture): CanvasRenderingContext2D {
  return (texture.image as HTMLCanvasElement).getContext('2d')!;
}

/**
 * Gives every window its own brightness, so the 4 x 4 bay tile does not show as a repeating pattern
 * on large walls. The variation is keyed to the UV cell, only touches glass (metalness) and fades
 * out before a cell gets smaller than two pixels, so it cannot shimmer.
 */
export function varyWindows(material: THREE.MeshStandardMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>',
      /* glsl */ `
      #include <metalnessmap_fragment>
      {
        vec2 cell = vMapUv * vec2( ${TILE_BAYS.toFixed(1)}, ${TILE_FLOORS.toFixed(1)} );
        vec2 span = fwidth( cell );
        float detail = 1.0 - smoothstep( 0.2, 0.5, max( span.x, span.y ) );
        float room = fract( sin( dot( floor( cell ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        float glass = smoothstep( 0.3, 0.5, metalnessFactor );
        diffuseColor.rgb *= 1.0 + ( room * 0.56 - 0.26 ) * glass * detail;
      }`,
    );
  };
}
