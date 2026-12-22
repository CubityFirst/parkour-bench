import * as THREE from 'three';
import { TAU } from '../../util/math';
import { band, bevelBox, chevron, creasedPanel, lathe, louvreField, polygon, stroke } from './props-geometry';
import { at, facing, PieceKit, type Point } from './props-kit';
import { RED, TINT } from './props-materials';
import type { PieceBuilder, PieceBuilders } from './types';

/**
 * The red objects the runner jumps, vaults, slides under and takes off from. They share one sign
 * language in white: chevrons point the way past the object (up = over it, down = under it).
 */

/** Turns a lathed part (axis +Y) so that its axis points along +X. */
const ALONG_X = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);
/** The same, with the centre of a partial arc pointing up. */
const ALONG_X_CROWN_UP = new THREE.Matrix4().makeBasis(
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 1, 0),
);

/** Low pipe run lying across the route, axis along X. The flanges touch the collider box. */
const pipe: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { red, paint } = kit.materials;
  const { steel } = kit.own;
  const radius = kit.h / 2;
  const barrel = radius - 0.035;
  const half = kit.w / 2;
  /** Turned parts: placed along the pipe, their axis pointing towards +X. */
  const onPipe = (x: number) => at(x, radius, 0).multiply(ALONG_X);

  kit.contact(0, 0, kit.w - 0.1, 0.12, 0.42, 0.6);
  kit.part(red, lathe([[barrel, 0], [barrel, kit.w - 0.08]], { segments: 26 }), onPipe(-half + 0.04), { ao: 0.5 });

  const lengths = Math.max(2, Math.round(kit.w / 2.9));
  const pitch = (kit.w - 0.1) / lengths;
  for (let i = 0; i <= lengths; i++) {
    const x = -half + 0.05 + i * pitch;
    const end = i === 0 || i === lengths;
    // A joint is two flanges with a dark gasket between them; the ends are closed by a blind flange.
    for (const side of end ? [i === 0 ? 1 : -1] : [-1, 1]) {
      kit.part(red, band(barrel, radius, 0.05, 26, 0.01), onPipe(x + side * 0.03 - 0.025), { color: RED.frame });
      const neck: [number, number][] = side > 0 ? [[barrel + 0.02, 0], [barrel, 0.03]] : [[barrel, 0], [barrel + 0.02, 0.03]];
      kit.part(red, lathe(neck, { segments: 26 }), onPipe(x + (side > 0 ? 0.055 : -0.085)));
    }
    kit.part(paint, lathe([[radius - 0.018, 0], [radius - 0.018, 0.012]], { segments: 26 }), onPipe(x - 0.006), { color: TINT.black });
    for (let k = 0; k < 10; k++) {
      const angle = ((k + 0.5) / 10) * TAU;
      const r = radius - 0.018;
      const [y, z] = [radius + Math.cos(angle) * r, Math.sin(angle) * r];
      kit.rod(steel, [x - 0.066, y, z], [x + 0.066, y, z], 0.012, { segments: 6, color: TINT.steel });
    }
    if (end) {
      const outward = i === 0 ? -1 : 1;
      const cover = lathe([[radius, 0], [radius, 0.03], [radius * 0.55, 0.045], [0, 0.05]], { segments: 26 });
      kit.part(red, cover.applyMatrix4(new THREE.Matrix4().makeRotationZ(outward < 0 ? Math.PI : 0)), onPipe(x), { color: RED.frame });
      continue;
    }
    // White marker bands left and right of every joint.
    for (const side of [-1, 1]) {
      const band = lathe([[barrel + 0.003, 0], [barrel + 0.003, 0.09]], { segments: 26 });
      kit.part(kit.own.sign, band, onPipe(x + side * 0.24 - 0.045), { ao: 0.5 });
    }
  }

  // Saddles: a steel foot and a strap over the pipe in the middle of every length.
  for (let i = 0; i < lengths; i++) {
    const x = -half + 0.05 + (i + 0.5) * pitch;
    kit.box(steel, x, 0, 0, 0.22, 0.035, kit.d + 0.04, { color: TINT.mid });
    for (const side of [-1, 1]) {
      const cheek = polygon([[0, 0], [0.2, 0], [0.07, 0.2], [0, 0.12]]);
      const geometry = new THREE.ExtrudeGeometry(cheek, { depth: 0.1, bevelEnabled: false }).translate(0.06, 0, -0.05);
      kit.part(steel, geometry, at(x, 0.035, 0, side * Math.PI / 2), { color: TINT.mid });
      kit.bolt(steel, facing.up(x - 0.07, 0.036, side * (kit.d / 2 - 0.02)), 0.018, TINT.steel);
      kit.bolt(steel, facing.up(x + 0.07, 0.036, side * (kit.d / 2 - 0.02)), 0.018, TINT.steel);
    }
    const strap = lathe(
      [[barrel, -0.035], [barrel + 0.012, -0.035], [barrel + 0.012, 0.035], [barrel, 0.035]],
      { segments: 20, arc: TAU * 0.62 },
    );
    kit.part(steel, strap, at(x, radius, 0).multiply(ALONG_X_CROWN_UP), { color: TINT.steel });
  }
};

