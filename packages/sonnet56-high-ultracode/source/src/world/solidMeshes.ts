/**
 * One builder per SolidStyle. Each fills the solid's collision box with its own look;
 * anything that sticks out is a few centimetres of trim, or hangs where nobody can stand.
 */
import { Batcher, SIDE_FACES, type Face } from './meshBuilder';
import { RED, type LevelMaterials } from './materials';
import { TILE, type FacadeStyle } from './textures';
import { createRandom } from './random';
import type { Box, Solid } from './types';

const WHITE = 0xffffff;
const TRIM = 0xf4f6f8;
const STEEL = 0xaab4c0;
const DARK = 0x39424f;
const SHADOW_LINE = 0x6d7a8c;
const PANEL = 0xdbe1e8;
const LIP = 0.04;

/** Looks cycled through the course buildings so neighbours never match. */
const TOWER_LOOKS: (FacadeStyle | 'glass')[] = ['ribbon', 'punched', 'glass', 'banded', 'accent', 'fins', 'ribbon', 'glass'];

export interface BuildContext {
  batcher: Batcher;
  materials: LevelMaterials;
  solids: readonly Solid[];
}

const centreX = (b: Box): number => (b.minX + b.maxX) / 2;
const centreZ = (b: Box): number => (b.minZ + b.maxZ) / 2;

function at(ctx: BuildContext, material: keyof Omit<LevelMaterials, 'facades'>, box: Box) {
  return ctx.batcher.to(ctx.materials[material], centreX(box), centreZ(box));
}

/** A box given relative to another one: insets from each side, and absolute heights. */
function inset(b: Box, by: number, minY = b.minY, maxY = b.maxY): Box {
  return { minX: b.minX + by, maxX: b.maxX - by, minZ: b.minZ + by, maxZ: b.maxZ - by, minY, maxY };
}

/**
 * A thin slab against one side face of `b`, spanning [a0, a1] along it. Its outer surface is
 * `depth` proud of the face (negative: recessed behind it).
 */
export function onFace(b: Box, face: Face, a0: number, a1: number, minY: number, maxY: number, depth: number): Box {
  const back = Math.min(0, depth) - 0.02;
  switch (face) {
    case '+x':
      return { minX: b.maxX + back, maxX: b.maxX + depth, minZ: a0, maxZ: a1, minY, maxY };
    case '-x':
      return { minX: b.minX - depth, maxX: b.minX - back, minZ: a0, maxZ: a1, minY, maxY };
    case '+z':
      return { minZ: b.maxZ + back, maxZ: b.maxZ + depth, minX: a0, maxX: a1, minY, maxY };
    default:
      return { minZ: b.minZ - depth, maxZ: b.minZ - back, minX: a0, maxX: a1, minY, maxY };
  }
}

/** Extent of a side face along its horizontal axis. */
export function faceSpan(b: Box, face: Face): [number, number] {
  return face === '+x' || face === '-x' ? [b.minZ, b.maxZ] : [b.minX, b.maxX];
}

type Point2 = readonly [number, number];

const QUAD_UV = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;

/**
 * A flat shape on one side face of `b`. Points are [u, y]: u runs rightward, as seen from in
 * front of the face, from `along` (a world coordinate on the face's horizontal axis).
 */
export function faceQuad(
  builder: ReturnType<typeof at>,
  b: Box,
  face: Face,
  along: number,
  points: readonly Point2[],
  proud: number,
  color: number,
): void {
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const [au, av] = points[i];
    const [bu, bv] = points[(i + 1) % 4];
    area += au * bv - bu * av;
  }
  const ordered = area > 0 ? points : [...points].reverse();
  builder.quad(
    ordered.map(([u, y]): [number, number, number] => {
      if (face === '+z') return [along + u, y, b.maxZ + proud];
      if (face === '-z') return [along - u, y, b.minZ - proud];
      if (face === '+x') return [b.maxX + proud, y, along - u];
      return [b.minX - proud, y, along + u];
    }),
    QUAD_UV,
    color,
  );
}

/** A chevron on a side face, `rise` 1 pointing up and -1 pointing down. `y` is its lower edge. */
function chevron(
  builder: ReturnType<typeof at>,
  b: Box,
  face: Face,
  along: number,
  y: number,
  width: number,
  height: number,
  stroke: number,
  rise: 1 | -1,
  proud: number,
  color: number,
): void {
  const v = (h: number) => (rise > 0 ? y + h : y + height - h);
  for (const side of [-1, 1]) {
    const end = (side * width) / 2;
    faceQuad(builder, b, face, along, [[0, v(height)], [end, v(stroke)], [end, v(0)], [0, v(height - stroke)]], proud, color);
  }
}

/** Raised edge around a flat top, with a dark rim outside and a shadow line just inside it. */
function coping(ctx: BuildContext, b: Box, width: number, color: number = 0xdfe5ec): void {
  const y = b.maxY;
  const solid = at(ctx, 'solid', b);
  const o = LIP;
  const strips: Box[] = [
    { minX: b.minX - o, maxX: b.maxX + o, minZ: b.minZ - o, maxZ: b.minZ + width, minY: y - 0.2, maxY: y + 0.035 },
    { minX: b.minX - o, maxX: b.maxX + o, minZ: b.maxZ - width, maxZ: b.maxZ + o, minY: y - 0.2, maxY: y + 0.035 },
    { minX: b.minX - o, maxX: b.minX + width, minZ: b.minZ + width, maxZ: b.maxZ - width, minY: y - 0.2, maxY: y + 0.035 },
    { minX: b.maxX - width, maxX: b.maxX + o, minZ: b.minZ + width, maxZ: b.maxZ - width, minY: y - 0.2, maxY: y + 0.035 },
  ];
  for (const strip of strips) solid.box(strip, { color });

  const decal = at(ctx, 'decal', b);
  const flat = (minX: number, maxX: number, minZ: number, maxZ: number, lift: number, tone: number) =>
    decal.box({ minX, maxX, minZ, maxZ, minY: y - 0.01, maxY: y + lift }, { color: tone, faces: ['+y'] });
  const ring = (inner: number, outer: number, lift: number, tone: number) => {
    const x0 = b.minX + inner;
    const x1 = b.maxX - inner;
    const z0 = b.minZ + inner;
    const z1 = b.maxZ - inner;
    const t = outer - inner;
    flat(x0, x1, z0, z0 + t, lift, tone);
    flat(x0, x1, z1 - t, z1, lift, tone);
    flat(x0, x0 + t, z0 + t, z1 - t, lift, tone);
    flat(x1 - t, x1, z0 + t, z1 - t, lift, tone);
  };
  ring(width, width + 0.09, 0.004, SHADOW_LINE);
  // The darker nosing that draws the roof's outline, clearest where it matters: at a gap.
  ring(-LIP, 0.13, 0.042, 0x6f7e96);
}

