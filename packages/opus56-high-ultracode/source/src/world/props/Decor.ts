import * as THREE from 'three';
import type { GeometryBatcher } from '../GeometryBatcher.ts';
import type { MaterialKey } from '../Materials.ts';
import {
  CONCRETE, MID_GREY, SHADED_METAL,
  Patch, bentPipe, bevelBlock, bevelBox, bolt, disc, frame, hash, lathe, lipShade, onSide, plainPane, plate, rectangle, spread,
  standingShade,
} from './shapes.ts';
import type { Point2, Vec3 } from './shapes.ts';

/** Rooftop dressing that is not part of the route. */

/** Round tank on a steel stand, conical lid, ladder. `r` is the outer radius, `h` the total height. */
export function waterTank(b: GeometryBatcher, r: number, h: number): void {
  const stand = Math.min(0.7, h * 0.22);
  const lid = r * 0.3;
  const wallTop = h - lid;
  const legs = r * 0.68;
  const shell = r - 0.03;
  standingShade(b, 0, 0, legs * 2, legs * 2, 0.4, r * 0.6);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    bevelBlock(b, 'metal', x * legs, 0, z * legs, 0.2, 0.025, 0.2, { bevel: 0.006, tint: SHADED_METAL, skip: ['ny'] });
    b.block('metal', x * legs, 0.025, z * legs, 0.09, stand, 0.09, { skip: ['py', 'ny'], ao: 0.25 });
  }
  for (const side of [-1, 1]) {
    b.box('metal', side * legs, stand - 0.05, 0, 0.09, 0.13, legs * 2 + 0.2, { tint: SHADED_METAL });
    b.box('metal', 0, stand - 0.05, side * legs, legs * 2 + 0.2, 0.12, 0.08, { tint: SHADED_METAL });
    b.rod('metal', { x: -legs, y: 0.1, z: side * legs }, { x: legs, y: stand - 0.1, z: side * legs }, 0.014, { segments: 6, caps: false });
  }
  lathe(b, 'white', 0, 0, 0, [[0.01, stand + 0.02], [shell, stand + 0.02]], 28, MID_GREY);
  lathe(b, 'white', 0, 0, 0, [[shell, stand + 0.02], [shell, wallTop]], 28);
  lathe(b, 'white', 0, 0, 0, [[r, wallTop - 0.04], [r, wallTop + 0.01]], 28);
  lathe(b, 'white', 0, 0, 0, [[r, wallTop + 0.01], [r * 0.2, h - 0.07]], 28, 0xf4f6f8);
  lathe(b, 'metal', 0, 0, 0, [[r * 0.2, h - 0.09], [r * 0.2, h - 0.01], [r * 0.17, h], [0.001, h]], 14);
  const hoops = Math.max(2, Math.round((wallTop - stand) / 0.7));
  for (let i = 0; i <= hoops; i++) {
    const y = stand + 0.06 + ((wallTop - stand - 0.16) * i) / hoops;
    lathe(b, 'metal', 0, 0, 0, [[shell, y], [r - 0.008, y + 0.008], [r - 0.008, y + 0.042], [shell, y + 0.05]], 28, SHADED_METAL);
  }
  // Ladder on the +z side, outlet pipe on the -z side.
  const z = r + 0.03;
  for (const x of [-0.19, 0.19]) b.rod('metal', { x, y: 0, z }, { x, y: wallTop + 0.1, z }, 0.018, { segments: 6 });
  for (const y of spread(wallTop - 0.3, 0.32)) b.rod('metal', { x: -0.19, y: y + wallTop / 2, z }, { x: 0.19, y: y + wallTop / 2, z }, 0.012, { segments: 5, caps: false });
  bentPipe(b, 'metal', [{ x: r * 0.3, y: stand + 0.05, z: -r * 0.5 }, { x: r * 0.3, y: 0.16, z: -r * 0.5 }, { x: r * 0.3, y: 0.16, z: -r - 0.04 }], 0.05, { segments: 8 });
}