/** Rectangular duct at slide height. Everything about it says "below": white lip, chevrons down. */
const overheadDuct: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  kit.grounded = false;
  const { red, paint } = kit.materials;
  const { sign, steel } = kit.own;
  const { w, h, d } = kit;
  const lip = 0.15;
  const skin = 0.055;
  // An odd number of lengths keeps one panel, and with it the sign, in the middle of the route.
  const lengths = Math.max(3, 2 * Math.round((w / 1.95 - 1) / 2) + 1);
  const pitch = w / lengths;

  for (let i = 0; i < lengths; i++) {
    const x = -w / 2 + (i + 0.5) * pitch;
    const width = pitch - 0.05;
    const height = h - lip - 0.03;
    const middle = lip + height / 2;
    const signed = i === (lengths - 1) / 2;
    const rise = signed ? 0.001 : 0.045;
    kit.part(red, creasedPanel(width + 0.05, height, rise), facing.front(x, middle, d / 2 - skin));
    kit.part(red, creasedPanel(width + 0.05, height, rise), facing.back(x, middle, -d / 2 + skin));
    kit.part(red, creasedPanel(width + 0.05, d - 0.06, 0.022), facing.up(x, h - 0.03, 0));
    kit.part(red, creasedPanel(width + 0.05, d - 0.06, 0.001), facing.down(x, 0.02, 0));
    if (signed) {
      for (const k of [0, 1]) {
        const y = middle - height * 0.36 + k * height * 0.34;
        // Tip down: the drawing is turned upside down.
        const mark = new THREE.ShapeGeometry(chevron(0.95, height * 0.26, height * 0.17)).rotateZ(Math.PI);
        kit.paint(sign, mark, facing.front(x, y, d / 2 - skin + 0.004));
        kit.paint(sign, mark.clone(), facing.back(x, y, -d / 2 + skin - 0.004));
      }
    }
  }

  // Flanged joints around the duct.
  for (let i = 0; i <= lengths; i++) {
    const end = i === 0 || i === lengths;
    const width = end ? 0.09 : 0.075;
    const x = THREE.MathUtils.clamp(-w / 2 + i * pitch, -w / 2 + width / 2, w / 2 - width / 2);
    for (const side of [-1, 1]) {
      const z = side * (d / 2 - 0.03);
      kit.box(red, x, lip - 0.01, z, width, h - lip + 0.01, 0.06, { color: RED.frame, bevel: 0.01 });
      for (let k = 0; k < 4; k++) {
        const y = lip + 0.1 + ((h - lip - 0.2) * k) / 3;
        kit.bolt(steel, side > 0 ? facing.front(x, y, d / 2) : facing.back(x, y, -d / 2), 0.014, TINT.light);
      }
    }
    kit.box(red, x, h - 0.045, 0, width, 0.045, d - 0.1, { color: RED.frame, bevel: 0.01 });
    kit.box(red, x, 0, 0, width, 0.035, d - 0.1, { color: RED.frame, bevel: 0.008 });
  }

  // The white lip along both lower edges, with red hazard bars slanting towards the middle.
  for (const side of [-1, 1]) {
    const z = side * (d / 2 - 0.035);
    kit.box(paint, 0, 0, z, w, lip, 0.07, { color: TINT.white, bevel: 0.016 });
    const bars = Math.floor((w / 2 - 0.35) / 0.44);
    for (let k = 0; k < bars; k++) {
      for (const half of [-1, 1]) {
        const x = 0.35 + k * 0.44;
        const slant = lip - 0.034;
        const bar = polygon([[x, 0], [x + 0.17, 0], [x + 0.17 + slant, slant], [x + slant, slant]].map(([px, py]) => [px * half, py]));
        kit.paint(kit.materials.decalRed, bar, side > 0 ? facing.front(0, 0.017, d / 2 + 0.002) : facing.back(0, 0.017, -d / 2 - 0.002));
      }
    }
  }

  // Open ends are closed by a louvred cap.
  for (const side of [-1, 1]) {
    const place = side > 0 ? facing.right : facing.left;
    kit.part(red, louvreField(d - 0.1, h - 0.08, 0.05, 9), place(side * (w / 2 - 0.06), h / 2, 0), { color: RED.frame });
  }
};

