/** Everything that guides or decorates but never collides: paint, props, landmarks, cables. */
import * as THREE from 'three';
import { faceQuad, onFace, type BuildContext } from './solidMeshes';
import type { Face } from './meshBuilder';
import { createRandom, type Random } from './random';
import { RED, type LevelMaterials } from './materials';
import { TILE, billboardTexture, checkerTexture, finishBannerTexture } from './textures';
import type { FlagSpot } from './flags';
import type { Box, Decor, Heading, LevelData, Solid, Vec3 } from './types';

const PAINT_LIFT = 0.044;
const WHITE = 0xffffff;
const STEEL = 0xb4bdc9;
/**
 * How far the cable continues beyond the release point, and how much it climbs on the way.
 * Together they keep the eye clear of the anchor on every release, and on a jump beneath it.
 */
const ANCHOR_RUN_ON = 7;
const ANCHOR_RISE = 0.5;
const DARK = 0x39424f;

const HEADINGS: Record<Heading, { x: number; z: number }> = {
  '+x': { x: 1, z: 0 },
  '-x': { x: -1, z: 0 },
  '+z': { x: 0, z: 1 },
  '-z': { x: 0, z: -1 },
};

type DecorOf<T extends Decor['type']> = Extract<Decor, { type: T }>;

export interface DecorContext extends BuildContext {
  level: LevelData;
  /** For meshes with a texture of their own (billboards, banner). */
  extra: THREE.Group;
  owned: { dispose(): void }[];
  flags: FlagSpot[];
}

function at(ctx: DecorContext, material: keyof Omit<LevelMaterials, 'facades'>, x: number, z: number) {
  return ctx.batcher.to(ctx.materials[material], x, z);
}

function flatQuad(
  builder: ReturnType<typeof at>,
  points: [number, number][],
  y: number,
  color: THREE.ColorRepresentation,
): void {
  // Force counter-clockwise order seen from above, whatever order the points came in.
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[(i + 1) % 4];
    area += ax * bz - bx * az;
  }
  const ordered = area < 0 ? points : [...points].reverse();
  builder.quad(
    ordered.map(([x, z]) => [x, y, z] as const),
    [[0, 0], [1, 0], [1, 1], [0, 1]],
    color,
  );
}

/** A pair of painted chevrons pointing along the heading. */
function arrow(ctx: DecorContext, d: DecorOf<'arrow'>): void {
  const paint = at(ctx, 'paint', d.x, d.z);
  const f = HEADINGS[d.heading];
  const point = (forward: number, side: number): [number, number] => [
    d.x + f.x * forward - f.z * side,
    d.z + f.z * forward + f.x * side,
  ];
  for (const shift of [-0.55, 0.35]) {
    for (const side of [-1, 1]) {
      flatQuad(
        paint,
        [point(shift + 0.6, 0), point(shift, side * 0.75), point(shift - 0.34, side * 0.75), point(shift + 0.26, 0)],
        d.y + PAINT_LIFT,
        RED,
      );
    }
  }
}

function stripe(ctx: DecorContext, d: DecorOf<'stripe'>): void {
  at(ctx, 'paint', d.x, d.z).box(
    {
      minX: d.x - d.w / 2,
      maxX: d.x + d.w / 2,
      minZ: d.z - d.d / 2,
      maxZ: d.z + d.d / 2,
      minY: d.y - 0.01,
      maxY: d.y + PAINT_LIFT,
    },
    { color: RED, faces: ['+y', '+x', '-x', '+z', '-z'] },
  );
}

function grate(ctx: DecorContext, d: DecorOf<'grate'>): void {
  const box: Box = {
    minX: d.x - d.w / 2,
    maxX: d.x + d.w / 2,
    minZ: d.z - d.d / 2,
    maxZ: d.z + d.d / 2,
    minY: d.y - 0.01,
    maxY: d.y + 0.018,
  };
  at(ctx, 'grate', d.x, d.z).box(box, { faces: ['+y'], tile: TILE.grate });
  const frame = at(ctx, 'solid', d.x, d.z);
  const edge = (minX: number, maxX: number, minZ: number, maxZ: number) =>
    frame.box({ minX, maxX, minZ, maxZ, minY: d.y - 0.01, maxY: d.y + 0.04 }, { color: STEEL });
  edge(box.minX - 0.08, box.maxX + 0.08, box.minZ - 0.08, box.minZ);
  edge(box.minX - 0.08, box.maxX + 0.08, box.maxZ, box.maxZ + 0.08);
  edge(box.minX - 0.08, box.minX, box.minZ, box.maxZ);
  edge(box.maxX, box.maxX + 0.08, box.minZ, box.maxZ);
}

