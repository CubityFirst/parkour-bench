/**
 * The two textures of the world, both made here at start-up: lettering with "the skip" cut
 * through it, and the soft contact shadow that sits under rooftop props. Nothing is downloaded.
 *
 * The functions here only draw. Use them through `Materials` (label(), contactShadow), which owns
 * and disposes what it creates.
 */
import * as THREE from 'three';

/** The interface's DIN-style signage stack. Lettering painted in the world uses the same faces. */
export const SIGNAGE_FONT_STACK =
  "'Bahnschrift', 'DIN Alternate', 'DIN Condensed', 'Roboto Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, system-ui, sans-serif";

/**
 * "The skip": the thin horizontal gap cut through all lettering of the line. Its height and the
 * height of its centre above the baseline, both as fractions of the cap height.
 */
export const SKIP_HEIGHT = 0.07;
export const SKIP_CENTRE = 0.58;

/** Empty space kept around the lettering, in cap heights, so mip levels never bleed at the edge. */
const LABEL_PAD = 0.16;
/** Cap height in texels. Deck numerals are seen from a metre away, so this is generous. */
const LABEL_CAP_TEXELS = 192;
/** Long labels are drawn smaller rather than exceed this width. */
const LABEL_MAX_TEXELS = 2048;

export interface LabelOptions {
  /** Font weight, 600 to 700 in this identity. Default 700. */
  weight?: number;
  /** Extra space between letters, in cap heights. Default 0.06. */
  tracking?: number;
  /** Set false to leave the lettering whole (no skip). Default true. */
  skip?: boolean;
}

export interface LabelTexture {
  /** Coverage of the lettering, white on black: use it as an alpha map. */
  texture: THREE.CanvasTexture;
  /** Width of the quad that shows the whole texture, for a cap height of 1. */
  width: number;
  /** Height of that quad for a cap height of 1: the cap height plus the padding above and below. */
  height: number;
}

/**
 * Draws upper-case lettering or numerals with the signage stack and cuts the skip through it.
 * The texture is cropped to the lettering plus a small margin; scale `width` and `height` by the
 * cap height you want in metres and map the texture onto a quad of that size.
 */
export function createLabelTexture(text: string, options: LabelOptions = {}): LabelTexture {
  const label = text.toUpperCase();
  const weight = options.weight ?? 700;
  const tracking = options.tracking ?? 0.06;

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Textures: 2D canvas is not available');

  // Measure at the nominal size first: the font size that gives the wanted cap height, and the
  // advance of the text at that size.
  let fontSize = 256;
  const measure = (): { cap: number; advance: number } => {
    context.font = `${weight} ${fontSize}px ${SIGNAGE_FONT_STACK}`;
    context.letterSpacing = '0px';
    const cap = context.measureText('H').actualBoundingBoxAscent;
    context.letterSpacing = `${(tracking * cap).toFixed(2)}px`;
    // Letter spacing is added after every glyph, including the last one; that tail is not wanted.
    return { cap, advance: Math.max(1, context.measureText(label).width - tracking * cap) };
  };
  let metrics = measure();
  fontSize *= LABEL_CAP_TEXELS / metrics.cap;
  metrics = measure();
  const widest = LABEL_MAX_TEXELS - 2 * LABEL_PAD * metrics.cap;
  if (metrics.advance > widest) {
    fontSize *= widest / metrics.advance;
    metrics = measure();
  }

  const cap = metrics.cap;
  const pad = Math.ceil(LABEL_PAD * cap);
  canvas.width = Math.ceil(metrics.advance) + 2 * pad;
  canvas.height = Math.ceil(cap) + 2 * pad;

  // Coverage only, white on black: a colour texture with transparent texels would darken the
  // edges of the letters in its smaller mip levels. Resizing a canvas resets its state.
  context.fillStyle = 'black';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = `${weight} ${fontSize}px ${SIGNAGE_FONT_STACK}`;
  context.letterSpacing = `${(tracking * cap).toFixed(2)}px`;
  context.textBaseline = 'alphabetic';
  context.textAlign = 'left';
  context.fillStyle = 'white';
  const baseline = pad + Math.ceil(cap);
  context.fillText(label, pad, baseline);

  if (options.skip ?? true) {
    const gap = Math.max(2, Math.round(SKIP_HEIGHT * cap));
    context.fillStyle = 'black';
    context.fillRect(0, Math.round(baseline - SKIP_CENTRE * cap - gap / 2), canvas.width, gap);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.name = `label:${label}`;
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return { texture, width: canvas.width / cap, height: canvas.height / cap };
}

/**
 * Soft contact shadow: full strength along the two centre lines, falling away smoothly to
 * nothing at the edges. The decal geometry (Materials.createContactShadowGeometry) maps the
 * centre onto a prop's footprint and the falloff onto a border around it; the red channel is the
 * strength of the shadow.
 */
export function createContactShadowTexture(size = 64): THREE.DataTexture {
  const data = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Distance to the nearest edge on each axis: 0 at the edge, 1 on the centre line.
      const u = Math.min(x + 0.5, size - x - 0.5) / (size / 2);
      const v = Math.min(y + 0.5, size - y - 0.5) / (size / 2);
      const a = smooth(u) * smooth(v);
      data[y * size + x] = Math.round(a * 255);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.UnsignedByteType);
  texture.name = 'contact-shadow';
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}
