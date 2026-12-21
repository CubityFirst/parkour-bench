import type { GeometryBatcher } from '../GeometryBatcher.ts';
import type { MaterialKey } from '../Materials.ts';
import {
  CONCRETE, DEEP_RED, FLOOR, MID_GREY, SHADED_METAL, SIDES,
  bentPipe, bevelBlock, bevelBox, bolt, chevron, crossPanel, fan, floorPaint, frame, lipShade, louvres, onSide, plate,
  rectangle, spread, standingShade,
} from './shapes.ts';

/** Rooftop machinery and ducts. Every origin is the centre of the footprint at floor level. */

export type Accent = 'none' | 'red';

/** Condenser on rubber feet: louvred bays, a service panel and fans under wire guards. */
export function acUnit(
  b: GeometryBatcher, w: number, h: number, d: number, options: { accent?: Accent; variant?: number } = {},
): void {
  const variant = options.variant ?? 0;
  const red = options.accent === 'red';
  const foot = Math.min(0.1, h * 0.13);
  const post = 0.075;
  const lid = 0.075;
  const deck = h - 0.025;
  const bayBottom = foot + 0.09;
  const bayTop = deck - lid;
  const bayHeight = bayTop - bayBottom;

  standingShade(b, 0, 0, w - 0.06, d - 0.06);
  for (const x of [-1, 1]) b.block('dark', x * (w / 2 - 0.16), 0, 0, 0.1, foot, d - 0.1, { skip: ['ny', 'py'], tint: 0xd0d4d8 });
  bevelBlock(b, 'metal', 0, foot, 0, w, 0.09, d, { bevel: 0.014, tint: SHADED_METAL });
  b.block('dark', 0, bayBottom, 0, w - 0.1, bayHeight, d - 0.1, { skip: ['py', 'ny'] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    bevelBlock(b, 'metal', x * (w / 2 - post / 2 - 0.006), bayBottom, z * (d / 2 - post / 2 - 0.006), post, bayHeight, post,
      { ao: 0.22, skip: ['py', 'ny'] });
  }
  bevelBlock(b, red ? 'red' : 'metal', 0, bayTop, 0, w, lid, d, { bevel: 0.018, skip: ['ny'] });

  const serviceSide = SIDES[variant % 4];
  for (const side of SIDES) {
    onSide(b, side, w - 0.05, d - 0.05, (faceWidth) => {
      const opening = faceWidth + 0.05 - post * 2 - 0.012;
      const service = side === serviceSide ? Math.min(0.62, opening * 0.5) : 0;
      const louvred = opening - service;
      const bays = Math.max(1, Math.round(louvred / 1.05));
      const bay = louvred / bays;
      const cy = bayBottom + bayHeight / 2;
      for (let i = 0; i < bays; i++) {
        const cx = -opening / 2 + service + bay * (i + 0.5);
        louvres(b, 'metal', cx, cy, -0.022, bay, bayHeight, { pitch: 0.075, depth: 0.028, tint: MID_GREY, maxBlades: 11 });
        if (i > 0 || service > 0) {
          b.box('metal', cx - bay / 2, cy, 0.002, 0.035, bayHeight, 0.03, { skip: ['nz', 'py', 'ny'], ao: 0.22 });
        }
      }
      if (service > 0) {
        const cx = -opening / 2 + service / 2;
        bevelBox(b, 'metal', cx, cy, -0.004, service - 0.02, bayHeight - 0.02, 0.03, { bevel: 0.008, ao: 0.15, skip: ['nz'] });
        b.box('dark', cx + service * 0.3, cy, 0.022, 0.022, 0.12, 0.024, { skip: ['nz'] });
        plate(b, 'white', rectangle(cx - service * 0.34, cy + bayHeight * 0.18, cx + service * 0.08, cy + bayHeight * 0.32), 0.011, 0.004);
        plate(b, 'blue', rectangle(cx - service * 0.34, cy + bayHeight * 0.28, cx + service * 0.08, cy + bayHeight * 0.32), 0.015, 0.003, { sides: false });
      }
      lipShade(b, -opening / 2, opening / 2, bayTop, Math.min(0.22, bayHeight * 0.45), 0.008, 0.5);
    });
  }

  const long = Math.max(w, d), short = Math.min(w, d);
  const fans = Math.min(3, Math.max(1, Math.round(long / short)));
  const radius = Math.min(long / fans, short) / 2 - 0.075;
  for (let i = 0; i < fans; i++) {
    const along = -long / 2 + (long / fans) * (i + 0.5);
    fan(b, w >= d ? along : 0, deck, w >= d ? 0 : along, radius, 0.045, variant + i * 1.3);
  }
}

/** Plain boxy vent housing: recessed plinth, louvre panels front and back, overhanging cap. */
export function ventBox(b: GeometryBatcher, w: number, h: number, d: number, options: { accent?: Accent } = {}): void {
  const cap = Math.min(0.09, h * 0.16);
  const plinth = Math.min(0.07, h * 0.1);
  const inset = 0.035;
  const bodyTop = h - cap;
  const bodyHeight = bodyTop - plinth;

  standingShade(b, 0, 0, w - 0.1, d - 0.1, 0.46);
  b.block('dark', 0, 0, 0, w - 0.14, plinth, d - 0.14, { skip: ['py', 'ny'] });
  bevelBlock(b, 'white', 0, plinth, 0, w - inset * 2, bodyHeight, d - inset * 2, { bevel: 0.014, ao: 0.2, skip: ['py'] });
  bevelBlock(b, options.accent === 'red' ? 'red' : 'metal', 0, bodyTop, 0, w, cap, d, { bevel: 0.02 });

  for (const side of SIDES) {
    onSide(b, side, w - inset * 2, d - inset * 2, (faceWidth) => {
      lipShade(b, -faceWidth / 2 + 0.01, faceWidth / 2 - 0.01, bodyTop, Math.min(0.24, bodyHeight * 0.4), 0, 0.42);
      const cy = plinth + bodyHeight * 0.5;
      const vented = side === 'front' || side === 'back';
      if (vented) {
        const width = Math.min(faceWidth * 0.66, 1.3), height = bodyHeight * 0.52;
        b.box('dark', 0, cy, 0.002, width, height, 0.004, { skip: ['nz', 'px', 'nx', 'py', 'ny'] });
        louvres(b, 'metal', 0, cy, 0.005, width, height, { pitch: 0.065, depth: 0.022, tint: 0xa6aeb6, maxBlades: 10 });
        frame(b, 'metal', 0, cy, 0, width, height, 0.035, 0.032);
        return;
      }
      const seams = spread(faceWidth, 0.9).slice(1, -1);
      for (const x of seams) b.box('white', x, plinth + bodyHeight / 2, 0.008, 0.022, bodyHeight - 0.03, 0.016, { skip: ['nz', 'py', 'ny'], ao: 0.2 });
      const panelWidth = faceWidth / (seams.length + 1) - 0.14;
      for (let i = 0; i <= seams.length; i++) {
        crossPanel(b, 'white', -faceWidth / 2 + (faceWidth / (seams.length + 1)) * (i + 0.5), cy, 0.003, panelWidth, bodyHeight - 0.16,
          { rise: 0.018, tint: 0xf1f3f5, ao: 0.08 });
      }
    });
  }
}

/** Low red housing with white end caps and a tread pad on top, where the hands plant. */
export function vaultBlock(b: GeometryBatcher, w: number, h: number, d: number): void {
  const end = Math.min(0.16, w * 0.12);
  const foot = Math.min(0.08, h * 0.1);
  const body = w - end * 2;
  standingShade(b, 0, 0, w - 0.04, d - 0.04, 0.52);

  for (const x of spread(body - 0.2, 1.6)) b.block('dark', x, 0, 0, 0.12, foot, d - 0.12, { skip: ['py', 'ny'] });
  bevelBlock(b, 'red', 0, foot, 0, body + 0.02, h - foot, d - 0.03, { bevel: 0.035, ao: 0.28 });
  for (const side of [-1, 1]) {
    bevelBlock(b, 'white', side * (w / 2 - end / 2), 0, 0, end, h, d, { bevel: 0.025, ao: 0.2, skip: ['ny'] });
  }

  // Tread pad: dark strip with raised ribs.
  const padWidth = body - 0.16, padDepth = Math.min(0.34, d * 0.55);
  b.box('dark', 0, h + 0.003, 0, padWidth, 0.006, padDepth, { skip: ['ny'] });
  const ribs = Math.max(2, Math.round(padDepth / 0.07));
  for (let i = 0; i < ribs; i++) {
    b.box('dark', 0, h + 0.009, -padDepth / 2 + (padDepth / ribs) * (i + 0.5), padWidth - 0.04, 0.008, 0.022, { skip: ['ny', 'px', 'nx'], tint: 0xffffff });
  }

  // An odd number of bays keeps the chevrons symmetrical.
  const bayCount = Math.round((body / 1.3 - 1) / 2) * 2 + 1;
  const bays = Array.from({ length: bayCount + 1 }, (_, i) => -body / 2 + (body * i) / bayCount);
  for (const side of ['front', 'back'] as const) {
    onSide(b, side, w, d - 0.03, () => {
      const middle = foot + (h - foot) / 2;
      for (const x of bays.slice(1, -1)) {
        b.box('red', x, middle, 0.006, 0.05, h - foot - 0.08, 0.012, { skip: ['nz', 'py', 'ny'], tint: DEEP_RED, ao: 0.25 });
      }
      // Quiet "over" chevrons, one pair every other bay.
      const size = Math.min(0.46, (h - foot) * 0.52);
      const tip = middle + size * 0.36;
      for (let i = (bayCount - 1) / 2 % 2; i < bayCount; i += 2) {
        const x = (bays[i] + bays[i + 1]) / 2;
        plate(b, 'white', chevron(x, tip, size, size * 0.42, size * 0.15), 0, 0.008);
        plate(b, 'white', chevron(x, tip - size * 0.32, size, size * 0.42, size * 0.15), 0, 0.008);
      }
    });
  }
}

/** Seam collar around a rectangular duct that runs along local x. */
function ductCollar(b: GeometryBatcher, material: MaterialKey, x: number, bottom: number, h: number, d: number, tint?: number): void {
  bevelBox(b, material, x, bottom + h / 2, 0, 0.05, h, d, { bevel: 0.01, tint });
}

/**
 * The straight duct body along local x: cross-broken sheet-metal sections
 * between collars. `h` and `d` are the outer size including the collars.
 */
function ductBody(b: GeometryBatcher, w: number, bottom: number, h: number, d: number, accent: Accent): void {
  const red = accent === 'red';
  const inset = 0.03;
  const bodyH = h - inset * 2, bodyD = d - inset * 2;
  const mid = bottom + h / 2;
  const collars = spread(w - 0.05, 1.45);
  const band = Math.min(0.24, h * 0.42);

  b.box('metal', 0, mid, 0, w - 0.02, bodyH, bodyD, { ao: 0.12, skip: red ? ['ny'] : [] });
  if (red) {
    b.box('red', 0, bottom + inset + band / 2, 0, w - 0.03, band + 0.008, bodyD + 0.012, { skip: ['px', 'nx', 'py'] });
  }
  collars.forEach((x, i) => {
    ductCollar(b, 'metal', x, bottom, h, d);
    if (red) bevelBox(b, 'red', x, bottom + inset / 2 + band / 2, 0, 0.056, band + inset + 0.004, d + 0.006, { bevel: 0.01, tint: i === 0 || i === collars.length - 1 ? undefined : DEEP_RED });
  });

  const section = collars[1] - collars[0];
  for (let i = 0; i < collars.length - 1; i++) {
    const cx = (collars[i] + collars[i + 1]) / 2;
    const panel = section - 0.1;
    for (const side of ['front', 'back'] as const) {
      const low = red ? bottom + inset + band + 0.03 : bottom + inset + 0.03;
      const high = bottom + h - inset - 0.03;
      onSide(b, side, w, bodyD, () => crossPanel(b, 'metal', side === 'back' ? cx : -cx, (low + high) / 2, 0.002, panel, high - low, { rise: 0.02 }));
    }
    const top = bottom + h - inset;
    b.at(cx, top, 0, 0, () => crossPanel(b, 'metal', 0, 0, 0.002, panel, bodyD - 0.06, { rise: 0.02, matrix: FLOOR }));
  }
  for (const side of ['left', 'right'] as const) {
    onSide(b, side, w, d, () => {
      const seams = spread(bodyD, 1.5);
      const bay = seams[1] - seams[0];
      const low = red ? bottom + inset + band + 0.05 : bottom + inset + 0.04;
      const high = bottom + h - inset - 0.04;
      for (let i = 0; i < seams.length - 1; i++) {
        if (i > 0) b.box('metal', seams[i], (low + high) / 2, 0.006, 0.05, high - low + 0.06, 0.012, { skip: ['nz', 'py', 'ny'] });
        crossPanel(b, 'metal', seams[i] + bay / 2, (low + high) / 2, 0.002, bay - 0.12, high - low, { rise: 0.02, tint: 0xd6dce2 });
      }
    });
  }
}

/** Square post on a bolted base plate, up to `top`. */
function dockedPost(b: GeometryBatcher, x: number, z: number, top: number, size: number): void {
  bevelBlock(b, 'metal', x, 0, z, size + 0.1, 0.018, size + 0.1, { bevel: 0.005, tint: SHADED_METAL, skip: ['ny'] });
  bevelBlock(b, 'metal', x, 0.018, z, size, top - 0.018, size, { bevel: 0.008, ao: 0.2, skip: ['ny', 'py'] });
  for (const side of [-1, 1]) bolt(b, 'metal', x + side * (size / 2 + 0.026), 0.018, z + side * (size / 2 + 0.026), 0.013, MID_GREY);
}

/** Horizontal duct across local x with its underside at `clearance`, carried by a slim frame at each end. */
export function overheadDuct(
  b: GeometryBatcher, w: number, clearance: number, h: number, d: number,
  options: { accent?: Accent; legInset?: number } = {},
): void {
  const legX = w / 2 - Math.min(0.3, options.legInset ?? 0.18);
  const legZ = Math.max(0.05, d / 2 - 0.07);
  ductBody(b, w, clearance, h, d, options.accent ?? 'none');

  for (const side of [-1, 1]) {
    const x = side * legX;
    for (const z of [-legZ, legZ]) dockedPost(b, x, z, clearance, 0.06);
    // Saddle strap over the duct, and a brace that stays inside the frame.
    b.box('dark', x, clearance + h - 0.006, 0, 0.045, 0.012, d - 0.05, { skip: ['ny'] });
    for (const z of [-1, 1]) b.box('dark', x, clearance + h / 2, z * (d / 2 - 0.022), 0.045, h - 0.02, 0.012, { skip: ['py', 'ny'] });
    if (clearance > 0.7 && d > 0.5) {
      b.rod('metal', { x, y: 0.12, z: -legZ }, { x, y: clearance - 0.1, z: legZ }, 0.012, { segments: 6, caps: false, tint: SHADED_METAL });
      b.rod('metal', { x, y: 0.12, z: legZ }, { x, y: clearance - 0.1, z: -legZ }, 0.012, { segments: 6, caps: false, tint: SHADED_METAL });
    }
    b.contact(x, 0, 0, 0.12, d, { strength: 0.34, spread: 0.4 });
  }
}

/** Thickness of the side skirts of `ductTunnel`; the clear inner width is `w - 2 * TUNNEL_SKIRT`. */
export const TUNNEL_SKIRT = 0.1;

/** Long duct along local z to slide through: skirts on both sides with light slots under the duct. */
export function ductTunnel(
  b: GeometryBatcher, w: number, clearance: number, h: number, d: number, options: { accent?: Accent } = {},
): void {
  const accent = options.accent ?? 'none';
  b.at(0, 0, 0, Math.PI / 2, () => ductBody(b, d, clearance, h, w, accent));

  const posts = spread(d - 0.1, 1.45);
  const slot = Math.min(0.26, clearance * 0.24);
  const skirtTop = clearance - slot;
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - TUNNEL_SKIRT / 2);
    for (const z of posts) {
      bevelBlock(b, 'metal', x, 0, z, TUNNEL_SKIRT, clearance, 0.1, { bevel: 0.012, ao: 0.25, skip: ['ny', 'py'] });
    }
    for (let i = 0; i < posts.length - 1; i++) {
      const cz = (posts[i] + posts[i + 1]) / 2;
      const length = posts[i + 1] - posts[i] - 0.1;
      bevelBlock(b, 'metal', x, 0.05, cz, TUNNEL_SKIRT - 0.05, skirtTop - 0.05, length + 0.01, { bevel: 0.01, ao: 0.3 });
      for (const y of [skirtTop * 0.36, skirtTop * 0.68]) {
        b.box('metal', x, y, cz, TUNNEL_SKIRT - 0.026, 0.03, length, { skip: ['pz', 'nz'], tint: SHADED_METAL });
      }
      b.box('dark', x, 0.025, cz, TUNNEL_SKIRT - 0.07, 0.05, length, { skip: ['pz', 'nz', 'ny', 'py'] });
    }
    b.contact(x, 0, 0, TUNNEL_SKIRT, d, { strength: 0.45, spread: 0.45 });
  }

  if (accent !== 'red') return;
  for (const side of ['front', 'back'] as const) {
    onSide(b, side, w, d, () => {
      for (const x of [-1, 1]) bevelBlock(b, 'red', x * (w / 2 - TUNNEL_SKIRT / 2), 0, -0.048, TUNNEL_SKIRT + 0.012, clearance + 0.01, 0.112, { bevel: 0.014, ao: 0.2, skip: ['ny', 'py'] });
    });
  }
  // Floor stripes lead into both mouths.
  for (const direction of [0, Math.PI]) {
    b.at(0, 0, 0, direction, () => {
      const inner = w / 2 - TUNNEL_SKIRT;
      floorPaint(b, 'red', rectangle(-inner, -d / 2 - 0.12, inner, -d / 2 - 0.02));
    });
  }
}