/** Slim guyed mast with antenna panels, dipoles and a warning light. */
export function antennaMast(b: GeometryBatcher, h: number): void {
  const reach = Math.min(1.1, h * 0.2);
  bevelBlock(b, 'white', 0, 0, 0, 0.6, 0.12, 0.6, { tint: CONCRETE, bevel: 0.015, skip: ['ny'], ao: 0.2 });
  b.contact(0, 0, 0, 0.6, 0.6, { strength: 0.42, spread: 0.45 });
  b.rod('metal', { x: 0, y: 0.12, z: 0 }, { x: 0, y: h * 0.55, z: 0 }, 0.05, { segments: 10 });
  b.rod('metal', { x: 0, y: h * 0.55, z: 0 }, { x: 0, y: h * 0.86, z: 0 }, 0.034, { segments: 8 });
  b.rod('white', { x: 0, y: h * 0.86, z: 0 }, { x: 0, y: h - 0.08, z: 0 }, 0.016, { segments: 6 });
  b.rod('orange', { x: 0, y: h - 0.1, z: 0 }, { x: 0, y: h, z: 0 }, 0.035, { segments: 8 });
  for (const y of [h * 0.3, h * 0.55]) b.rod('metal', { x: 0, y: y - 0.05, z: 0 }, { x: 0, y: y + 0.05, z: 0 }, 0.068, { segments: 10, tint: SHADED_METAL });
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + 0.5;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    b.rod('dark', { x: dx * reach, y: 0.05, z: dz * reach }, { x: dx * 0.05, y: h * 0.55, z: dz * 0.05 }, 0.007, { segments: 4, caps: false });
    b.block('white', dx * reach, 0, dz * reach, 0.18, 0.1, 0.18, { tint: CONCRETE, skip: ['ny'], yaw: -angle });
    // Sector antenna panels.
    b.at(dx * 0.22, h * 0.7, dz * 0.22, Math.PI / 2 - angle, () => {
      bevelBox(b, 'white', 0, 0, 0, 0.17, Math.min(1, h * 0.17), 0.07, { bevel: 0.018 });
      for (const y of [-0.2, 0.2]) b.box('dark', 0, y, -0.11, 0.03, 0.03, 0.16, { skip: ['pz', 'nz'] });
    });
  }
  for (const [y, half] of [[0.44, 0.42], [0.49, 0.34]]) {
    b.rod('metal', { x: -half, y: h * y, z: 0 }, { x: half, y: h * y, z: 0 }, 0.012, { segments: 6 });
    for (const x of [-1, -0.5, 0.5, 1]) b.rod('metal', { x: x * half, y: h * y - 0.14, z: 0 }, { x: x * half, y: h * y + 0.14, z: 0 }, 0.008, { segments: 5 });
  }
}