function tower(ctx: BuildContext, s: Solid, order: number): void {
  const look = TOWER_LOOKS[order % TOWER_LOOKS.length];
  const top = s.maxY;
  const walls =
    look === 'glass' ? at(ctx, 'glass', s) : ctx.batcher.to(ctx.materials.facades[look], centreX(s), centreZ(s));
  walls.box(s, { faces: SIDE_FACES, tile: look === 'glass' ? TILE.curtain : TILE.facade, vOrigin: top - 1.1 });
  at(ctx, 'roof', s).box(s, { faces: ['+y'], tile: TILE.roof });

  const concrete = at(ctx, 'concrete', s);
  const solid = at(ctx, 'solid', s);
  const random = createRandom(s.id * 97);
  for (const face of SIDE_FACES) {
    const [a0, a1] = faceSpan(s, face);
    // Parapet fascia with its shadow line, and two ledges further down.
    concrete.box(onFace(s, face, a0 - LIP, a1 + LIP, top - 0.95, top - 0.19, LIP), { tile: TILE.concrete });
    solid.box(onFace(s, face, a0, a1, top - 1.1, top - 0.95, 0.02), { color: SHADOW_LINE });
    for (const drop of [8.1, 22.1]) {
      concrete.box(onFace(s, face, a0 - 0.2, a1 + 0.2, top - drop, top - drop + 0.4, 0.22), {
        tile: TILE.concrete,
        faces: ['+x', '-x', '+y', '-y', '+z', '-z'],
      });
    }
    // Wall-hung condensers and downpipes, well below anyone's feet.
    const count = Math.floor((a1 - a0) / 7);
    for (let i = 0; i < count; i++) {
      const a = a0 + 1.5 + random.next() * (a1 - a0 - 3.4);
      const y = top - 7.4 + Math.floor(random.next() * 2) * 3.5;
      solid.box(onFace(s, face, a, a + 1.1, y, y + 0.7, 0.42), { color: PANEL });
      at(ctx, 'louvre', s).box(onFace(s, face, a + 0.12, a + 0.98, y + 0.1, y + 0.6, 0.44), {
        color: STEEL,
        tile: [1, 0.55],
      });
    }
    for (const a of [a0 + 0.5, a1 - 0.75]) {
      solid.box(onFace(s, face, a, a + 0.25, s.minY, top - 1.1, 0.16), { color: PANEL });
    }
  }
  coping(ctx, s, 0.42);

  // Small drains; hatches, grilles and edge dressing come from the roof dressing pass.
  const grate = at(ctx, 'grate', s);
  const drains = Math.floor(((s.maxX - s.minX) * (s.maxZ - s.minZ)) / 260);
  for (let i = 0; i < drains; i++) {
    const x = s.minX + 1.6 + random.next() * (s.maxX - s.minX - 4);
    const z = s.minZ + 1.6 + random.next() * (s.maxZ - s.minZ - 4);
    const drain = { minX: x, maxX: x + 0.4, minZ: z, maxZ: z + 0.4, minY: top - 0.01, maxY: top + 0.007 };
    grate.box(drain, { faces: ['+y'], tile: [0.4, 0.4] });
  }
}

function deck(ctx: BuildContext, s: Solid): void {
  at(ctx, 'concrete', s).box(s, { faces: SIDE_FACES, tile: TILE.concrete });
  at(ctx, 'roof', s).box(s, { faces: ['+y'], tile: TILE.roof });
  coping(ctx, s, 0.25);
}

const ALL_FACES: readonly Face[] = ['+x', '-x', '+y', '-y', '+z', '-z'];

/** What rides on top of a slide gate. Every variant fills the collision box, so none looks passable. */
type GateTop = 'screen' | 'pipes' | 'ducting' | 'tanks';
const GATE_TOPS: readonly GateTop[] = ['screen', 'pipes', 'ducting', 'tanks'];

/**
 * Overhead plant run: the thing you slide under. The red duct at head height with its
 * down-chevrons is the same on every gate, so the colour marks exactly the part that matters.
 */