const DOOR_WIDTH = 0.98;

/** Door leaf, frame and hardware on the current wall plane. */
function doorSet(b: GeometryBatcher, height: number, red: boolean): void {
  const paint: MaterialKey = red ? 'red' : 'white';
  const w = DOOR_WIDTH;
  const mid = height / 2;
  frame(b, red ? 'red' : 'metal', 0, mid, 0, w, height, 0.07, 0.055, red ? DEEP_RED : SHADED_METAL);
  b.box('dark', 0, mid, 0.002, w, height, 0.004, { skip: ['nz', 'px', 'nx', 'py', 'ny'] });
  bevelBox(b, paint, 0, mid + 0.006, 0.016, w - 0.02, height - 0.026, 0.028, { bevel: 0.008, ao: 0.12, skip: ['nz'] });
  // Pressed panels around a slim wired-glass window.
  const low = 0.34, sash = height * 0.55;
  plate(b, paint, rectangle(-w / 2 + 0.12, low, w / 2 - 0.12, sash - 0.1), 0.03, 0.01, { bevel: 0.009, tint: red ? 0xf0e8e8 : 0xeef0f2 });
  frame(b, paint, 0.2, (sash + height - 0.16) / 2, 0.03, 0.17, height - 0.16 - sash, 0.028, 0.012, red ? DEEP_RED : SHADED_METAL);
  b.box('window', 0.2, (sash + height - 0.16) / 2, 0.032, 0.17, height - 0.16 - sash, 0.006, { skip: ['nz', 'px', 'nx', 'py', 'ny'] });
  plate(b, 'metal', rectangle(-w / 2 + 0.03, 0.03, w / 2 - 0.03, 0.27), 0.03, 0.005, { tint: SHADED_METAL });
  // Push bar, lock plate, hinges, closer.
  const bar = height * 0.49;
  for (const x of [-1, 1]) bevelBox(b, 'dark', x * (w / 2 - 0.1), bar, 0.058, 0.055, 0.075, 0.06, { bevel: 0.008, skip: ['nz'] });
  b.rod('metal', { x: -w / 2 + 0.1, y: bar, z: 0.076 }, { x: w / 2 - 0.1, y: bar, z: 0.076 }, 0.017, { segments: 8 });
  for (const y of [0.24, mid, height - 0.22]) b.rod('metal', { x: w / 2 + 0.004, y: y - 0.055, z: 0.046 }, { x: w / 2 + 0.004, y: y + 0.055, z: 0.046 }, 0.013, { segments: 6 });
  bevelBox(b, 'dark', 0.26, height - 0.075, 0.056, 0.26, 0.05, 0.05, { bevel: 0.007, skip: ['nz'] });
}