/** Dish of radius `r` on a short stand, looking up towards -z. */
export function satelliteDish(b: GeometryBatcher, r: number): void {
  const pivot = r * 1.05 + 0.15;
  const depth = r * 0.3;
  bevelBlock(b, 'white', 0, 0, 0, r * 0.9, 0.1, r * 0.9, { tint: CONCRETE, bevel: 0.014, ao: 0.2, skip: ['ny'] });
  b.contact(0, 0, 0, r * 0.9, r * 0.9, { strength: 0.44, spread: 0.5 });
  b.rod('metal', { x: 0, y: 0.1, z: 0.1 * r }, { x: 0, y: pivot, z: 0.1 * r }, 0.05, { segments: 10, tint: SHADED_METAL });

  const curve: Point2[] = Array.from({ length: 6 }, (_, i): Point2 => {
    const t = i / 5;
    return [Math.max(0.001, r * t), depth * t * t];
  });
  const rim = 0.018;
  const outside = new THREE.LatheGeometry(curve.map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const inside = new THREE.LatheGeometry(
    [...curve].reverse().map(([x, y]) => new THREE.Vector2(x, y + rim)), 24);
  const edge = new THREE.LatheGeometry([new THREE.Vector2(r, depth), new THREE.Vector2(r + 0.006, depth + rim / 2), new THREE.Vector2(r, depth + rim)], 24);
  // The dish opens along its own +y; lean that towards -z.
  const aim = new THREE.Matrix4().makeRotationX(-Math.PI * 0.3).setPosition(0, pivot, -0.05 * r);
  for (const geometry of [outside, inside, edge]) {
    b.add('white', geometry, aim, geometry === outside ? 0xd8dde2 : 0xffffff);
    geometry.dispose();
  }
  // Mount behind the vertex, reaching back to the stand.
  const mount = new THREE.Vector3(0, -0.02, 0).applyMatrix4(aim);
  b.rod('dark', { x: 0, y: pivot - 0.12, z: 0.1 * r }, mount, 0.07, { segments: 8, radiusTo: 0.1 });
  const focus = new THREE.Vector3(0, r * 0.85, 0).applyMatrix4(aim);
  for (const angle of [Math.PI / 2, Math.PI * 1.17, Math.PI * 1.83]) {
    const foot = new THREE.Vector3(Math.cos(angle) * r * 0.86, depth * 0.8, Math.sin(angle) * r * 0.86).applyMatrix4(aim);
    b.rod('metal', foot, focus, 0.011, { segments: 5, caps: false });
  }
  const tip = new THREE.Vector3(0, r * 0.7, 0).applyMatrix4(aim);
  b.rod('dark', tip, focus, 0.05, { segments: 10, radiusTo: 0.035 });
}

/** Glazed roof light on a kerb. The ridge reaches h, the collision body is the full box. */
export function skylight(b: GeometryBatcher, w: number, h: number, d: number): void {
  const pitch = Math.min(0.14, h * 0.22);
  const eaves = h - pitch;
  const kerb = Math.min(eaves - 0.04, Math.max(0.16, h * 0.5));
  const alongX = w >= d;
  const long = alongX ? w : d, wide = alongX ? d : w;
  standingShade(b, 0, 0, w - 0.02, d - 0.02, 0.44);
  bevelBlock(b, 'white', 0, 0, 0, w - 0.05, kerb, d - 0.05, { bevel: 0.012, ao: 0.22, skip: ['ny'] });
  bevelBlock(b, 'metal', 0, kerb - 0.035, 0, w, 0.045, d, { bevel: 0.01, tint: SHADED_METAL });

  b.at(0, 0, 0, alongX ? 0 : Math.PI / 2, () => {
    const x = long / 2 - 0.035, z = wide / 2 - 0.035;
    const glass = new Patch();
    const mullions = spread(long - 0.04, 0.95);
    for (let i = 0; i < mullions.length - 1; i++) {
      const x0 = i === 0 ? -x : mullions[i], x1 = i === mullions.length - 2 ? x : mullions[i + 1];
      const uv = plainPane(i);
      glass.face([[x0, eaves, z], [x1, eaves, z], [x1, h - 0.02, 0], [x0, h - 0.02, 0]], { uv });
      glass.face([[x1, eaves, -z], [x0, eaves, -z], [x0, h - 0.02, 0], [x1, h - 0.02, 0]], { uv });
      for (const side of [-1, 1]) {
        glass.face([[x0, kerb, side * z], [x1, kerb, side * z], [x1, eaves, side * z], [x0, eaves, side * z]], { normals: Array(4).fill([0, 0, side]) as Vec3[], uv });
      }
    }
    for (const side of [-1, 1]) {
      const end: Vec3[] = [[side * x, kerb, z], [side * x, kerb, -z], [side * x, eaves, -z], [side * x, h - 0.02, 0], [side * x, eaves, z]];
      glass.face(end, { normals: Array(5).fill([side, 0, 0]) as Vec3[], uv: plainPane(3) });
    }
    glass.addTo(b, 'window', undefined, 0xffffff);

    const bar = 0.04;
    for (const px of mullions) {
      for (const side of [-1, 1]) {
        const slope = Math.atan2(h - 0.02 - eaves, z);
        const length = Math.hypot(h - 0.02 - eaves, z);
        b.box('white', px, (h - 0.02 + eaves) / 2, side * z / 2, bar, 0.03, length, { pitch: side * slope, skip: ['ny'] });
        b.box('white', px, (kerb + eaves) / 2, side * (z + 0.002), bar, eaves - kerb, 0.026, { skip: ['ny'] });
      }
    }
    bevelBox(b, 'white', 0, h - 0.015, 0, long - 0.02, 0.03, 0.09, { bevel: 0.01 });
    for (const side of [-1, 1]) bevelBox(b, 'white', 0, eaves, side * (z + 0.006), long - 0.02, 0.045, 0.05, { bevel: 0.01 });
  });
}

/** Solar modules on tilted racks facing +z, covering w x d. */
export function solarRow(b: GeometryBatcher, w: number, d: number): void {
  const tilt = 0.32;
  const rowDepth = 1.25;
  const rows = Math.max(1, Math.round(d / 1.75));
  const slab = Math.min(rowDepth, d / Math.cos(tilt));
  const columns = Math.max(1, Math.round(w / 0.95));
  const module = w / columns;
  const rise = Math.sin(tilt) * slab;
  const footprint = Math.cos(tilt) * slab;
  for (let row = 0; row < rows; row++) {
    const z = rows === 1 ? 0 : -d / 2 + footprint / 2 + ((d - footprint) * row) / (rows - 1);
    const low = 0.16;
    standingShade(b, 0, z, w - 0.1, footprint - 0.1, 0.36, 0.4);
    const lean = new THREE.Matrix4().makeRotationX(-Math.PI / 2 + tilt).setPosition(0, low + rise / 2, z);
    for (let i = 0; i < columns; i++) {
      const cx = -w / 2 + module * (i + 0.5);
      const mw = module - 0.025;
      const mh = slab - 0.02;
      plate(b, 'metal', rectangle(cx - mw / 2, -mh / 2, cx + mw / 2, mh / 2), -0.04, 0.04, { matrix: lean, bevel: 0.006 });
      const cells = new Patch();
      cells.face(rectangle(cx - mw / 2 + 0.025, -mh / 2 + 0.025, cx + mw / 2 - 0.025, mh / 2 - 0.025).map(([x, y]): Vec3 => [x, y, 0.003]), { uv: plainPane(i + row * 3) });
      cells.addTo(b, 'window', lean, 0x7f9ce0);
      const lines = new Patch();
      const up: Vec3[] = Array(4).fill([0, 0, 1]) as Vec3[];
      const x0 = cx - mw / 2 + 0.03, x1 = cx + mw / 2 - 0.03, y0 = -mh / 2 + 0.03, y1 = mh / 2 - 0.03;
      const wire = 0.0035;
      for (let c = 1; c < 5; c++) {
        const x = x0 + ((x1 - x0) * c) / 5;
        lines.face([[x - wire, y0, 0.006], [x + wire, y0, 0.006], [x + wire, y1, 0.006], [x - wire, y1, 0.006]], { normals: up });
      }
      for (let c = 1; c < 7; c++) {
        const y = y0 + ((y1 - y0) * c) / 7;
        lines.face([[x0, y - wire, 0.006], [x1, y - wire, 0.006], [x1, y + wire, 0.006], [x0, y + wire, 0.006]], { normals: up });
      }
      lines.addTo(b, 'metal', lean, MID_GREY);
    }
    // Underside, rails and legs.
    plate(b, 'dark', rectangle(-w / 2 + 0.02, -slab / 2 + 0.02, w / 2 - 0.02, slab / 2 - 0.02), 0.04, 0.002,
      { matrix: lean.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)), sides: false });
    const frontZ = z + footprint * 0.34, backZ = z - footprint * 0.36;
    const topAt = (pz: number) => low + rise / 2 - (pz - z) * Math.tan(tilt) - 0.05;
    for (const x of spread(w - 0.5, 1.9)) {
      b.block('metal', x, 0, frontZ, 0.04, topAt(frontZ), 0.04, { skip: ['ny', 'py'] });
      b.block('metal', x, 0, backZ, 0.04, topAt(backZ), 0.04, { skip: ['ny', 'py'] });
      b.block('white', x, 0, (frontZ + backZ) / 2, 0.16, 0.08, footprint * 0.92, { tint: CONCRETE, skip: ['ny'] });
      b.rod('metal', { x, y: 0.1, z: frontZ }, { x, y: topAt(backZ) - 0.04, z: backZ }, 0.013, { segments: 5, caps: false, tint: SHADED_METAL });
    }
  }
}