function slideGate(ctx: BuildContext, s: Solid, order: number): void {
  const alongX = s.maxX - s.minX > s.maxZ - s.minZ;
  const faces: Face[] = alongX ? ['+z', '-z'] : ['+x', '-x'];
  const [a0, a1] = alongX ? [s.minX, s.maxX] : [s.minZ, s.maxZ];
  const thickness = alongX ? s.maxZ - s.minZ : s.maxX - s.minX;
  const middle = alongX ? centreZ(s) : centreX(s);
  const lower = s.minY + 1.25;
  const base = lower + 0.14;
  const upper = s.maxY - 0.3;
  const top = GATE_TOPS[order % GATE_TOPS.length];
  const panels = at(ctx, 'redPanel', s);
  const red = at(ctx, 'red', s);
  const solid = at(ctx, 'solid', s);
  const louvre = at(ctx, 'louvre', s);
  const paint = at(ctx, 'paint', s);

  panels.box(inset(s, 0.04, s.minY, lower), { faces: ALL_FACES, tile: TILE.redPanel });
  solid.box(inset(s, 0.12, lower, base), { color: DARK, faces: ALL_FACES });

  /** A point on the gate: `a` along the span, `c` across it from the middle. */
  const point = (a: number, c: number, y: number) =>
    alongX ? { x: a, y, z: middle + c } : { x: middle + c, y, z: a };
  const span = (from: number, to: number, half: number, minY: number, maxY: number): Box =>
    alongX
      ? { minX: from, maxX: to, minZ: middle - half, maxZ: middle + half, minY, maxY }
      : { minZ: from, maxZ: to, minX: middle - half, maxX: middle + half, minY, maxY };
  const half = thickness / 2;

  const bays = Math.max(1, Math.round((a1 - a0) / 2.6));
  const step = (a1 - a0) / bays;

  if (top === 'screen') {
    solid.box(inset(s, 0.07, base, upper), { color: PANEL, faces: ALL_FACES });
    solid.box(inset(s, 0.02, upper, s.maxY), { color: TRIM, faces: ALL_FACES });
    for (let i = 0; i < bays; i++) {
      for (const face of faces) {
        louvre.box(onFace(s, face, a0 + i * step + 0.3, a0 + (i + 1) * step - 0.3, lower + 0.42, upper - 0.28, -0.05), {
          color: STEEL,
          tile: [1, 0.7],
          faces: ALL_FACES,
        });
      }
    }
  } else if (top === 'pipes') {
    // Four fat mains to a side, stacked over a dark core so nothing shows through.
    const radius = (s.maxY - base) / 8;
    const reach = half - radius - 0.02;
    solid.box(span(a0 + 0.08, a1 - 0.08, Math.max(0.12, reach), base, s.maxY - radius), { color: DARK, faces: ALL_FACES });
    for (let i = 0; i < 4; i++) {
      const y = base + radius * (2 * i + 1);
      for (const c of [-reach, reach]) {
        solid.tube(point(a0 + 0.02, c, y), point(a1 - 0.02, c, y), radius - 0.012, i % 2 ? 0xb9c4d1 : 0xeef1f5, 12);
        for (let k = 0; k < bays; k++) {
          const a = a0 + (k + 0.5) * step;
          solid.tube(point(a - 0.07, c, y), point(a + 0.07, c, y), radius + 0.012, STEEL, 12);
        }
      }
    }
  } else if (top === 'ducting') {
    // Two galvanised trunks with bolted joints.
    const gap = 0.26;
    const height = (s.maxY - base - gap) / 2;
    solid.box(span(a0 + 0.3, a1 - 0.3, Math.max(0.1, half - 0.3), base, s.maxY - 0.2), { color: DARK, faces: ALL_FACES });
    const joints = Math.max(2, Math.round((a1 - a0) / 1.5));
    for (const y of [base, base + height + gap]) {
      solid.box(span(a0 + 0.04, a1 - 0.04, half - 0.08, y, y + height), { color: 0xc4ceda, faces: ALL_FACES });
      for (let i = 0; i <= joints; i++) {
        const a = a0 + (i * (a1 - a0 - 0.12)) / joints;
        solid.box(span(a, a + 0.12, half - 0.015, y, y + height), { color: 0x8f9cb0, faces: ALL_FACES });
        solid.box(span(a + 0.035, a + 0.085, half, y - 0.01, y + height + 0.01), { color: 0xeef1f5, faces: ALL_FACES });
      }
      // Stiffening creases between the flanges.
      for (let i = 0; i < joints; i++) {
        const a = a0 + ((i + 0.5) * (a1 - a0 - 0.12)) / joints;
        for (const face of faces) {
          for (const lift of [0.3, 0.68]) {
            solid.box(onFace(s, face, a - 0.5, a + 0.5, y + height * lift, y + height * lift + 0.05, -0.072), { color: 0x9aa6b8, faces: ALL_FACES });
          }
        }
      }
    }
    // Access doors break up the long faces.
    for (let i = 1; i < joints; i += 3) {
      const a = a0 + ((i + 0.5) * (a1 - a0 - 0.12)) / joints;
      for (const face of faces) {
        louvre.box(onFace(s, face, a - 0.45, a + 0.45, base + 0.2, base + height - 0.2, -0.06), {
          color: STEEL,
          tile: [0.9, 0.4],
          faces: ALL_FACES,
        });
      }
    }
  } else {
    // A rack of pressure vessels, shoulder to shoulder.
    const count = Math.max(2, Math.round((a1 - a0) / Math.min(1.7, Math.max(1.15, thickness))));
    const pitch = (a1 - a0) / count;
    const radius = Math.min(half - 0.03, pitch / 2 - 0.04);
    const rows = thickness > 2.4 ? [-(half - radius - 0.03), half - radius - 0.03] : [0];
    const core = rows.length > 1 ? half - radius : 0.12;
    solid.box(span(a0 + 0.06, a1 - 0.06, core, base, s.maxY - 0.35), { color: DARK, faces: ALL_FACES });
    for (let i = 0; i < count; i++) {
      const a = a0 + (i + 0.5) * pitch;
      for (const c of rows) {
        solid.tube(point(a, c, base + 0.1), point(a, c, s.maxY - 0.28), radius, 0xe6eaf0, 14);
        solid.tube(point(a, c, s.maxY - 0.28), point(a, c, s.maxY - 0.1), radius * 0.8, 0xcfd7e1, 14);
        solid.tube(point(a, c, s.maxY - 0.1), point(a, c, s.maxY), radius * 0.35, DARK, 8);
        for (const y of [base + 0.35, s.maxY - 0.6]) {
          solid.tube(point(a, c, y), point(a, c, y + 0.09), radius + 0.02, STEEL, 14);
        }
      }
    }
    solid.box(span(a0, a1, half - 0.02, base, base + 0.12), { color: STEEL, faces: ALL_FACES });
  }

  // Red flanges wrap the duct; slim steel frames carry on up the flat-sided tops.
  for (let i = 0; i <= bays; i++) {
    const a = Math.min(a1 - 0.14, Math.max(a0, a0 + i * step - 0.07));
    const flange: Box = alongX ? { ...s, minX: a, maxX: a + 0.14 } : { ...s, minZ: a, maxZ: a + 0.14 };
    red.box({ ...flange, minY: s.minY, maxY: lower }, { faces: ALL_FACES });
    if (top !== 'screen' && top !== 'pipes') continue;
    for (const face of faces) {
      const [f0, f1] = faceSpan(flange, face);
      const rise = top === 'screen' ? upper : s.maxY;
      solid.box(onFace(s, face, f0 + 0.03, f1 - 0.03, base, rise, -0.01), { color: STEEL, faces: ALL_FACES });
    }
  }
  // A white chevron pointing down on every other bay: duck under here.
  for (let i = 0; i < bays; i += 2) {
    const centre = a0 + (i + 0.5) * step;
    for (const face of faces) chevron(paint, s, face, centre, s.minY + 0.34, 1.2, 0.62, 0.24, -1, -0.025, WHITE);
  }

  // Steel gantry legs just outside the roof edges carry the weight.
  for (const [end, sign] of [
    [a0, -1],
    [a1, 1],
  ]) {
    const near = end + sign * LIP;
    const far = end + sign * 0.32;
    const depth = Math.min(thickness, 0.5);
    const leg = (offset: number, minY: number, maxY: number, size: number): Box => {
      const u0 = Math.min(near, far);
      const u1 = Math.max(near, far);
      return alongX
        ? { minX: u0, maxX: u1, minZ: middle + offset - size / 2, maxZ: middle + offset + size / 2, minY, maxY }
        : { minZ: u0, maxZ: u1, minX: middle + offset - size / 2, maxX: middle + offset + size / 2, minY, maxY };
    };
    const floor = s.minY - 1.15;
    for (const offset of thickness > 2 ? [-thickness / 2 + 0.3, thickness / 2 - 0.3] : [0]) {
      solid.box(leg(offset, floor - 2.6, s.maxY + 0.15, 0.24), { color: DARK });
    }
    for (const y of [floor - 2.4, floor - 0.5, s.minY + 0.2, s.maxY - 0.3]) {
      solid.box(leg(0, y, y + 0.16, Math.max(depth, thickness - 0.3)), { color: STEEL });
    }
  }
}