/** Slim support. Route posts carry the low ducts; tall neutral ones carry free-standing walls. */
const post: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { w, h, d } = kit;
  if (piece.route) {
    const { red } = kit.materials;
    const { steel } = kit.own;
    kit.contact(0, 0, w + 0.06, d + 0.06, 0.32, 0.5);
    kit.box(red, 0, 0, 0, w + 0.06, 0.035, d + 0.06, { color: RED.frame });
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) kit.bolt(steel, facing.up(x * (w / 2 - 0.03), 0.035, z * (d / 2 - 0.02)), 0.022, TINT.steel);
    }
    // I-section: two flanges facing the runner and a web between them.
    for (const z of [-1, 1]) kit.box(red, 0, 0.035, z * (d / 2 - 0.0275), w, h - 0.035, 0.055, { bevel: 0.012 });
    kit.box(red, 0, 0.035, 0, 0.06, h - 0.035, d - 0.1, { color: RED.deep });
    kit.box(red, 0, h - 0.04, 0, w, 0.04, d, { color: RED.frame });
    for (const y of [0.035, h - 0.2]) kit.box(red, 0, y, 0, w - 0.06, 0.02, d - 0.1, { color: RED.frame });
    kit.paint(kit.own.sign, new THREE.PlaneGeometry(w - 0.05, 0.1), facing.front(0, h * 0.62, d / 2 + 0.003));
    kit.paint(kit.own.sign, new THREE.PlaneGeometry(w - 0.05, 0.1), facing.back(0, h * 0.62, -d / 2 - 0.003));
    return;
  }

  const { paint } = kit.materials;
  const { steel } = kit.own;
  kit.contact(0, 0, w + 0.3, d + 0.3, 0.6, 0.5);
  kit.box(paint, 0, 0, 0, w + 0.3, 0.12, d + 0.3, { color: TINT.mid });
  kit.box(paint, 0, 0.1, 0, w, h - 0.1, d, { color: TINT.light, bevel: 0.05 });
  const away = leanAwayFromWall(kit);
  for (let y = 4; y < h - 1; y += 4) {
    kit.box(steel, 0, y - 0.18, 0, w + 0.06, 0.36, d + 0.06, { color: TINT.steel, bevel: 0.02 });
  }
  // Raking shores down to the roof the post stands on.
  for (const [top, foot] of [[h * 0.78, 4.6], [h * 0.42, 2.8]]) {
    kit.bar(paint, [away * w * 0.5, top, 0], [away * foot, 0.1, 0], 0.26, { color: TINT.light, bevel: 0.03 });
    kit.box(paint, away * foot, 0, 0, 0.8, 0.16, 0.6, { color: TINT.mid });
  }
};