/** Pipe through floor-relative points, with couplings, and saddles where it runs low above the roof. */
export function pipeRun(
  b: GeometryBatcher, points: ReadonlyArray<THREE.Vector3Like>, radius: number, options: { color?: MaterialKey } = {},
): void {
  const color = options.color ?? 'metal';
  const quiet = color === 'red' ? 0xb4acac : SHADED_METAL;
  const segments = radius > 0.09 ? 14 : 10;
  bentPipe(b, color, points, radius, { segments });
  for (let i = 0; i < points.length - 1; i++) {
    const from = new THREE.Vector3().copy(points[i]), to = new THREE.Vector3().copy(points[i + 1]);
    const axis = to.clone().sub(from);
    const length = axis.length();
    if (length < radius * 7) continue;
    axis.normalize();
    // Couplings just after each bend.
    for (const at of [radius * 3.2, length - radius * 3.2]) {
      const centre = from.clone().addScaledVector(axis, at);
      const half = radius * 0.28;
      b.rod(color, centre.clone().addScaledVector(axis, -half), centre.clone().addScaledVector(axis, half), radius * 1.16, { segments, tint: quiet });
    }
    if (Math.abs(axis.y) > 0.05) continue;
    const height = from.y;
    if (height < radius * 0.9 || height > 1.1) continue;
    const yaw = Math.atan2(axis.x, axis.z);
    const middle = from.clone().add(to).multiplyScalar(0.5);
    b.at(middle.x, 0, middle.z, yaw, () => standingShade(b, 0, 0, radius * 1.2, length, 0.36 * Math.max(0.3, 1 - height), 0.18 + height * 0.4));
    for (const along of spread(length - radius * 9, 2.2)) {
      const centre = middle.clone().addScaledVector(axis, along);
      b.at(centre.x, 0, centre.z, yaw, () => {
        bevelBlock(b, 'dark', 0, 0, 0, radius * 2.6 + 0.08, Math.max(0.03, height - radius * 0.75), 0.09, { bevel: 0.01, skip: ['ny'], tint: 0xd8dce0 });
        b.rod('dark', { x: 0, y: height, z: -0.02 }, { x: 0, y: height, z: 0.02 }, radius * 1.09, { segments });
      });
    }
  }
}