/** Short red pipe laid across the bridge. */
function barrierPipe(ctx: BuildContext, s: Solid): void {
  const alongX = s.maxX - s.minX > s.maxZ - s.minZ;
  const red = at(ctx, 'red', s);
  const radius = Math.min(s.maxY - s.minY, alongX ? s.maxZ - s.minZ : s.maxX - s.minX) / 2 - 0.02;
  const y = s.minY + radius + 0.02;
  const end = (a: number) => (alongX ? { x: a, y, z: centreZ(s) } : { x: centreX(s), y, z: a });
  const [a0, a1] = alongX ? [s.minX, s.maxX] : [s.minZ, s.maxZ];
  red.tube(end(a0), end(a1), radius, WHITE, 14);
  for (const a of [a0, (a0 + a1) / 2 - 0.06, a1 - 0.12]) {
    const flange: Box = alongX ? { ...s, minX: a, maxX: a + 0.12 } : { ...s, minZ: a, maxZ: a + 0.12 };
    red.box(flange);
  }
}

/**
 * Waist-high row of red crates with white lids and up-chevrons: the vault obstacle. Lids and
 * the gaps between crates keep it apart from the red band of a slide gate behind it.
 */
function redBlock(ctx: BuildContext, s: Solid): void {
  const alongX = s.maxX - s.minX > s.maxZ - s.minZ;
  const [a0, a1] = alongX ? [s.minX, s.maxX] : [s.minZ, s.maxZ];
  const count = Math.max(1, Math.round((a1 - a0) / 1.8));
  const step = (a1 - a0) / count;
  const red = at(ctx, 'red', s);
  const panels = at(ctx, 'redPanel', s);
  const solid = at(ctx, 'solid', s);
  const paint = at(ctx, 'paint', s);
  const faces: Face[] = alongX ? ['+z', '-z'] : ['+x', '-x'];
  const lid = s.maxY - 0.2;
  solid.box(inset(s, 0.05, s.minY, s.minY + 0.1), { color: DARK });
  // Dark core seen down the gaps.
  solid.box(inset(s, 0.14, s.minY + 0.1, lid), { color: DARK });
  for (let i = 0; i < count; i++) {
    const from = a0 + i * step + (i === 0 ? 0 : 0.055);
    const to = a0 + (i + 1) * step - (i === count - 1 ? 0 : 0.055);
    const part: Box = alongX ? { ...s, minX: from, maxX: to } : { ...s, minZ: from, maxZ: to };
    panels.box(inset(part, 0.012, s.minY + 0.1, lid), { tile: TILE.redPanel });
    red.box(inset(part, 0, s.minY + 0.1, s.minY + 0.17));
    solid.box({ ...part, minY: lid }, { color: 0xf6f8fa });
    solid.box(inset(part, 0.1, s.maxY - 0.012, s.maxY + 0.006), { color: 0xd5dce6, faces: ['+y'] });
    for (const face of faces) {
      const centre = (from + to) / 2;
      const width = Math.min(0.95, to - from - 0.4);
      for (const y of [s.minY + 0.2, s.minY + 0.44]) chevron(paint, part, face, centre, y, width, 0.27, 0.13, 1, 0.004, WHITE);
    }
  }
}

/**
 * The faces of a ledge that have open roof in front of them: the ones a runner can arrive at.
 */
function climbFaces(ctx: BuildContext, s: Solid): Face[] {
  const host = ctx.solids.find(
    (t) => t.style === 'tower' && centreX(s) >= t.minX && centreX(s) <= t.maxX && centreZ(s) >= t.minZ && centreZ(s) <= t.maxZ,
  );
  if (!host) return ['+z'];
  const room: [Face, number][] = [
    ['+x', host.maxX - s.maxX],
    ['-x', s.minX - host.minX],
    ['+z', host.maxZ - s.maxZ],
    ['-z', s.minZ - host.minZ],
  ];
  return room.filter(([, depth]) => depth > 2).map(([face]) => face);
}

/** High white block with a red grab lip; stacked up-chevrons on the side you climb. */
function redLedge(ctx: BuildContext, s: Solid): void {
  at(ctx, 'concrete', s).box(s, { faces: SIDE_FACES, tile: TILE.concrete, vOrigin: s.minY });
  at(ctx, 'roof', s).box(s, { faces: ['+y'], tile: TILE.roof });
  const red = at(ctx, 'red', s);
  const paint = at(ctx, 'paint', s);
  const solid = at(ctx, 'solid', s);
  const y = s.maxY;
  const height = y - s.minY;
  for (const face of SIDE_FACES) {
    const [a0, a1] = faceSpan(s, face);
    red.box(onFace(s, face, a0 - 0.035, a1 + 0.035, y - 0.3, y + 0.035, 0.035));
    solid.box(onFace(s, face, a0, a1, s.minY, s.minY + 0.16, 0.015), { color: SHADOW_LINE });
    for (let a = a0 + 3; a < a1 - 0.5; a += 3) {
      solid.box(onFace(s, face, a, a + 0.03, s.minY + 0.16, y - 0.3, 0.006), { color: SHADOW_LINE });
    }
  }
  for (const face of climbFaces(ctx, s)) {
    // A red strip back from the lip, so the top edge is visible from below and from a jump.
    const strip = { minX: s.minX, maxX: s.maxX, minZ: s.minZ, maxZ: s.maxZ, minY: y, maxY: y + 0.042 };
    if (face === '+z') strip.minZ = s.maxZ - 0.55;
    if (face === '-z') strip.maxZ = s.minZ + 0.55;
    if (face === '+x') strip.minX = s.maxX - 0.55;
    if (face === '-x') strip.maxX = s.minX + 0.55;
    paint.box(strip, { color: RED });

    const [a0, a1] = faceSpan(s, face);
    const columns = Math.max(1, Math.round((a1 - a0) / 3.6));
    const step = (a1 - a0) / columns;
    const size = (height - 0.56) / 3;
    for (let i = 0; i < columns; i++) {
      const along = a0 + (i + 0.5) * step;
      for (let k = 0; k < 3; k++) {
        chevron(paint, s, face, along, s.minY + 0.2 + k * size, 1.3, size * 1.05, size * 0.46, 1, 0.014, RED);
      }
    }
  }
}