function pipe(ctx: DecorContext, d: DecorOf<'pipe'>): void {
  const builder = at(ctx, d.red ? 'red' : 'solid', d.from.x, d.from.z);
  const color = d.red ? WHITE : 0xccd4de;
  builder.tube(d.from, d.to, d.radius, color, 10);
  const length = Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y, d.to.z - d.from.z);
  if (d.radius < 0.15) return;
  // Flange collars along the thick runs.
  for (let s = 0; s <= length; s += 4) {
    const point = (t: number) => ({
      x: d.from.x + ((d.to.x - d.from.x) * t) / length,
      y: d.from.y + ((d.to.y - d.from.y) * t) / length,
      z: d.from.z + ((d.to.z - d.from.z) * t) / length,
    });
    builder.tube(point(s), point(Math.min(length, s + 0.18)), d.radius + 0.04, color, 12);
  }
}

/** A red lattice tower crane: the landmark beyond the finish. */
function crane(ctx: DecorContext, d: DecorOf<'crane'>): void {
  const red = at(ctx, 'red', d.x, d.z);
  const solid = at(ctx, 'solid', d.x, d.z);
  const top = d.baseY + d.height;
  const half = 1.5;
  const corner = (i: number, y: number): Vec3 => ({
    x: d.x + (i === 0 || i === 3 ? -half : half),
    y,
    z: d.z + (i < 2 ? -half : half),
  });
  for (let i = 0; i < 4; i++) red.beam(corner(i, d.baseY), corner(i, top), 0.42);
  for (let y = d.baseY; y < top - 0.1; y += 4) {
    const next = Math.min(top, y + 4);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      red.beam(corner(i, next), corner(j, next), 0.2);
      red.beam(corner(i, y), corner(j, next), 0.2);
    }
  }
  solid.box({ minX: d.x - 2.2, maxX: d.x + 2.2, minZ: d.z - 2.2, maxZ: d.z + 2.2, minY: top, maxY: top + 0.8 }, { color: DARK });
  solid.box({ minX: d.x - 3.4, maxX: d.x - 1.6, minZ: d.z + 0.4, maxZ: d.z + 2.8, minY: top - 1.6, maxY: top + 0.8 }, { color: WHITE, faces: ['+x', '-x', '+y', '-y', '+z', '-z'] });

  const jib = 40;
  const tail = 15;
  const deck = top + 1.2;
  const chord = (z: number, side: number, y: number): Vec3 => ({ x: d.x + side, y, z: d.z + z });
  for (const side of [-0.9, 0.9]) red.beam(chord(-tail, side, deck), chord(jib, side, deck), 0.36);
  red.beam(chord(0, 0, deck + 2), chord(jib, 0, deck + 2), 0.3);
  for (let z = 0; z < jib; z += 3) {
    const end = Math.min(jib, z + 3);
    for (const side of [-0.9, 0.9]) {
      red.beam(chord(z, side, deck), chord(z + 1.5, 0, deck + 2), 0.16);
      red.beam(chord(z + 1.5, 0, deck + 2), chord(end, side, deck), 0.16);
    }
    red.beam(chord(end, -0.9, deck), chord(end, 0.9, deck), 0.16);
  }
  for (let z = -tail; z < 0; z += 3) red.beam(chord(z, -0.9, deck), chord(z + 3, 0.9, deck), 0.18);
  solid.box(
    { minX: d.x - 1.4, maxX: d.x + 1.4, minZ: d.z - tail, maxZ: d.z - tail + 3.6, minY: deck - 2.2, maxY: deck - 0.1 },
    { color: 0xd5dbe2, faces: ['+x', '-x', '+y', '-y', '+z', '-z'] },
  );
  const apex = { x: d.x, y: top + 10, z: d.z };
  for (const side of [-0.9, 0.9]) red.beam(chord(0, side, deck), apex, 0.34);
  red.tube(apex, chord(jib * 0.75, 0, deck + 2), 0.09, WHITE, 5);
  red.tube(apex, chord(-tail + 1, 0, deck), 0.09, WHITE, 5);
  const hook = chord(jib * 0.66, 0, deck);
  solid.tube(hook, { ...hook, y: deck - 22 }, 0.07, DARK, 5);
  red.box({ minX: hook.x - 0.5, maxX: hook.x + 0.5, minZ: hook.z - 0.5, maxZ: hook.z + 0.5, minY: deck - 23.4, maxY: deck - 22 }, {
    faces: ['+x', '-x', '+y', '-y', '+z', '-z'],
  });
}

function texturedMesh(ctx: DecorContext, geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  ctx.owned.push(geometry, material);
  const mesh = new THREE.Mesh(geometry, material);
  ctx.extra.add(mesh);
  return mesh;
}