/** Pair of flues on a shared kerb, with rain caps. */
export function chimneyStack(b: GeometryBatcher, h: number): void {
  const kerb = Math.min(0.55, h * 0.25);
  standingShade(b, 0, 0, 1.28, 0.73, 0.48);
  bevelBlock(b, 'white', 0, 0, 0, 1.24, kerb - 0.05, 0.69, { bevel: 0.012, ao: 0.22, skip: ['ny'] });
  bevelBlock(b, 'white', 0, kerb - 0.07, 0, 1.3, 0.07, 0.75, { tint: CONCRETE, bevel: 0.014 });
  for (const [x, r, top] of [[-0.29, 0.2, h], [0.3, 0.15, kerb + (h - kerb) * 0.78]]) {
    const neck = top - r * 1.15;
    lathe(b, 'metal', x, 0, 0, [[r * 1.25, kerb], [r * 1.25, kerb + 0.03], [r, kerb + 0.12], [r, neck]], 16);
    lathe(b, 'dark', x, 0, 0, [[r * 0.72, neck - 0.02], [r * 0.72, top - r * 0.5]], 14);
    for (const y of spread(neck - kerb - 0.5, 0.85)) {
      const cy = (kerb + neck) / 2 + y;
      lathe(b, 'metal', x, 0, 0, [[r, cy - 0.028], [r + 0.016, cy], [r, cy + 0.028]], 16, SHADED_METAL);
    }
    lathe(b, 'metal', x, 0, 0, [[r, neck], [r * 1.12, neck + 0.012], [r * 1.12, neck + 0.035], [r * 0.7, neck + 0.04]], 16, SHADED_METAL);
    lathe(b, 'metal', x, 0, 0, [[r * 0.7, top - r * 0.5], [r * 1.42, top - r * 0.52], [r * 1.42, top - r * 0.42], [0.001, top]], 16);
  }
  b.rod('metal', { x: -0.29, y: kerb + (h - kerb) * 0.55, z: 0 }, { x: 0.3, y: kerb + (h - kerb) * 0.55, z: 0 }, 0.016, { segments: 6, caps: false });
}

export type BillboardPalette = 'blue' | 'orange' | 'yellow' | 'white';

const BILLBOARD_COLORS: Record<BillboardPalette, { ground: MaterialKey; figure: MaterialKey; accent: MaterialKey }> = {
  blue: { ground: 'blue', figure: 'white', accent: 'yellow' },
  orange: { ground: 'orange', figure: 'white', accent: 'yellow' },
  yellow: { ground: 'yellow', figure: 'white', accent: 'orange' },
  white: { ground: 'white', figure: 'blue', accent: 'orange' },
};

/** Clips a polygon to the rectangle 0..w, 0..h (Sutherland-Hodgman). */
function clipToPanel(outline: Point2[], w: number, h: number): Point2[] {
  const edges: [(p: Point2) => number][] = [[(p) => p[0]], [(p) => w - p[0]], [(p) => p[1]], [(p) => h - p[1]]];
  let result = outline;
  for (const [inside] of edges) {
    const input = result;
    result = [];
    input.forEach((point, i) => {
      const before = input[(i + input.length - 1) % input.length];
      const a = inside(before), c = inside(point);
      if ((a < 0) !== (c < 0)) {
        const t = a / (a - c);
        result.push([before[0] + (point[0] - before[0]) * t, before[1] + (point[1] - before[1]) * t]);
      }
      if (c >= 0) result.push(point);
    });
  }
  return result;
}