/** Highest walkable top within a few metres of a wall tower: the height the run is read from. */
function neighbourRoof(ctx: BuildContext, wall: Solid): number {
  const reach = 6;
  let best = -Infinity;
  for (const s of ctx.solids) {
    if (s.style !== 'tower' && s.style !== 'deck' && s.style !== 'redLedge') continue;
    if (s.maxX < wall.minX - reach || s.minX > wall.maxX + reach) continue;
    if (s.maxZ < wall.minZ - reach || s.minZ > wall.maxZ + reach) continue;
    best = Math.max(best, s.maxY);
  }
  return Number.isFinite(best) ? best : wall.maxY - 8;
}

function wallTower(ctx: BuildContext, s: Solid): void {
  const roof = neighbourRoof(ctx, s);
  at(ctx, 'wallGlass', s).box(s, { faces: SIDE_FACES, tile: TILE.curtain, vOrigin: roof });
  at(ctx, 'roof', s).box(s, { faces: ['+y'], tile: TILE.roof });
  coping(ctx, s, 0.3);

  const solid = at(ctx, 'solid', s);
  const paint = at(ctx, 'paint', s);
  const low = roof + 0.75;
  const high = roof + 2.15;
  for (const face of SIDE_FACES) {
    const [a0, a1] = faceSpan(s, face);
    solid.box(onFace(s, face, a0 - LIP, a1 + LIP, s.maxY - 0.8, s.maxY - 0.19, LIP), { color: TRIM });
    // White frame at the corners and a sill at deck height.
    for (const a of [a0, a1 - 0.22]) {
      solid.box(onFace(s, face, a, a + 0.22, s.minY, s.maxY - 0.8, 0.035), { color: TRIM });
    }
    solid.box(onFace(s, face, a0, a1, roof - 0.5, roof - 0.05, 0.02), { color: TRIM });
    // The running band.
    paint.box(onFace(s, face, a0 - 0.035, a1 + 0.035, low, high, 0.035), { color: RED });
    paint.box(onFace(s, face, a0 - 0.03, a1 + 0.03, low - 0.3, low - 0.16, 0.03), { color: RED });
    paint.box(onFace(s, face, a0 - 0.03, a1 + 0.03, high + 0.12, high + 0.2, 0.03), { color: WHITE });
  }
  // Chevrons on the long faces point the way to run.
  const mid = (low + high) / 2;
  for (const [x, facing] of [
    [s.maxX + 0.05, 1],
    [s.minX - 0.05, -1],
  ]) {
    for (let z = s.maxZ - 3; z > s.minZ + 2; z -= 4.2) {
      for (const shift of [0, 0.7]) {
        const tip = z - shift - 0.55;
        const back = z - shift;
        const arms: [number, number, number][][] = [
          [[x, mid, tip], [x, mid - 0.5, back], [x, mid - 0.5, back + 0.32], [x, mid, tip + 0.32]],
          [[x, mid + 0.5, back], [x, mid, tip], [x, mid, tip + 0.32], [x, mid + 0.5, back + 0.32]],
        ];
        for (const corners of arms) {
          // On the east face the winding has to flip to keep the front outward.
          if (facing > 0) corners.reverse();
          paint.quad(corners, [[0, 0], [1, 0], [1, 1], [0, 1]], WHITE);
        }
      }
    }
  }
  endChevrons(ctx, s, mid);
}

/** On the end a runner can hit face-first, chevrons point round to the side with the run. */
function endChevrons(ctx: BuildContext, wall: Solid, mid: number): void {
  const centre = centreX(wall);
  const beside = ctx.solids.filter(
    (s) => s.style === 'tower' && s.maxX > wall.minX - 6 && s.minX < wall.maxX + 6 && s.maxZ > wall.minZ - 6 && s.minZ < wall.maxZ + 6,
  );
  if (beside.length === 0) return;
  const toward = beside.reduce((sum, s) => sum + centreX(s), 0) / beside.length > centre ? 1 : -1;
  const paint = at(ctx, 'paint', wall);
  const z = wall.maxZ + 0.05;
  for (const offset of [1.2, -0.1]) {
    const tip = centre + toward * offset;
    const x = (along: number) => tip - toward * along;
    const arms: [number, number, number][][] = [
      [[x(0), mid, z], [x(0.55), mid - 0.5, z], [x(0.87), mid - 0.5, z], [x(0.32), mid, z]],
      [[x(0.55), mid + 0.5, z], [x(0), mid, z], [x(0.32), mid, z], [x(0.87), mid + 0.5, z]],
    ];
    for (const corners of arms) {
      // Mirrored chevrons need the winding flipped to keep the front outward.
      if (toward > 0) corners.reverse();
      paint.quad(corners, [[0, 0], [1, 0], [1, 1], [0, 1]], WHITE);
    }
  }
}