function billboard(ctx: DecorContext, d: DecorOf<'billboard'>): void {
  const n = HEADINGS[d.heading];
  // Stands off the facade far enough to clear its ledges and condensers.
  const standoff = 0.5;
  const face = new THREE.PlaneGeometry(d.w, d.h);
  const map = billboardTexture(d.variant);
  const mesh = texturedMesh(
    ctx,
    face,
    new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.18 }),
  );
  mesh.position.set(d.x + n.x * standoff, d.y, d.z + n.z * standoff);
  mesh.rotation.y = Math.atan2(n.x, n.z);
  mesh.receiveShadow = true;

  const solid = at(ctx, 'solid', d.x, d.z);
  const wall: Box = { minX: d.x, maxX: d.x, minZ: d.z, maxZ: d.z, minY: d.y - d.h / 2, maxY: d.y + d.h / 2 };
  const centre = n.x ? d.z : d.x;
  const plate = onFace(wall, d.heading, centre - d.w / 2 - 0.15, centre + d.w / 2 + 0.15, wall.minY - 0.15, wall.maxY + 0.15, standoff - 0.03);
  // Keep only a thin backing plate; struts reach back to the wall.
  if (n.x > 0) plate.minX = d.x + standoff - 0.14;
  if (n.x < 0) plate.maxX = d.x - standoff + 0.14;
  if (n.z > 0) plate.minZ = d.z + standoff - 0.14;
  if (n.z < 0) plate.maxZ = d.z - standoff + 0.14;
  const all = ['+x', '-x', '+y', '-y', '+z', '-z'] as const;
  solid.box(plate, { color: DARK, faces: all });
  for (const a of [centre - d.w * 0.35, centre + d.w * 0.35]) {
    for (const y of [wall.minY + 0.3, wall.maxY - 0.4]) {
      solid.box(onFace(wall, d.heading, a - 0.08, a + 0.08, y, y + 0.16, standoff - 0.1), { color: STEEL, faces: all });
    }
  }
}