/** Free-standing sign, `h` tall in total, printed side facing -z, with a braced frame behind it. */
export function billboard(
  b: GeometryBatcher, w: number, h: number, options: { palette?: BillboardPalette; design?: number } = {},
): void {
  const colors = BILLBOARD_COLORS[options.palette ?? 'blue'];
  const foot = Math.min(1.1, h * 0.24);
  const panel = h - foot;
  const rake = Math.min(1.5, h * 0.42);
  const posts = spread(w - 0.7, 2.4);

  b.at(0, 0, 0, Math.PI, () => {
    // From here on +z is the printed side.
    bevelBox(b, colors.ground, 0, foot + panel / 2, 0, w, panel, 0.12, { bevel: 0.01 });
    frame(b, 'metal', 0, foot + panel / 2, -0.02, w - 0.14, panel - 0.14, 0.07, 0.115);
    b.box('metal', 0, foot + panel / 2, -0.066, w - 0.06, panel - 0.06, 0.012, { skip: ['pz'], tint: 0xc2c8ce });
    b.at(-w / 2 + 0.07, foot + 0.07, 0.06, 0, () => artwork(w - 0.14, panel - 0.14));

    for (const x of posts) {
      b.box('metal', x, h * 0.48, -0.13, 0.1, h * 0.96, 0.12, { skip: ['ny'], ao: 0.2 });
      b.rod('metal', { x, y: h * 0.8, z: -0.18 }, { x, y: 0.1, z: -rake }, 0.04, { segments: 8, caps: false, tint: SHADED_METAL });
      b.rod('metal', { x, y: foot * 0.9, z: -0.18 }, { x, y: 0.1 + (h * 0.8 - 0.1) * 0.24, z: -rake * 0.78 }, 0.025, { segments: 6, caps: false, tint: SHADED_METAL });
      bevelBlock(b, 'white', x, 0, -rake / 2 - 0.05, 0.34, 0.14, rake + 0.4, { tint: CONCRETE, bevel: 0.015, ao: 0.2, skip: ['ny'] });
      b.contact(x, 0, -rake / 2 - 0.05, 0.34, rake + 0.4, { strength: 0.42, spread: 0.45 });
      // Lamp arms over the top edge.
      bentPipe(b, 'metal', [{ x, y: h - 0.1, z: -0.1 }, { x, y: h + 0.12, z: -0.1 }, { x, y: h + 0.12, z: 0.42 }], 0.014, { segments: 6, bend: 0.1 });
      bevelBox(b, 'dark', x, h + 0.1, 0.5, 0.26, 0.05, 0.14, { bevel: 0.012, pitch: 0.4 });
    }
    // Service walkway below the print.
    b.box('metal', 0, foot - 0.09, 0.22, w - 0.1, 0.04, 0.42, { tint: SHADED_METAL });
    for (const x of posts) b.rod('metal', { x, y: foot - 0.36, z: -0.08 }, { x, y: foot - 0.1, z: 0.38 }, 0.018, { segments: 6, caps: false });
  });

  /** Abstract print on 0..pw x 0..ph; each layer sits a little in front of the previous one. */
  function artwork(pw: number, ph: number): void {
    const layer = (material: MaterialKey, outline: Point2[], depth: number, tint?: number) => {
      const clipped = clipToPanel(outline, pw, ph);
      if (clipped.length > 2) plate(b, material, clipped, 0, 0.008 * depth, { sides: false, tint });
    };
    const { figure, accent, ground } = colors;
    const band = (material: MaterialKey, x: number, thickness: number, depth: number, tint?: number) =>
      layer(material, [[x, 0], [x + thickness, 0], [x + thickness + ph * 0.6, ph], [x + ph * 0.6, ph]], depth, tint);
    const textBars = (x: number, y: number, size: number, widths: number[], material: MaterialKey) => {
      widths.forEach((width, i) => layer(material, rectangle(x, y - i * size * 1.75, x + width, y - i * size * 1.75 + size), 3));
    };

    switch ((options.design ?? 0) % 5) {
      case 0: {
        // Ring with an offset core, and a headline.
        const r = ph * 0.36, cx = ph * 0.56, cy = ph * 0.52;
        layer(figure, disc(cx, cy, r, 40), 1);
        layer(ground, disc(cx + r * 0.16, cy + r * 0.1, r * 0.66, 36), 2);
        layer(accent, disc(cx + r * 0.3, cy + r * 0.2, r * 0.3, 28), 3);
        textBars(ph * 1.12, ph * 0.6, ph * 0.13, [(pw - ph * 1.12) * 0.82, (pw - ph * 1.12) * 0.55], figure);
        break;
      }
      case 1: {
        // Diagonal bands that get thinner towards the right.
        let x = -ph * 0.25;
        for (let i = 0; i < 7; i++) {
          const thickness = pw * 0.13 * (1 - i * 0.125);
          band(i === 2 ? accent : figure, x, thickness, 1);
          x += thickness + pw * 0.035;
        }
        break;
      }
      case 2: {
        // Low sun behind a row of towers.
        layer(accent, disc(pw * 0.68, ph * 0.5, ph * 0.3, 40), 1);
        const towers = 11;
        for (let i = 0; i < towers; i++) {
          const width = pw / towers;
          const height = ph * (0.18 + 0.5 * hash(i * 3.7 + 2) * (0.55 + 0.45 * Math.sin((i / towers) * Math.PI)));
          layer(figure, rectangle((i + 0.07) * width, 0, (i + 0.93) * width, height), 2);
        }
        break;
      }
      case 3: {
        // Three leaning strokes and a rule, like a wordmark without a word.
        const size = ph * 0.46, x0 = pw * 0.12, y0 = ph * 0.36;
        for (let i = 0; i < 4; i++) {
          const x = x0 + i * size * 0.52;
          const lean = i % 2 === 0 ? size * 0.3 : -size * 0.3;
          const shift = i % 2 === 0 ? 0 : size * 0.3;
          layer(i === 3 ? accent : figure, [[x + shift, y0], [x + shift + size * 0.24, y0], [x + shift + lean + size * 0.24, y0 + size], [x + shift + lean, y0 + size]], 1 + (i % 2));
        }
        textBars(x0, ph * 0.17, ph * 0.07, [pw * 0.52], figure);
        layer(accent, rectangle(pw * 0.74, 0, pw, ph), 1);
        layer(figure, disc(pw * 0.74, ph * 0.5, ph * 0.2, 32), 3);
        break;
      }
      default: {
        // Quarter rings opening from the lower right corner.
        for (let i = 0; i < 4; i++) {
          layer(i % 2 === 0 ? figure : i === 1 ? ground : accent, disc(pw, 0, ph * (1.05 - i * 0.26), 56), i + 1);
        }
        textBars(pw * 0.07, ph * 0.7, ph * 0.11, [pw * 0.34, pw * 0.25, pw * 0.3], figure);
      }
    }
  }
}