/** Packaged air handler: louvred sides, round extractor fans on top. */
function airUnit(ctx: BuildContext, s: Solid): void {
  const height = s.maxY - s.minY;
  const solid = at(ctx, 'solid', s);
  const louvre = at(ctx, 'louvre', s);
  solid.box(inset(s, 0.04, s.minY, s.minY + 0.14), { color: DARK });
  solid.box(inset(s, 0.02, s.minY + 0.14, s.maxY - 0.1), { color: PANEL });
  solid.box({ ...s, minY: s.maxY - 0.1 }, { color: TRIM });
  for (const face of SIDE_FACES) {
    const [a0, a1] = faceSpan(s, face);
    const bays = Math.max(1, Math.round((a1 - a0) / 1.3));
    const step = (a1 - a0) / bays;
    for (let i = 0; i < bays; i++) {
      louvre.box(onFace(s, face, a0 + i * step + 0.12, a0 + (i + 1) * step - 0.12, s.minY + 0.28, s.maxY - 0.24, -0.008), {
        color: 0x8d99a8,
        tile: [1, Math.max(0.4, height - 0.55)],
      });
    }
  }
  // Fans sit flat in the lid.
  const alongX = s.maxX - s.minX >= s.maxZ - s.minZ;
  const length = alongX ? s.maxX - s.minX : s.maxZ - s.minZ;
  const width = alongX ? s.maxZ - s.minZ : s.maxX - s.minX;
  const count = Math.max(1, Math.floor(length / Math.min(width, 2.2)));
  const radius = Math.min(width, length / count) * 0.38;
  const fans = at(ctx, 'fan', s);
  for (let i = 0; i < count; i++) {
    const along = (i + 0.5) * (length / count);
    const x = alongX ? s.minX + along : centreX(s);
    const z = alongX ? centreZ(s) : s.minZ + along;
    const y = s.maxY + 0.012;
    fans.quad(
      [[x - radius, y, z + radius], [x + radius, y, z + radius], [x + radius, y, z - radius], [x - radius, y, z - radius]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
    );
  }
  // A unit low enough to vault gets a red rim so it reads as part of the route.
  if (height <= 1.2) {
    const red = at(ctx, 'red', s);
    for (const face of SIDE_FACES) {
      const [a0, a1] = faceSpan(s, face);
      red.box(onFace(s, face, a0 - 0.03, a1 + 0.03, s.maxY - 0.16, s.maxY + 0.03, 0.03));
    }
  }
}

/** Stairwell housing. The red door faces the open side of its roof. */
function hut(ctx: BuildContext, s: Solid): void {
  at(ctx, 'concrete', s).box(s, { faces: SIDE_FACES, tile: TILE.concrete, vOrigin: s.minY });
  at(ctx, 'roof', s).box(s, { faces: ['+y'], tile: TILE.roof });
  coping(ctx, s, 0.22);
  const solid = at(ctx, 'solid', s);
  const red = at(ctx, 'red', s);

  const host = ctx.solids.find(
    (t) => t.style === 'tower' && centreX(s) >= t.minX && centreX(s) <= t.maxX && centreZ(s) >= t.minZ && centreZ(s) <= t.maxZ,
  );
  const dx = host ? centreX(host) - centreX(s) : 1;
  const dz = host ? centreZ(host) - centreZ(s) : 0;
  const face: Face = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? '+x' : '-x') : dz > 0 ? '+z' : '-z';
  const [a0, a1] = faceSpan(s, face);
  const mid = (a0 + a1) / 2;
  const y = s.minY;
  solid.box(onFace(s, face, mid - 0.72, mid + 0.72, y, y + 2.42, 0.012), { color: DARK });
  red.box(onFace(s, face, mid - 0.62, mid + 0.62, y + 0.04, y + 2.32, 0.025));
  solid.box(onFace(s, face, mid + 0.34, mid + 0.46, y + 1.05, y + 1.12, 0.06), { color: TRIM });
  solid.box(onFace(s, face, mid - 0.9, mid + 0.9, y + 2.55, y + 2.68, 0.04), { color: STEEL });

  const louvre = at(ctx, 'louvre', s);
  for (const other of SIDE_FACES) {
    const [b0, b1] = faceSpan(s, other);
    solid.box(onFace(s, other, b0, b1, y, y + 0.16, 0.014), { color: SHADOW_LINE });
    if (other === face || b1 - b0 < 3) continue;
    louvre.box(onFace(s, other, b0 + 0.5, b0 + 2.1, s.maxY - 1.4, s.maxY - 0.55, 0.012), { color: STEEL, tile: [1, 0.85] });
  }

  // Roof-top aerials, far out of reach.
  const top = s.maxY;
  const x = s.minX + 0.6;
  const z = s.minZ + 0.6;
  solid.tube({ x, y: top, z }, { x, y: top + 2.6, z }, 0.04, STEEL, 6);
  for (const h of [1.6, 2.0, 2.4]) solid.beam({ x: x - 0.35, y: top + h, z }, { x: x + 0.35, y: top + h, z }, 0.04, STEEL);
  solid.tube({ x: s.maxX - 0.8, y: top, z: s.maxZ - 0.8 }, { x: s.maxX - 0.8, y: top + 0.7, z: s.maxZ - 0.8 }, 0.28, PANEL, 12);
}

/** Water tank in a steel cage that reaches the corners of its box. */
function tank(ctx: BuildContext, s: Solid): void {
  const solid = at(ctx, 'solid', s);
  const concrete = at(ctx, 'concrete', s);
  const x = centreX(s);
  const z = centreZ(s);
  const radius = Math.min(s.maxX - s.minX, s.maxZ - s.minZ) / 2 - 0.06;
  const bottom = s.minY + 0.75;
  const shoulder = s.maxY - 0.55;
  concrete.tube({ x, y: bottom, z }, { x, y: shoulder, z }, radius, WHITE, 24);
  solid.tube({ x, y: shoulder, z }, { x, y: shoulder + 0.22, z }, radius * 0.86, TRIM, 24);
  solid.tube({ x, y: shoulder + 0.22, z }, { x, y: s.maxY - 0.1, z }, radius * 0.5, PANEL, 20);
  solid.tube({ x, y: s.maxY - 0.1, z }, { x, y: s.maxY, z }, 0.14, DARK, 10);
  for (let y = bottom + 0.35; y < shoulder; y += 0.85) {
    solid.tube({ x, y, z }, { x, y: y + 0.07, z }, radius + 0.03, STEEL, 24);
  }
  solid.tube({ x, y: s.minY, z }, { x, y: bottom, z }, radius * 0.42, DARK, 12);

  const t = 0.14;
  const xs = [s.minX + t / 2, s.maxX - t / 2];
  const zs = [s.minZ + t / 2, s.maxZ - t / 2];
  for (const px of xs) {
    for (const pz of zs) solid.beam({ x: px, y: s.minY, z: pz }, { x: px, y: shoulder, z: pz }, t, STEEL);
  }
  const ring = [
    { x: xs[0], z: zs[0] },
    { x: xs[1], z: zs[0] },
    { x: xs[1], z: zs[1] },
    { x: xs[0], z: zs[1] },
  ];
  for (let i = 0; i < 4; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % 4];
    for (const y of [bottom, s.minY + 2.2, shoulder]) solid.beam({ ...a, y }, { ...b, y }, 0.09, STEEL);
    solid.beam({ ...a, y: s.minY + 0.1 }, { ...b, y: bottom }, 0.06, STEEL);
    solid.beam({ ...b, y: s.minY + 0.1 }, { ...a, y: bottom }, 0.06, STEEL);
  }
}

/** Steel post with red and white bands; the zipline hangs from it. */
function mast(ctx: BuildContext, s: Solid): void {
  const solid = at(ctx, 'solid', s);
  const red = at(ctx, 'red', s);
  const x = centreX(s);
  const z = centreZ(s);
  const radius = (s.maxX - s.minX) / 2;
  solid.box({ ...s, maxY: s.minY + 0.08 }, { color: DARK });
  solid.tube({ x, y: s.minY, z }, { x, y: s.maxY, z }, radius * 0.82, PANEL, 12);
  for (let y = s.minY + 0.9; y < s.maxY - 0.4; y += 1.2) {
    red.tube({ x, y, z }, { x, y: y + 0.55, z }, radius * 0.9, WHITE, 12);
  }
  red.box({ ...s, minY: s.maxY - 0.35 });
}

