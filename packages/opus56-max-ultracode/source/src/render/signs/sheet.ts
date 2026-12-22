import * as THREE from 'three';
import { ARTWORK, type Artwork, type ArtName } from './artwork';

const SHEET_WIDTH = 4096;
const SHEET_HEIGHT = 2048;
/** Pixels of background kept around each artwork, so that its edges stay clean when filtered. */
const MARGIN = 24;

/**
 * Where each artwork is printed: x, y, width and height in pixels. Everything lies
 * on a grid of 64, so the smaller versions made for distant signs do not mix
 * neighbours until a whole advert is only a few pixels across.
 */
const CELLS: Readonly<Record<ArtName, readonly [number, number, number, number]>> = {
  orbital: [0, 0, 1280, 576],
  lumenor: [1280, 0, 1280, 576],
  nordvik: [2560, 0, 1280, 576],
  pallas: [0, 576, 1280, 576],
  solvane: [1280, 576, 1280, 576],
  tidewater: [2560, 576, 1280, 576],
  // Printed sideways, to fill the column left over.
  finish: [3840, 0, 256, 1152],
  halyard: [0, 1152, 2304, 896],
  kestrel: [2304, 1152, 576, 896],
  atelier: [2880, 1152, 576, 896],
  meridian: [3456, 1152, 576, 896],
};
/** A plain white strip, for the parts of a sign that are only painted. */
const BLANK = [4032, 1152, 64, 896] as const;

/** Canvas transform from an artwork's own units to pixels on the sheet. */
type Placement = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

function placementOf(name: ArtName): Placement {
  const { width, height }: Artwork = ARTWORK[name];
  const [x, y, w, h] = CELLS[name];
  const sideways = width > height !== w > h;
  const [roomX, roomY] = sideways ? [h - MARGIN * 2, w - MARGIN * 2] : [w - MARGIN * 2, h - MARGIN * 2];
  const scale = Math.min(roomX / width, roomY / height);
  const [middleX, middleY] = [x + w / 2, y + h / 2];
  return sideways
    ? [0, scale, -scale, 0, middleX + (scale * height) / 2, middleY - (scale * width) / 2]
    : [scale, 0, 0, scale, middleX - (scale * width) / 2, middleY - (scale * height) / 2];
}

/** Texture coordinates of a point given in an artwork's own units. */
export function sheetPoint(name: ArtName, x: number, y: number): readonly [number, number] {
  const [a, b, c, d, e, f] = placementOf(name);
  return [(a * x + c * y + e) / SHEET_WIDTH, (b * x + d * y + f) / SHEET_HEIGHT];
}

/** Texture coordinates of plain white. */
export const BLANK_POINT = [(BLANK[0] + BLANK[2] / 2) / SHEET_WIDTH, (BLANK[1] + BLANK[3] / 2) / SHEET_HEIGHT] as const;

/** Draws every artwork onto one sheet, so that all signs can share a texture and a draw call. */
export function printSheet(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SHEET_WIDTH;
  canvas.height = SHEET_HEIGHT;
  // Asking for frequent reads keeps the drawing on the processor. Handed to the graphics card, a picture
  // drawn just once takes over three times as long, because the card has to prepare for canvas work first.
  const g = canvas.getContext('2d', { alpha: false, willReadFrequently: true })!;
  g.fillStyle = '#fff';
  g.fillRect(...BLANK);
  for (const name of Object.keys(ARTWORK) as ArtName[]) {
    const art: Artwork = ARTWORK[name];
    g.save();
    g.beginPath();
    g.rect(...CELLS[name]);
    g.clip();
    g.fillStyle = art.ground;
    g.fillRect(...CELLS[name]);
    g.setTransform(...placementOf(name));
    art.draw(g);
    g.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Rows run downwards here as they do on the canvas.
  texture.flipY = false;
  texture.anisotropy = 16;
  return texture;
}