/** Offset below the top of a `flagPole` where the upper corner of a flag is tied. */
export const FLAG_HOIST_DROP = 0.18;

/** Tapered pole. The cloth comes from `createFlags`; `color` paints the finial and the base collar. */
export function flagPole(b: GeometryBatcher, h: number, options: { color?: MaterialKey } = {}): void {
  const accent = options.color ?? 'white';
  b.contact(0, 0, 0, 0.32, 0.32, { strength: 0.42, spread: 0.35 });
  bevelBlock(b, 'metal', 0, 0, 0, 0.34, 0.03, 0.34, { bevel: 0.008, tint: SHADED_METAL, skip: ['ny'] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) bolt(b, 'metal', x * 0.125, 0.03, z * 0.125, 0.018, MID_GREY);
  lathe(b, accent, 0, 0, 0, [[0.085, 0.03], [0.085, 0.16], [0.05, 0.22]], 12);
  b.rod('white', { x: 0, y: 0.1, z: 0 }, { x: 0, y: h - 0.1, z: 0 }, 0.045, { segments: 10, radiusTo: 0.026, caps: false });
  lathe(b, accent, 0, h - 0.11, 0, [[0.026, 0], [0.05, 0.02], [0.056, 0.055], [0.04, 0.09], [0.001, 0.11]], 10);
  b.rod('dark', { x: 0.055, y: 0.9, z: 0 }, { x: 0.036, y: h - 0.16, z: 0 }, 0.004, { segments: 4, caps: false });
  b.box('dark', 0.055, 0.95, 0, 0.03, 0.14, 0.025);
}

/** Square access hatch, 1 m wide and 0.4 m high, hinged at -z. */
export function roofHatch(b: GeometryBatcher): void {
  standingShade(b, 0, 0, 0.94, 0.94, 0.46, 0.45);
  bevelBlock(b, 'white', 0, 0, 0, 0.92, 0.3, 0.92, { bevel: 0.012, ao: 0.25, skip: ['ny'] });
  bevelBlock(b, 'metal', 0, 0.3, 0, 1, 0.08, 1, { bevel: 0.018 });
  const lid = new Patch();
  const rim = 0.42, y = 0.382;
  const corners: Vec3[] = [[-rim, y, rim], [rim, y, rim], [rim, y, -rim], [-rim, y, -rim]];
  for (let i = 0; i < 4; i++) lid.face([corners[i], corners[(i + 1) % 4], [0, y + 0.022, 0]]);
  lid.addTo(b, 'metal');
  for (const x of [-0.12, 0.12]) b.box('dark', x, 0.4, 0.36, 0.025, 0.04, 0.03);
  b.rod('dark', { x: -0.14, y: 0.425, z: 0.36 }, { x: 0.14, y: 0.425, z: 0.36 }, 0.012, { segments: 6 });
  for (const x of [-0.3, 0.3]) b.rod('dark', { x: x - 0.07, y: 0.33, z: -0.505 }, { x: x + 0.07, y: 0.33, z: -0.505 }, 0.022, { segments: 8 });
  onSide(b, 'back', 0.92, 0.92, () => lipShade(b, -0.45, 0.45, 0.3, 0.16, 0, 0.45));
}

/** Low tray with cables along local x. */
export function cableTray(b: GeometryBatcher, length: number): void {
  const width = 0.34, floor = 0.13;
  standingShade(b, 0, 0, length - 0.04, width * 0.8, 0.34, 0.26);
  for (const x of spread(length - 0.3, 1.5)) {
    bevelBlock(b, 'dark', x, 0, 0, 0.12, floor - 0.012, width + 0.06, { bevel: 0.01, skip: ['ny'], tint: 0xd8dce0 });
  }
  b.box('metal', 0, floor - 0.006, 0, length, 0.012, width, { tint: MID_GREY });
  for (const side of [-1, 1]) {
    b.box('metal', 0, floor + 0.035, side * width / 2, length, 0.09, 0.014);
    b.box('metal', 0, floor + 0.08, side * (width / 2 - 0.012), length, 0.01, 0.036);
  }
  const half = length / 2 - 0.02;
  const cables: [number, number, MaterialKey, number][] = [
    [-0.105, 0.026, 'dark', 0xffffff], [-0.045, 0.02, 'dark', 0xd0d4d8], [0.005, 0.024, 'blue', 0xc0c8d8], [0.06, 0.018, 'white', 0xd0d6dc], [0.11, 0.028, 'dark', 0xffffff],
  ];
  for (const [z, r, material, tint] of cables) {
    b.rod(material, { x: -half, y: floor + r, z }, { x: half, y: floor + r, z }, r, { segments: 8, tint });
  }
  for (const x of spread(length - 1, 1.5)) b.box('metal', x, floor + 0.062, 0, 0.035, 0.008, width, { skip: ['ny'] });
}

/** Trough with a clipped hedge; the hedge stays inside the given size. */
export function planter(b: GeometryBatcher, w: number, h: number, d: number): void {
  const trough = h * 0.55;
  const rim = 0.06;
  standingShade(b, 0, 0, w - 0.02, d - 0.02, 0.46);
  b.block('dark', 0, 0, 0, w - 0.1, 0.05, d - 0.1, { skip: ['ny', 'py'] });
  bevelBlock(b, 'white', 0, 0.05, 0, w - 0.04, trough - 0.05, d - 0.04, { tint: CONCRETE, bevel: 0.018, ao: 0.18 });
  bevelBlock(b, 'white', 0, trough - 0.08, 0, w, 0.09, d, { tint: CONCRETE, bevel: 0.016 });
  b.block('dark', 0, trough + 0.004, 0, w - rim * 2, 0.012, d - rim * 2, { skip: ['ny'] });

  // A row of clipped shrubs: faceted lumps, darker towards the soil.
  const hh = h - trough - 0.01;
  const shrubs = Math.max(1, Math.round((w - rim * 2) / (d * 0.62)));
  const pitch = (w - rim * 2) / shrubs;
  const green = new THREE.Color();
  for (let i = 0; i < shrubs; i++) {
    const lump = new THREE.IcosahedronGeometry(1, 1);
    const position = lump.getAttribute('position');
    const colors = new Float32Array(position.count * 3);
    const top = h - hh * 0.22 * hash(i * 2.3 + w);
    const halfHeight = hh * 0.8;
    for (let k = 0; k < position.count; k++) {
      const p = new THREE.Vector3().fromBufferAttribute(position, k);
      // Shared corners must move together, so the noise is keyed to the direction.
      const seed = Math.round(p.x * 40) * 1.7 + Math.round(p.y * 40) * 3.1 + Math.round(p.z * 40) * 5.3 + i * 7;
      const radius = 0.86 + 0.14 * hash(seed);
      const light = (0.45 + 0.55 * (p.y * 0.5 + 0.5)) * (0.82 + 0.36 * hash(seed + 4));
      colors.set([light, light, light], k * 3);
      position.setXYZ(k, p.x * radius * pitch * 0.85, p.y * radius * halfHeight, p.z * radius * (d / 2 - rim));
    }
    lump.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    lump.computeVertexNormals();
    // Keep the outermost shrubs inside the trough.
    const x = (i - (shrubs - 1) / 2) * pitch * (shrubs > 1 ? 1 - 0.7 / (shrubs - 1) : 1);
    b.add('white', lump, new THREE.Matrix4().makeTranslation(x, top - halfHeight, 0), green.setHSL(0.28 + hash(i + 3) * 0.04, 0.42, 0.22));
    lump.dispose();
  }
}