function rail(ctx: BuildContext, s: Solid): void {
  const alongX = s.maxX - s.minX > s.maxZ - s.minZ;
  const [a0, a1] = alongX ? [s.minX, s.maxX] : [s.minZ, s.maxZ];
  const solid = at(ctx, 'solid', s);
  const bar = (from: number, to: number, minY: number, maxY: number, color: number) => {
    const box: Box = alongX ? { ...s, minX: from, maxX: to, minY, maxY } : { ...s, minZ: from, maxZ: to, minY, maxY };
    solid.box(box, { color, faces: ['+x', '-x', '+y', '-y', '+z', '-z'] });
  };
  const posts = Math.max(1, Math.round((a1 - a0) / 1.4));
  const step = (a1 - a0 - 0.08) / posts;
  for (let i = 0; i <= posts; i++) bar(a0 + i * step, a0 + i * step + 0.08, s.minY, s.maxY - 0.08, STEEL);
  bar(a0, a1, s.maxY - 0.09, s.maxY, TRIM);
  bar(a0, a1, s.minY + 0.5, s.minY + 0.55, STEEL);
  bar(a0, a1, s.minY + 0.16, s.minY + 0.2, STEEL);
}

/**
 * Red springboard. The walking surface sits within a few centimetres of the collision top;
 * the ramp is read from the run-up sheet in front of it, the dark wedge sides and chevrons
 * that climb toward `facing`.
 */
function pad(ctx: BuildContext, s: Solid): void {
  const red = at(ctx, 'red', s);
  const paint = at(ctx, 'paint', s);
  const solid = at(ctx, 'solid', s);
  const facing = s.facing ?? '-z';
  const alongZ = facing.endsWith('z');
  const sign = facing.startsWith('+') ? 1 : -1;
  const length = alongZ ? s.maxZ - s.minZ : s.maxX - s.minX;
  const half = (alongZ ? s.maxX - s.minX : s.maxZ - s.minZ) / 2;
  const cx = centreX(s);
  const cz = centreZ(s);
  /** d is metres from the foot of the collision box toward `facing`; v runs across (-1..1). */
  const point = (d: number, v: number, y: number): [number, number, number] => {
    const along = (d - length / 2) * sign;
    return alongZ ? [cx - sign * v * half, y, cz + along] : [cx + along, y, cz + sign * v * half];
  };
  // Short run-up sheet: longer would let the player's feet, already up on the box, hang over
  // or sink into it.
  const lead = -0.6;
  const ground = s.minY + 0.012;
  const knee = s.maxY - 0.08;
  const height = (d: number) =>
    d < 0 ? knee + ((knee - ground) * d) / -lead : knee + ((s.maxY + 0.004 - knee) * d) / length;
  const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  red.quad([point(lead, -1, ground), point(lead, 1, ground), point(0, 1, knee), point(0, -1, knee)], uv);
  red.quad([point(0, -1, knee), point(0, 1, knee), point(length, 1, height(length)), point(length, -1, height(length))], uv);
  // Wedge sides, darker than the top so the slope shows in profile.
  for (const v of [-1, 1]) {
    for (const [from, to] of [
      [lead, 0],
      [0, length],
    ]) {
      const corners = [point(from, v, s.minY), point(to, v, s.minY), point(to, v, height(to)), point(from, v, height(from))];
      if (v < 0) corners.reverse();
      solid.quad(corners, uv, 0x9d1a0c);
    }
  }
  red.quad([point(length, -1, s.minY), point(length, -1, height(length)), point(length, 1, height(length)), point(length, 1, s.minY)].reverse(), uv);
  // White nosing along the sides and the lip you leave from.
  const line = (d0: number, d1: number, v0: number, v1: number) =>
    paint.quad(
      [point(d0, v0, height(d0) + 0.006), point(d0, v1, height(d0) + 0.006), point(d1, v1, height(d1) + 0.006), point(d1, v0, height(d1) + 0.006)],
      uv,
      WHITE,
    );
  for (const [v0, v1] of [
    [-0.97, -0.91],
    [0.91, 0.97],
  ]) {
    line(lead, 0, v0, v1);
    line(0, length, v0, v1);
  }
  line(length - 0.16, length - 0.02, -0.91, 0.91);
  // All on the main slope: a chevron laid across the knee would be bent out of shape.
  for (const d of [0.12, 0.98, 1.84]) {
    for (const side of [-1, 1]) {
      const tip = d + 0.55;
      const corners = [
        point(tip, 0, height(tip) + 0.008),
        point(d, side * 0.55, height(d) + 0.008),
        point(d + 0.2, side * 0.55, height(d + 0.2) + 0.008),
        point(tip + 0.2, 0, height(tip + 0.2) + 0.008),
      ];
      if (side < 0) corners.reverse();
      paint.quad(corners, uv, WHITE);
    }
  }
}