/** Local X direction pointing away from the wall panel that stands next to a post. */
function leanAwayFromWall({ piece, context }: PieceKit): number {
  const [rightX, rightZ] = [Math.cos(piece.yaw), -Math.sin(piece.yaw)];
  let nearest = Infinity;
  let direction = -1;
  for (const wall of context.level.pieces) {
    if (wall.kind !== 'wallPanel') continue;
    const across = (wall.x - piece.x) * rightX + (wall.z - piece.z) * rightZ;
    const distance = Math.hypot(wall.x - piece.x, wall.z - piece.z);
    if (distance >= nearest) continue;
    nearest = distance;
    direction = across > 0 ? -1 : 1;
  }
  return direction;
}

/** Waist-high unit: louvred cabinets under a dark grip pad for the hands. */
const vaultBox: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { red, paint } = kit.materials;
  const { sign } = kit.own;
  const { w, h, d } = kit;
  const plinth = 0.1;
  const skin = 0.03;
  const bodyTop = h - 0.02;

  kit.contact(0, 0, w - 0.12, d - 0.14, 0.5, 0.55);
  kit.box(paint, 0, 0, 0, w - 0.12, plinth + 0.02, d - 0.14, { color: TINT.black });

  // Three cabinets: louvres left and right, the sign on a wider one in the middle.
  const side = (w - 0.03) * 0.31;
  const centre = w - 0.03 - side * 2;
  for (const [x, width] of [[-(centre + side) / 2, side], [0, centre], [(centre + side) / 2, side]]) {
    kit.box(red, x, plinth, 0, width - 0.018, bodyTop - plinth, d - skin * 2, { bevel: 0.055 });
    for (const back of [false, true]) {
      const face = (y: number, out: number) =>
        back ? facing.back(x, y, -(d / 2 - skin) - out) : facing.front(x, y, d / 2 - skin + out);
      if (x !== 0) {
        const [fieldW, fieldH] = [width - 0.42, h - plinth - 0.42];
        const middle = plinth + 0.13 + fieldH / 2;
        kit.part(red, louvreField(fieldW, fieldH, 0.024, 6), face(middle, 0.006));
        const [fx, fy] = [fieldW / 2 + 0.03, fieldH / 2 + 0.03];
        kit.paint(red, stroke([[-fx, -fy], [fx, -fy], [fx, fy], [-fx, fy]], 0.05, true), face(middle, 0.008), RED.frame);
      } else {
        const tall = h - plinth - 0.34;
        for (const k of [0, 1]) {
          kit.paint(sign, chevron(0.95, tall * 0.34, tall * 0.23), face(plinth + 0.13 + tall * (1 - k * 0.42), 0.003));
        }
      }
      // White line right below the rounded edge the hands go to.
      kit.paint(sign, new THREE.PlaneGeometry(width - 0.13, 0.035), face(bodyTop - 0.1, 0.003));
    }
  }
  kit.box(red, 0, plinth + 0.03, 0, w - 0.2, bodyTop - plinth - 0.1, d - 0.2, { color: RED.gap });

  // Grip pad: anti-slip strips flush with the top of the collider.
  const strips = 5;
  const padDepth = d - 0.26;
  for (let i = 0; i < strips; i++) {
    const z = (i - (strips - 1) / 2) * (padDepth / strips);
    kit.box(paint, 0, h - 0.032, z, w - 0.3, 0.032, padDepth / strips - 0.022, { color: TINT.black, bevel: 0.008 });
  }
};