/** Roof access hut: panelled walls on a plinth, coping, door with canopy and lamp. The canopy reaches 0.55 m out above head height. */
export function stairHut(
  b: GeometryBatcher, w: number, h: number, d: number,
  options: { door?: 'red' | 'white'; doorSide?: 'front' | 'back' } = {},
): void {
  const doorSide = options.doorSide ?? 'back';
  const red = options.door === 'red';
  const inset = 0.045;
  const wallW = w - inset * 2, wallD = d - inset * 2;
  const plinth = 0.16, coping = 0.15;
  const wallTop = h - coping;
  const doorHeight = Math.min(2.08, h - 0.5);

  b.contact(0, 0, 0, w, d, { strength: 0.52, spread: 0.7 });
  bevelBlock(b, 'white', 0, 0, 0, w - 0.02, plinth, d - 0.02, { bevel: 0.012, tint: CONCRETE, ao: 0.25, skip: ['ny'] });
  b.block('white', 0, plinth, 0, wallW, wallTop - plinth, wallD, { ao: 0.12, skip: ['ny', 'py'] });

  // Coping ring with the roof membrane set just below its edge.
  const lip = 0.14;
  for (const side of [-1, 1]) {
    bevelBlock(b, 'white', 0, wallTop, side * (d / 2 - lip / 2), w, coping, lip, { bevel: 0.018 });
    bevelBlock(b, 'white', side * (w / 2 - lip / 2), wallTop, 0, lip, coping, d - lip * 2 + 0.03, { bevel: 0.018 });
  }
  b.block('roof', 0, wallTop + 0.02, 0, w - lip * 2 + 0.02, coping - 0.06, d - lip * 2 + 0.02, { skip: ['px', 'nx', 'pz', 'nz'] });

  for (const side of SIDES) {
    onSide(b, side, wallW, wallD, (faceWidth) => {
      const wallHeight = wallTop - plinth;
      lipShade(b, -faceWidth / 2, faceWidth / 2, wallTop, 0.38, 0, 0.42);
      const isDoorSide = side === doorSide;
      for (const x of spread(faceWidth, 1.25).slice(1, -1)) {
        if (isDoorSide && Math.abs(x) < DOOR_WIDTH / 2 + 0.12) continue;
        b.box('white', x, plinth + wallHeight / 2, 0.006, 0.03, wallHeight, 0.012, { skip: ['nz', 'py', 'ny'], tint: 0xe2e6ea, ao: 0.12 });
      }
      if (isDoorSide) {
        doorway(doorHeight, faceWidth);
      } else if (side === 'left' || side === 'right') {
        const cy = plinth + wallHeight * 0.7;
        const width = Math.min(0.8, faceWidth * 0.5), height = Math.min(0.5, wallHeight * 0.24);
        louvres(b, 'metal', 0, cy, 0.004, width, height, { pitch: 0.06, depth: 0.026, tint: 0xa6aeb6 });
        frame(b, 'metal', 0, cy, 0, width, height, 0.04, 0.036);
      } else {
        const x = faceWidth / 2 - 0.2;
        bentPipe(b, 'metal', [{ x, y: wallTop - 0.02, z: 0.045 }, { x, y: 0.2, z: 0.045 }, { x, y: 0.09, z: 0.16 }], 0.036, { segments: 8, bend: 0.07 });
        for (const y of [wallTop * 0.35, wallTop * 0.75]) b.box('dark', x, y, 0.04, 0.1, 0.035, 0.084, { skip: ['nz'] });
      }
    });
  }

  function doorway(height: number, faceWidth: number): void {
    // Threshold step; the plinth is cut visually by the door standing in front of it.
    b.box('white', 0, 0.03, 0.12, DOOR_WIDTH + 0.3, 0.06, 0.24, { tint: CONCRETE, skip: ['ny', 'nz'], ao: 0.2 });
    b.contact(0, 0, 0.12, DOOR_WIDTH + 0.3, 0.24, { strength: 0.3, spread: 0.3 });
    b.at(0, 0.06, 0.03, 0, () => doorSet(b, height - 0.06, red));

    const canopyY = height + 0.13;
    bevelBox(b, red ? 'red' : 'white', 0, canopyY + 0.04, 0.275, DOOR_WIDTH + 0.55, 0.075, 0.55, { bevel: 0.014, skip: ['nz'] });
    for (const x of [-1, 1]) {
      b.box('dark', x * (DOOR_WIDTH / 2 + 0.2), canopyY - 0.01, 0.25, 0.035, 0.035, 0.46, { skip: ['nz'] });
    }
    lipShade(b, -DOOR_WIDTH / 2 - 0.25, DOOR_WIDTH / 2 + 0.25, canopyY, 0.3, 0.001, 0.45);

    // Bulkhead lamp beside the door, with its conduit going up to the coping.
    const lampX = -DOOR_WIDTH / 2 - 0.32;
    if (faceWidth / 2 + lampX > 0.12) {
      const lampY = height - 0.24;
      bevelBox(b, 'dark', lampX, lampY, 0.03, 0.16, 0.26, 0.06, { bevel: 0.018, skip: ['nz'] });
      bevelBox(b, 'white', lampX, lampY, 0.07, 0.08, 0.16, 0.04, { bevel: 0.022, skip: ['nz'], tint: 0xfff0cc });
      b.rod('metal', { x: lampX, y: lampY + 0.1, z: 0.016 }, { x: lampX, y: wallTop, z: 0.016 }, 0.012, { segments: 6, caps: false });
    }
    // Key switch box on the hinge side.
    const boxX = DOOR_WIDTH / 2 + 0.3;
    if (faceWidth / 2 - boxX > 0.1) {
      bevelBox(b, 'metal', boxX, 1.25, 0.025, 0.13, 0.19, 0.05, { bevel: 0.01, skip: ['nz'] });
      b.box('dark', boxX, 1.27, 0.052, 0.05, 0.05, 0.008, { skip: ['nz'] });
    }
  }
}