/** Tall red-and-white posts, a chequered banner and line: the gate at the end of the run. */
function finishGate(ctx: DecorContext, d: DecorOf<'finishGate'>): void {
  const f = HEADINGS[d.heading];
  const side = { x: -f.z, z: f.x };
  const red = at(ctx, 'red', d.x, d.z);
  const solid = at(ctx, 'solid', d.x, d.z);
  const height = 6.4;
  for (const sign of [-1, 1]) {
    const x = d.x + side.x * sign * (d.width / 2);
    const z = d.z + side.z * sign * (d.width / 2);
    const square = (half: number, minY: number, maxY: number): Box => ({
      minX: x - half,
      maxX: x + half,
      minZ: z - half,
      maxZ: z + half,
      minY: d.y + minY,
      maxY: d.y + maxY,
    });
    solid.box(square(0.5, 0, 0.1), { color: DARK });
    red.box(square(0.28, 0.1, height));
    for (let y = 0.8; y < 3.6; y += 1.1) solid.box(square(0.29, y, y + 0.35), { color: WHITE });
    ctx.flags.push({ x, y: d.y + height, z, height: 4.2 });
  }
  const span = (y: number): [Vec3, Vec3] => [
    { x: d.x - side.x * (d.width / 2), y: d.y + y, z: d.z - side.z * (d.width / 2) },
    { x: d.x + side.x * (d.width / 2), y: d.y + y, z: d.z + side.z * (d.width / 2) },
  ];
  red.beam(...span(5.95), 0.18);
  red.beam(...span(4.05), 0.12);

  const banner = new THREE.PlaneGeometry(d.width - 0.56, 1.75);
  const material = new THREE.MeshBasicMaterial({ map: finishBannerTexture() });
  ctx.owned.push(banner, material);
  for (const facing of [-1, 1]) {
    const mesh = new THREE.Mesh(banner, material);
    mesh.position.set(d.x + f.x * facing * 0.04, d.y + 5, d.z + f.z * facing * 0.04);
    mesh.rotation.y = Math.atan2(f.x * facing, f.z * facing);
    ctx.extra.add(mesh);
  }

  // Chequered finish line across the deck.
  const length = d.width - 0.7;
  const line = new THREE.PlaneGeometry(length, 1.5);
  const map = checkerTexture().clone();
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(length / 2, 0.75);
  const floor = texturedMesh(
    ctx,
    line,
    new THREE.MeshLambertMaterial({ map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
  );
  floor.rotation.set(-Math.PI / 2, Math.atan2(f.x, f.z), 0, 'YXZ');
  floor.position.set(d.x, d.y + 0.05, d.z);
  floor.receiveShadow = true;
  ctx.owned.push(map);
}

/**
 * Tall red board on two thin posts, with white chevrons pointing along the heading. It faces
 * the runner who has the heading on their right: the "turn here" cue.
 */
function sign(ctx: DecorContext, d: DecorOf<'sign'>): void {
  const h = HEADINGS[d.heading];
  // Outward normal of the printed face.
  const n = { x: -h.z, z: h.x };
  const face = n.z > 0 ? '+z' : n.z < 0 ? '-z' : n.x > 0 ? '+x' : '-x';
  const width = 5.6;
  const bottom = d.y + 1.5;
  const top = d.y + 4.3;
  const thick = 0.14;
  /** A box centred `across` along the board and `back` behind its printed face. */
  const slab = (across: number, halfWidth: number, back: number, depth: number, minY: number, maxY: number): Box => {
    const cx = d.x + h.x * across - n.x * (back + depth / 2);
    const cz = d.z + h.z * across - n.z * (back + depth / 2);
    const hx = Math.abs(h.x) * halfWidth + Math.abs(n.x) * (depth / 2);
    const hz = Math.abs(h.z) * halfWidth + Math.abs(n.z) * (depth / 2);
    return { minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz, minY, maxY };
  };
  const all = ['+x', '-x', '+y', '-y', '+z', '-z'] as const;
  const solid = at(ctx, 'solid', d.x, d.z);
  const board = slab(0, width / 2, 0, thick, bottom, top);
  at(ctx, 'red', d.x, d.z).box(board, { faces: all });
  for (const across of [-width / 2 + 0.55, width / 2 - 0.55]) {
    solid.box(slab(across, 0.08, thick, 0.16, d.y, top - 0.2), { color: DARK, faces: all });
    solid.box(slab(across, 0.3, 0, 0.55, d.y, d.y + 0.07), { color: DARK, faces: all });
  }
  // White frame.
  for (const [minY, maxY] of [
    [bottom, bottom + 0.14],
    [top - 0.14, top],
  ]) {
    solid.box(slab(0, width / 2 + 0.02, -0.02, 0.06, minY, maxY), { color: WHITE, faces: all });
  }
  for (const across of [-width / 2 + 0.07, width / 2 - 0.07]) {
    solid.box(slab(across, 0.08, -0.02, 0.06, bottom, top), { color: WHITE, faces: all });
  }

  // Three fat chevrons. `turn` converts "toward the heading" into the face's rightward axis.
  const rightward = face === '+z' ? { x: 1, z: 0 } : face === '-z' ? { x: -1, z: 0 } : face === '+x' ? { x: 0, z: -1 } : { x: 0, z: 1 };
  const turn = rightward.x * h.x + rightward.z * h.z;
  const along = face.endsWith('z') ? d.x : d.z;
  const paint = at(ctx, 'paint', d.x, d.z);
  const mid = (bottom + top) / 2;
  const reach = (top - bottom) / 2 - 0.32;
  for (const centre of [-1.55, 0, 1.55]) {
    const u = (value: number) => (centre + value) * turn;
    for (const lift of [-1, 1]) {
      faceQuad(
        paint,
        board,
        face,
        along,
        [
          [u(0.62), mid],
          [u(-0.12), mid + lift * reach],
          [u(-0.74), mid + lift * reach],
          [u(0), mid],
        ],
        0.012,
        WHITE,
      );
    }
  }
}

/** The red cable with its grab handle, plus the hardware at both ends. */
function zipline(ctx: DecorContext, from: Vec3, to: Vec3): void {
  const red = at(ctx, 'red', from.x, from.z);
  const cable = at(ctx, 'cable', from.x, from.z);
  const solid = at(ctx, 'solid', from.x, from.z);
  const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const dir = { x: (to.x - from.x) / length, y: (to.y - from.y) / length, z: (to.z - from.z) / length };
  const point = (t: number, drop = 0, across = 0): Vec3 => ({
    x: from.x + dir.x * t - dir.z * across,
    y: from.y + dir.y * t - drop,
    z: from.z + dir.z * t + dir.x * across,
  });
  cable.tube(from, to, 0.038, WHITE, 8);
  // Fat padded sleeve, trolley and handle make the grabbable end unmistakable.
  cable.tube(point(0), point(2.4), 0.085, WHITE, 10);
  red.tube(point(0.1, -0.02, -0.14), point(0.1, -0.02, 0.14), 0.17, WHITE, 16);
  red.tube(point(0.1), point(0.1, 0.34), 0.035, WHITE, 8);
  red.tube(point(0.1, 0.34, -0.42), point(0.1, 0.34, 0.42), 0.05, WHITE, 10);
  solid.tube(point(0.1, -0.02, -0.17), point(0.1, -0.02, 0.17), 0.05, DARK, 8);

  // The cable runs on past the release point, so the rider never meets the anchor hardware:
  // it ends on a collar held by stays from posts at the roof edges.
  const roof = ctx.solids.find((s) => s.style === 'tower' && to.x >= s.minX && to.x <= s.maxX && to.z >= s.minZ && to.z <= s.maxZ);
  if (!roof) return;
  const end = { x: to.x + dir.x * ANCHOR_RUN_ON, y: to.y + ANCHOR_RISE, z: to.z + dir.z * ANCHOR_RUN_ON };
  cable.tube(to, end, 0.038, WHITE, 8);
  const far = at(ctx, 'red', to.x, to.z);
  const hardware = at(ctx, 'solid', to.x, to.z);
  const back = (t: number): Vec3 => ({ x: end.x - dir.x * t, y: end.y, z: end.z - dir.z * t });
  far.tube(back(0.35), back(-0.15), 0.11, WHITE, 10);
  for (const z of [roof.minZ + 0.2, roof.maxZ - 0.2]) {
    const head = { x: end.x + 0.4, y: end.y + 2.6, z };
    hardware.box({ minX: head.x - 0.3, maxX: head.x + 0.3, minZ: z - 0.18, maxZ: z + 0.18, minY: roof.maxY, maxY: roof.maxY + 0.1 }, { color: DARK });
    far.beam({ x: head.x, y: roof.maxY, z }, head, 0.2);
    far.tube(head, end, 0.035, WHITE, 6);
    hardware.tube(head, { x: head.x + 0.55, y: roof.maxY, z }, 0.03, DARK, 5);
  }
}

export function buildDecor(ctx: DecorContext): void {
  for (const d of ctx.level.decor) {
    switch (d.type) {
      case 'arrow':
        arrow(ctx, d);
        break;
      case 'stripe':
        stripe(ctx, d);
        break;
      case 'grate':
        grate(ctx, d);
        break;
      case 'pipe':
        pipe(ctx, d);
        break;
      case 'crane':
        crane(ctx, d);
        break;
      case 'billboard':
        billboard(ctx, d);
        break;
      case 'finishGate':
        finishGate(ctx, d);
        break;
      case 'sign':
        sign(ctx, d);
        break;
      case 'flag':
        ctx.flags.push(d);
        break;
    }
  }
  for (const z of ctx.level.ziplines) zipline(ctx, z.from, z.to);
}

// ------------------------------------------------------------------ roof dressing
// Parapets, cable trays, pipe runs, vents, hatches, grates, flags and steam. None of it
// collides, so it follows two rules: whatever stands up stays at a roof edge the route never
// crosses, and whatever lies in open deck is flush with it.

const PARAPET = 0xe3e8ee;
const CAP = 0x7a889f;
const JOINT = 0x9aa6b8;

const PARAPET_WIDTH = 0.3;
const PARAPET_HEIGHT = 0.26;

/** The line a runner follows (x, z), used to keep larger flush items out from underfoot. */
const RACING_LINE: readonly (readonly [number, number])[] = [
  [0, 3], [0, -130], [0, -140], [80, -140], [92, -141], [98.4, -145], [98.4, -171], [95, -180],
  [95, -215], [90, -226], [89.6, -240], [96, -256], [400, -256],
];

function lineDistance(x: number, z: number): number {
  let best = Infinity;
  for (let i = 1; i < RACING_LINE.length; i++) {
    const [ax, az] = RACING_LINE[i - 1];
    const [bx, bz] = RACING_LINE[i];
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const overlaps = (a: Rect, b: Rect, margin = 0): boolean =>
  a.minX < b.maxX + margin && a.maxX > b.minX - margin && a.minZ < b.maxZ + margin && a.maxZ > b.minZ - margin;

const square = (x: number, z: number, half: number): Rect => ({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half });

/** One side of a roof: `point` maps (distance along, inset from the edge) to the deck. */
interface Edge {
  face: Face;
  from: number;
  to: number;
  rect(a0: number, a1: number, inset0: number, inset1: number): Rect;
  point(a: number, inset: number): { x: number; z: number };
}

function edges(roof: Solid): Edge[] {
  return (['+x', '-x', '+z', '-z'] as const).map((face) => {
    const alongZ = face[1] === 'x';
    const sign = face[0] === '+' ? -1 : 1;
    const edge = face === '+x' ? roof.maxX : face === '-x' ? roof.minX : face === '+z' ? roof.maxZ : roof.minZ;
    const point = (a: number, inset: number) =>
      alongZ ? { x: edge + sign * inset, z: a } : { x: a, z: edge + sign * inset };
    return {
      face,
      from: alongZ ? roof.minZ : roof.minX,
      to: alongZ ? roof.maxZ : roof.maxX,
      point,
      rect(a0, a1, inset0, inset1) {
        const p = point(a0, inset0);
        const q = point(a1, inset1);
        return { minX: Math.min(p.x, q.x), maxX: Math.max(p.x, q.x), minZ: Math.min(p.z, q.z), maxZ: Math.max(p.z, q.z) };
      },
    };
  });
}

/** True when the course carries on across this side, so it must stay clear. */
function onRoute(ctx: DecorContext, roof: Solid, edge: Edge): boolean {
  // The strip of air beyond the edge, up to a generous jump away.
  const beyond = edge.rect(edge.from + 0.5, edge.to - 0.5, -16, -0.3);
  const neighbour = ctx.solids.some(
    (s) => s !== roof && (s.style === 'tower' || s.style === 'bridge') && overlaps(s, beyond),
  );
  if (neighbour) return true;
  return ctx.level.ziplines.some(({ from, to }) => {
    for (let t = 0; t <= 1; t += 0.02) {
      const x = from.x + (to.x - from.x) * t;
      const z = from.z + (to.z - from.z) * t;
      if (overlaps({ minX: x, maxX: x, minZ: z, maxZ: z }, edge.rect(edge.from, edge.to, -8, 0))) return true;
    }
    return false;
  });
}

/** The parts of [from, to] along an edge that no solid standing on the roof occupies. */
function clearRuns(ctx: DecorContext, roof: Solid, edge: Edge, depth: number): [number, number][] {
  const alongZ = edge.face[1] === 'x';
  const strip = edge.rect(edge.from, edge.to, 0, depth);
  const taken = ctx.solids
    .filter((s) => s !== roof && s.minY < roof.maxY + 0.4 && s.maxY > roof.maxY + 0.05 && overlaps(s, strip))
    .map((s): [number, number] => (alongZ ? [s.minZ - 0.05, s.maxZ + 0.05] : [s.minX - 0.05, s.maxX + 0.05]))
    .sort((a, b) => a[0] - b[0]);
  const runs: [number, number][] = [];
  let start = edge.from;
  for (const [a, b] of taken) {
    if (a - start > 0.6) runs.push([start, a]);
    start = Math.max(start, b);
  }
  if (edge.to - start > 0.6) runs.push([start, edge.to]);
  return runs;
}

function batch(ctx: DecorContext, material: 'solid' | 'decal' | 'grate' | 'louvre' | 'red', x: number, z: number) {
  return ctx.batcher.to(ctx.materials[material], x, z);
}

/** Puts a box on the deck: `low` and `high` are heights above it. */
function place(
  ctx: DecorContext,
  material: 'solid' | 'decal' | 'grate' | 'louvre' | 'red',
  rect: Rect,
  top: number,
  low: number,
  high: number,
  color: number,
  tile?: readonly [number, number],
): void {
  const flush = high < 0.02;
  batch(ctx, material, (rect.minX + rect.maxX) / 2, (rect.minZ + rect.maxZ) / 2).box(
    { ...rect, minY: top + low, maxY: top + high },
    { color, tile, faces: flush ? ['+y'] : undefined },
  );
}

/** Low upstand with a darker cap, jointed every few metres. */
function parapet(ctx: DecorContext, roof: Solid, edge: Edge): void {
  const top = roof.maxY;
  for (const [a0, a1] of clearRuns(ctx, roof, edge, PARAPET_WIDTH)) {
    const pieces = Math.max(1, Math.round((a1 - a0) / 2.4));
    const step = (a1 - a0) / pieces;
    for (let i = 0; i < pieces; i++) {
      const from = a0 + i * step + 0.012;
      const to = a0 + (i + 1) * step - 0.012;
      place(ctx, 'solid', edge.rect(from, to, 0, PARAPET_WIDTH), top, 0, PARAPET_HEIGHT, PARAPET);
      place(ctx, 'solid', edge.rect(from, to, -0.05, PARAPET_WIDTH + 0.05), top, PARAPET_HEIGHT, PARAPET_HEIGHT + 0.07, CAP);
    }
  }
}

/** A ladder tray of cables lying just inside the parapet. */
function cableTray(ctx: DecorContext, roof: Solid, edge: Edge): void {
  const top = roof.maxY;
  for (const [a0, a1] of clearRuns(ctx, roof, edge, 1.3)) {
    const from = a0 + 0.8;
    const to = a1 - 0.8;
    if (to - from < 2) continue;
    place(ctx, 'decal', edge.rect(from, to, 0.72, 1.18), top, -0.01, 0.01, 0x6c788c);
    for (const inset of [0.72, 1.14]) place(ctx, 'solid', edge.rect(from, to, inset, inset + 0.04), top, 0, 0.055, STEEL);
    for (let a = from + 0.2; a < to; a += 0.55) place(ctx, 'solid', edge.rect(a, a + 0.07, 0.76, 1.14), top, 0, 0.035, STEEL);
    for (const inset of [0.84, 0.95, 1.05]) place(ctx, 'solid', edge.rect(from, to, inset, inset + 0.05), top, 0, 0.045, DARK);
  }
}

/** A service main on saddles, tucked against the parapet. */
function pipeRun(ctx: DecorContext, roof: Solid, edge: Edge): void {
  const top = roof.maxY;
  for (const [a0, a1] of clearRuns(ctx, roof, edge, 0.8)) {
    const from = a0 + 0.5;
    const to = a1 - 0.5;
    if (to - from < 2) continue;
    const solid = batch(ctx, 'solid', edge.point((from + to) / 2, 0.55).x, edge.point((from + to) / 2, 0.55).z);
    const point = (a: number, inset: number, y: number): Vec3 => ({ ...edge.point(a, inset), y });
    solid.tube(point(from, 0.55, top + 0.17), point(to, 0.55, top + 0.17), 0.095, 0xd6dde6, 9);
    solid.tube(point(from, 0.77, top + 0.11), point(to, 0.77, top + 0.11), 0.045, 0x8b97a8, 7);
    for (let a = from + 0.4; a < to; a += 2.2) {
      place(ctx, 'solid', edge.rect(a, a + 0.16, 0.42, 0.84), top, 0, 0.09, DARK);
      solid.tube(point(a + 0.03, 0.55, top + 0.17), point(a + 0.13, 0.55, top + 0.17), 0.12, STEEL, 9);
    }
  }
}

/** Cowls, small fan boxes and drums standing hard against a closed edge. */
function edgeVents(ctx: DecorContext, roof: Solid, edge: Edge, random: Random, steam: Vec3[]): void {
  const top = roof.maxY;
  for (const [a0, a1] of clearRuns(ctx, roof, edge, 1.3)) {
    const count = Math.floor((a1 - a0) / 6.5);
    for (let i = 0; i < count; i++) {
      const a = a0 + ((i + random.range(0.25, 0.75)) * (a1 - a0)) / count;
      const { x, z } = edge.point(a, 0.62);
      // Never near the running line, whatever the edge does.
      if (lineDistance(x, z) < 2.5) continue;
      const solid = batch(ctx, 'solid', x, z);
      const roll = random.next();
      if (roll < 0.38) {
        // Goose-neck vent: a riser with its mouth turned in over the deck.
        const mouth = { ...edge.point(a, 0.98), y: top + 0.56 };
        solid.tube({ x, y: top, z }, { x, y: top + 0.56, z }, 0.13, 0xd9e0e8, 10);
        solid.tube({ x, y: top + 0.56, z }, mouth, 0.14, 0xd9e0e8, 10);
        solid.tube(mouth, { ...edge.point(a, 1.03), y: top + 0.56 }, 0.17, DARK, 10);
        solid.tube({ x, y: top, z }, { x, y: top + 0.06, z }, 0.22, DARK, 10);
        if (random.chance(0.4)) steam.push({ x: mouth.x, y: top + 0.7, z: mouth.z });
      } else if (roll < 0.72) {
        const body = square(x, z, 0.3);
        place(ctx, 'solid', body, top, 0, 0.08, DARK);
        place(ctx, 'louvre', body, top, 0.08, 0.46, 0xc3ccd8, [0.6, 0.38]);
        place(ctx, 'solid', square(x, z, 0.34), top, 0.46, 0.52, 0xf0f3f7);
      } else {
        solid.tube({ x, y: top, z }, { x, y: top + 0.34, z }, 0.25, 0xcdd5df, 14);
        solid.tube({ x, y: top + 0.34, z }, { x, y: top + 0.42, z }, 0.31, 0x8b97a8, 14);
        solid.tube({ x, y: top + 0.42, z }, { x, y: top + 0.47, z }, 0.13, DARK, 10);
        if (random.chance(0.5)) steam.push({ x, y: top + 0.62, z });
      }
    }
  }
}

/**
 * A flat frame laid as four strips. A full plate under the grating would win the depth test at
 * range (decals are pulled toward the eye) and paint over it.
 */
function frame(ctx: DecorContext, rect: Rect, width: number, top: number, color: number): void {
  const { minX, maxX, minZ, maxZ } = rect;
  for (const strip of [
    { minX: minX - width, maxX: maxX + width, minZ: minZ - width, maxZ: minZ },
    { minX: minX - width, maxX: maxX + width, minZ: maxZ, maxZ: maxZ + width },
    { minX: minX - width, maxX: minX, minZ, maxZ },
    { minX: maxX, maxX: maxX + width, minZ, maxZ },
  ]) {
    place(ctx, 'decal', strip, top, -0.01, 0.012, color);
  }
}

/** Flush roof hatch: dark frame, plate, hinges and a recessed handle. */
function hatch(ctx: DecorContext, x: number, z: number, top: number): void {
  const half = 0.65;
  frame(ctx, square(x, z, half), 0.09, top, 0x556074);
  place(ctx, 'decal', square(x, z, half), top, -0.01, 0.012, 0xc0c9d6);
  for (const dx of [-0.35, 0.35]) place(ctx, 'solid', { minX: x + dx - 0.1, maxX: x + dx + 0.1, minZ: z - half - 0.04, maxZ: z - half + 0.1 }, top, 0, 0.035, DARK);
  place(ctx, 'solid', { minX: x - 0.18, maxX: x + 0.18, minZ: z + half - 0.26, maxZ: z + half - 0.19 }, top, 0, 0.03, DARK);
}

function grating(ctx: DecorContext, rect: Rect, top: number): void {
  frame(ctx, rect, 0.09, top, 0x66748a);
  place(ctx, 'grate', rect, top, -0.01, 0.016, 0xffffff, TILE.grate);
}

/** Areas of deck already spoken for by markings, decor and checkpoint rings. */
function reserved(ctx: DecorContext): Rect[] {
  const list: Rect[] = [];
  for (const d of ctx.level.decor) {
    if (d.type === 'arrow') list.push(square(d.x, d.z, 1.5));
    else if (d.type === 'stripe' || d.type === 'grate') {
      list.push({ minX: d.x - d.w / 2, maxX: d.x + d.w / 2, minZ: d.z - d.d / 2, maxZ: d.z + d.d / 2 });
    } else if (d.type === 'flag' || d.type === 'sign') list.push(square(d.x, d.z, 0.6));
    else if (d.type === 'finishGate') list.push(square(d.x, d.z, d.width / 2 + 0.6));
  }
  for (const c of ctx.level.checkpoints) list.push(square(c.spawn.x, c.spawn.z, 1.4));
  return list;
}

/** Grates and hatches flush in the open deck, to either side of the running line. */
function deckFittings(ctx: DecorContext, roof: Solid, taken: Rect[], random: Random): void {
  const width = roof.maxX - roof.minX;
  const depth = roof.maxZ - roof.minZ;
  const wanted = Math.min(9, Math.max(2, Math.round((width * depth) / 55)));
  const alongX = width >= depth;
  let placed = 0;
  for (let tries = 0; tries < wanted * 14 && placed < wanted; tries++) {
    const x = roof.minX + random.range(1.8, width - 1.8);
    const z = roof.minZ + random.range(1.8, depth - 1.8);
    const kind = random.next();
    // Long grilles lie along the roof, so they streak past rather than cross the path.
    const long = random.range(2, 3.4);
    const short = random.range(0.8, 1.6);
    const w = kind < 0.6 ? (alongX ? long : short) : 1.5;
    const d = kind < 0.6 ? (alongX ? short : long) : 1.5;
    const rect = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
    if (rect.minX < roof.minX + 1.3 || rect.maxX > roof.maxX - 1.3) continue;
    if (rect.minZ < roof.minZ + 1.3 || rect.maxZ > roof.maxZ - 1.3) continue;
    if (lineDistance(x, z) < 1.7 + Math.max(w, d) / 2) continue;
    if (taken.some((t) => overlaps(t, rect, 0.45))) continue;
    if (ctx.solids.some((s) => s !== roof && s.maxY > roof.maxY && s.minY < roof.maxY + 1.5 && overlaps(s, rect, 0.6))) continue;
    if (kind < 0.6) grating(ctx, rect, roof.maxY);
    else hatch(ctx, x, z, roof.maxY);
    taken.push(rect);
    placed++;
  }
}

/** Dark expansion joints across the run, a beat the eye can count at speed. */
function expansionJoints(ctx: DecorContext, roof: Solid): void {
  const alongX = roof.maxX - roof.minX >= roof.maxZ - roof.minZ;
  const [a0, a1] = alongX ? [roof.minX, roof.maxX] : [roof.minZ, roof.maxZ];
  const pieces = Math.max(1, Math.round((a1 - a0) / 6));
  for (let i = 1; i < pieces; i++) {
    const a = a0 + (i * (a1 - a0)) / pieces;
    const rect = alongX
      ? { minX: a - 0.06, maxX: a + 0.06, minZ: roof.minZ + 0.45, maxZ: roof.maxZ - 0.45 }
      : { minZ: a - 0.06, maxZ: a + 0.06, minX: roof.minX + 0.45, maxX: roof.maxX - 0.45 };
    place(ctx, 'decal', rect, roof.maxY, -0.01, 0.005, JOINT);
  }
}

/** Dresses every course roof. Returns the places steam rises from. */
export function dressRoofs(ctx: DecorContext): Vec3[] {
  const steam: Vec3[] = [];
  const taken = reserved(ctx);
  const poles = ctx.flags.map((f) => ({ x: f.x, z: f.z }));
  let order = 0;
  for (const roof of ctx.solids) {
    if (roof.style !== 'tower') continue;
    const random = createRandom(roof.id * 131 + 7);
    const closed = edges(roof).filter((edge) => !onRoute(ctx, roof, edge));
    closed.forEach((edge, i) => {
      parapet(ctx, roof, edge);
      // Where the level already lays a main along this side, leave it on its own.
      const piped = ctx.level.decor.some((d) => {
        if (d.type !== 'pipe') return false;
        const strip = edge.rect(edge.from, edge.to, 0, 1.4);
        const run = {
          minX: Math.min(d.from.x, d.to.x),
          maxX: Math.max(d.from.x, d.to.x),
          minZ: Math.min(d.from.z, d.to.z),
          maxZ: Math.max(d.from.z, d.to.z),
        };
        return Math.abs(d.from.y - roof.maxY) < 1 && overlaps(run, strip, 0.05);
      });
      if (piped) return;
      if ((order + i) % 2) cableTray(ctx, roof, edge);
      else pipeRun(ctx, roof, edge);
      edgeVents(ctx, roof, edge, random, steam);

      // A flag at the far end of every other closed side.
      if ((order + i) % 2) return;
      const p = edge.point((order + i) % 4 ? edge.from + 1.1 : edge.to - 1.1, 0.55);
      if (poles.some((other) => Math.hypot(other.x - p.x, other.z - p.z) < 7)) return;
      if (ctx.solids.some((s) => s !== roof && s.maxY > roof.maxY && overlaps(s, square(p.x, p.z, 0.4)))) return;
      poles.push(p);
      ctx.flags.push({ x: p.x, y: roof.maxY, z: p.z, height: random.range(3.6, 4.6) });
    });
    deckFittings(ctx, roof, taken, random);
    expansionJoints(ctx, roof);
    order++;
  }
  return steam;
}