/** Sprung steel launch ramp: rises linearly from 0 at local +Z to h at local -Z, like its collider. */
const ramp: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { red, paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h, d } = kit;
  const pitch = Math.atan2(h, d);
  const length = Math.hypot(h, d);
  const deck = 0.06;
  /** Height of the running surface. */
  const surface = (z: number): number => h * (0.5 - z / d);
  /** Placement on the slope: `along` metres up from its middle, `below` metres under the surface. */
  const onDeck = (x: number, along: number, below: number) =>
    at(x, h / 2, 0, 0, pitch).multiply(at(0, -below, -along));

  // The shadow stops at the roof edge the ramp stands on.
  kit.contact(0, 0.2, w - 0.2, d - 0.6, 0.35, 0.55);
  kit.part(red, bevelBox(w, deck, length, 0.012), onDeck(0, 0, deck / 2), { ao: 0 });
  // Rolled lip at the top end: the last thing the foot touches.
  kit.rod(red, [-w / 2, h - 0.045, -d / 2 + 0.045], [w / 2, h - 0.045, -d / 2 + 0.045], 0.045, { segments: 10, color: RED.frame });

  // Signage on the deck: edge lines and chevrons pointing off the lip.
  const flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  const onSurface = (x: number, along: number) => onDeck(x, along, -0.004).multiply(flat);
  for (const x of [-1, 1]) {
    kit.paint(kit.own.sign, new THREE.PlaneGeometry(0.07, length - 0.3), onSurface(x * (w / 2 - 0.16), 0));
  }
  for (const along of [-0.75, 0.3, 1.35]) {
    kit.paint(kit.own.sign, chevron(1.7, 0.62, 0.36), onSurface(0, along + 0.35));
  }

  // Frame, springs and side cheeks below the deck.
  const [low, high] = [d / 2 - 0.55, -d / 2 + 0.12];
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.06);
    kit.bar(red, [x, 0.05, low], [x, 0.05, -d / 2 + 0.04], 0.1, { color: RED.frame });
    kit.bar(red, [x, surface(low) - 0.11, low], [x, surface(high) - 0.11, high], 0.08, { color: RED.frame });
    // Dark cheek plate behind the springs. Drawn along the running direction, which is +X on the right face.
    const cheek = polygon(
      [[low, 0], [high, 0], [high, surface(high) - 0.1], [low, surface(low) - 0.1]].map(([z, y]) => [-side * z, y]),
    );
    const place = side > 0 ? facing.right : facing.left;
    kit.part(red, new THREE.ShapeGeometry(cheek), place(side * (w / 2 - 0.42), 0, 0), { color: RED.gap });
    // Toe plate: closes the thin end where the frame no longer fits under the deck.
    const toe = polygon([[d / 2 - 0.05, 0], [low - 0.1, 0], [low - 0.1, surface(low - 0.1) - 0.03]].map(([z, y]) => [-side * z, y]));
    kit.part(red, new THREE.ShapeGeometry(toe), place(side * (w / 2 - 0.015), 0, 0), { color: RED.frame });
    for (const z of [high + 0.03, -0.75, 0.55]) {
      kit.bar(red, [x, 0.08, z], [x, surface(z) - 0.1, z], 0.08);
      if (z < 0.5) {
        const coilX = side * (w / 2 - 0.24);
        kit.hose(steel, coil(coilX, z + 0.14, 0.1, surface(z + 0.14) - deck - 0.02, 0.075), 0.014, { color: TINT.light, segments: 5, steps: 1 });
        kit.box(steel, coilX, 0, z + 0.14, 0.2, 0.1, 0.2, { color: TINT.mid });
      }
    }
    kit.bar(red, [x, 0.1, 0.55], [x, surface(-0.75) - 0.12, -0.75], 0.05, { color: RED.frame });
    kit.bar(red, [x, 0.1, -0.75], [x, surface(high) - 0.14, high + 0.03], 0.05, { color: RED.frame });
  }
  // The back is closed: nobody can walk in under the deck.
  kit.part(red, louvreField(w - 0.3, h - 0.3, 0.04, 8), facing.back(0, 0.1 + (h - 0.3) / 2, high), { color: RED.deep });
  kit.box(paint, 0, 0, high + 0.05, w - 0.1, 0.1, 0.1, { color: TINT.black });
};

/** Points of a coil spring around a vertical axis. */
function coil(x: number, z: number, y0: number, y1: number, radius: number): Point[] {
  const turns = Math.max(2, Math.round((y1 - y0) / 0.11));
  const steps = turns * 8;
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const angle = (i / 8) * TAU;
    return [x + Math.cos(angle) * radius, y0 + ((y1 - y0) * i) / steps, z + Math.sin(angle) * radius];
  });
}

export const routeBuilders: PieceBuilders = { pipe, overheadDuct, post, vaultBox, ramp };