/** Service walkway: plated deck, edge beams, and a truss slung underneath. */
function bridge(ctx: BuildContext, s: Solid): void {
  const alongX = s.maxX - s.minX > s.maxZ - s.minZ;
  const solid = at(ctx, 'solid', s);
  const grate = at(ctx, 'grate', s);
  const [a0, a1] = alongX ? [s.minX, s.maxX] : [s.minZ, s.maxZ];
  const mid = alongX ? centreZ(s) : centreX(s);
  const half = (alongX ? s.maxZ - s.minZ : s.maxX - s.minX) / 2;
  const span = (from: number, to: number, c0: number, c1: number, minY: number, maxY: number): Box =>
    alongX
      ? { minX: from, maxX: to, minZ: mid + c0, maxZ: mid + c1, minY, maxY }
      : { minZ: from, maxZ: to, minX: mid + c0, maxX: mid + c1, minY, maxY };

  const faces: Face[] = ['+x', '-x', '+y', '-y', '+z', '-z'];
  solid.box(span(a0, a1, -half, half, s.maxY - 0.16, s.maxY - 0.015), { color: PANEL, faces });
  grate.box(span(a0, a1, -half * 0.45, half * 0.45, s.maxY - 0.1, s.maxY - 0.004), { faces: ['+y'], tile: TILE.grate });
  for (const side of [-1, 1]) {
    const outer = side * half;
    const inner = side * (half - 0.16);
    solid.box(span(a0, a1, Math.min(outer, inner), Math.max(outer, inner), s.minY, s.maxY + 0.02), { color: TRIM, faces });
    solid.box(span(a0, a1, Math.min(inner, side * (half - 0.26)), Math.max(inner, side * (half - 0.26)), s.maxY - 0.1, s.maxY - 0.008), {
      color: DARK,
    });
  }
  for (let a = a0 + 2; a < a1; a += 2) {
    solid.box(span(a - 0.03, a + 0.03, -half + 0.16, half - 0.16, s.maxY - 0.05, s.maxY - 0.006), { color: SHADOW_LINE });
  }
  // Truss and two slender piers, all below the walking surface.
  const point = (a: number, c: number, y: number) =>
    alongX ? { x: a, y, z: mid + c } : { x: mid + c, y, z: a };
  const keel = s.minY - 1.1;
  for (const c of [-half + 0.12, half - 0.12]) {
    solid.beam(point(a0, c, keel), point(a1, c, keel), 0.14, STEEL);
    for (let a = a0; a < a1 - 0.1; a += 3.2) {
      solid.beam(point(a, c, keel), point(a + 1.6, c, s.minY), 0.08, STEEL);
      solid.beam(point(a + 1.6, c, s.minY), point(Math.min(a1, a + 3.2), c, keel), 0.08, STEEL);
    }
  }
  for (const a of [a0 + (a1 - a0) / 3, a0 + ((a1 - a0) * 2) / 3]) {
    solid.box(span(a - 0.45, a + 0.45, -0.45, 0.45, 0, keel), { color: PANEL });
    solid.box(span(a - 0.6, a + 0.6, -half, half, keel - 0.4, keel), { color: TRIM, faces });
  }
}

/** Red lattice mast on a plinth, with the electrical cabinet filling its foot. */
function pylon(ctx: BuildContext, s: Solid): void {
  const red = at(ctx, 'red', s);
  const panels = at(ctx, 'redPanel', s);
  const louvre = at(ctx, 'redLouvre', s);
  const solid = at(ctx, 'solid', s);
  red.box({ ...s, maxY: s.minY + 0.1 });
  red.box(inset(s, 0.16, s.minY + 0.1, s.minY + 0.24));

  const cabinet = inset(s, 0.2, s.minY + 0.55, s.minY + 2.65);
  solid.box(inset(s, 0.42, s.minY + 0.24, cabinet.minY), { color: DARK });
  panels.box(cabinet, { tile: TILE.redPanel, faces: ['+x', '-x', '+y', '-y', '+z', '-z'] });
  red.box(inset(s, 0.14, cabinet.maxY, cabinet.maxY + 0.08), { faces: ['+x', '-x', '+y', '-y', '+z', '-z'] });
  for (const face of SIDE_FACES) {
    const [a0, a1] = faceSpan(cabinet, face);
    const mid = (a0 + a1) / 2;
    red.box(onFace(cabinet, face, mid - 0.62, mid + 0.62, cabinet.minY + 0.12, cabinet.maxY - 0.14, 0.02));
    louvre.box(onFace(cabinet, face, mid - 0.45, mid + 0.45, cabinet.minY + 0.42, cabinet.maxY - 0.42, 0.028), { tile: [0.9, 0.62] });
    solid.box(onFace(cabinet, face, mid + 0.49, mid + 0.55, cabinet.minY + 0.9, cabinet.minY + 1.15, 0.05), { color: DARK });
  }

  const t = 0.17;
  const corners = [
    { x: s.minX + t / 2, z: s.minZ + t / 2 },
    { x: s.maxX - t / 2, z: s.minZ + t / 2 },
    { x: s.maxX - t / 2, z: s.maxZ - t / 2 },
    { x: s.minX + t / 2, z: s.maxZ - t / 2 },
  ];
  for (const c of corners) red.beam({ ...c, y: s.minY }, { ...c, y: s.maxY }, t);
  const levels: number[] = [s.minY + 2.9];
  while (levels[levels.length - 1] + 1.9 < s.maxY - 0.5) levels.push(levels[levels.length - 1] + 1.9);
  levels.push(s.maxY - 0.08);
  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    for (let j = 0; j < levels.length; j++) {
      red.beam({ ...a, y: levels[j] }, { ...b, y: levels[j] }, 0.11);
      if (j + 1 < levels.length) {
        const [from, to] = (i + j) % 2 ? [a, b] : [b, a];
        red.beam({ ...from, y: levels[j] }, { ...to, y: levels[j + 1] }, 0.06);
      }
    }
  }
  // Aerial drums on the head of the mast.
  const x = centreX(s);
  const z = centreZ(s);
  red.tube({ x, y: s.maxY - 0.4, z }, { x, y: s.maxY + 2.4, z }, 0.09, WHITE, 8);
  for (const [dx, dz] of [
    [0.55, 0],
    [-0.55, 0],
    [0, 0.55],
    [0, -0.55],
  ]) {
    red.tube({ x: x + dx, y: s.maxY, z: z + dz }, { x: x + dx, y: s.maxY + 0.9, z: z + dz }, 0.17, WHITE, 8);
  }
  // Black feed cable down one leg.
  const leg = corners[3];
  solid.tube({ x: leg.x - 0.06, y: cabinet.maxY, z: leg.z + 0.06 }, { x: leg.x - 0.06, y: s.maxY - 1, z: leg.z + 0.06 }, 0.04, DARK, 6);
}

export function buildSolids(ctx: BuildContext): void {
  let towers = 0;
  let gates = 0;
  for (const s of ctx.solids) {
    if (s.hidden) continue;
    switch (s.style) {
      case 'tower':
        tower(ctx, s, towers++);
        break;
      case 'deck':
        deck(ctx, s);
        break;
      case 'redDuct':
        if (s.maxY - s.minY > 1.5) slideGate(ctx, s, gates++);
        else barrierPipe(ctx, s);
        break;
      case 'redBlock':
        redBlock(ctx, s);
        break;
      case 'redLedge':
        redLedge(ctx, s);
        break;
      case 'wallTower':
        wallTower(ctx, s);
        break;
      case 'ac':
        airUnit(ctx, s);
        break;
      case 'hut':
        hut(ctx, s);
        break;
      case 'tank':
        tank(ctx, s);
        break;
      case 'mast':
        mast(ctx, s);
        break;
      case 'rail':
        rail(ctx, s);
        break;
      case 'pad':
        pad(ctx, s);
        break;
      case 'bridge':
        bridge(ctx, s);
        break;
      case 'pylon':
        pylon(ctx, s);
        break;
    }
  }
}
