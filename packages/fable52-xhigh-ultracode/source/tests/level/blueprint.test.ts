/**
 * Invariants of the level blueprint as plain data: validity of the geometry, budgets,
 * spawn / checkpoint / finish placement, the kill height, hints and camera shots.
 */
import { Euler, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { KILL_Y, LINES, ROOFS, TOWERS, TUTORIAL_SLIDE, TUTORIAL_VAULT, WALL_RUN_1, buildLevel } from '../../src/world/Level';
import { LevelKit, directionSign } from '../../src/world/LevelKit';
import type { AABB, CameraShot, Part } from '../../src/world/types';
import { ROUTE_LEGS } from '../support/RouteGuide';
import type { RouteLeg, RoutePoint } from '../support/RouteGuide';
import {
  BODY_RADIUS,
  STAND_HEIGHT,
  STEP_HEIGHT,
  bodyBox,
  canStandAt,
  collectSolids,
  containsPoint,
  firstOverlap,
  floorAtPoint,
  floorUnder,
  legDirection,
  overlaps,
  partBox,
  rotatedPartBox,
  sampleLeg,
} from './levelGeometry';
import type { Solid } from './levelGeometry';

const level = buildLevel();
const solids = collectSolids(level);
const routePoints: RoutePoint[] = [ROUTE_LEGS[0].from, ...ROUTE_LEGS.map((leg) => leg.to)];
const routeSamples: RoutePoint[] = ROUTE_LEGS.flatMap((leg) => sampleLeg(leg, 0.5));
const lowestRouteY = Math.min(...routePoints.map((point) => point[1]));
const highestRouteY = Math.max(...routePoints.map((point) => point[1]));

/** Distance travelled along the route at the sample nearest to (x, z). */
function routeProgress(x: number, z: number): number {
  let best = Infinity;
  let bestProgress = 0;
  let travelled = 0;
  for (const leg of ROUTE_LEGS) {
    const samples = sampleLeg(leg, 0.25);
    for (let i = 0; i < samples.length; i++) {
      if (i > 0) travelled += Math.hypot(samples[i][0] - samples[i - 1][0], samples[i][2] - samples[i - 1][2]);
      const distance = Math.hypot(samples[i][0] - x, samples[i][2] - z);
      if (distance < best) {
        best = distance;
        bestProgress = travelled;
      }
    }
  }
  return bestProgress;
}

/** Unit forward vector of a yaw (three.js convention: yaw 0 looks toward -Z). */
function forwardOf(yaw: number): { x: number; z: number } {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

/**
 * The first place beside either end of a trigger slab where a body can stand with its middle
 * outside the box, or '' when there is none: on the floor, or on anything a jump from the floor
 * gets onto. The middle is what the triggers test, and on a parapet it can be 0.3 m out over
 * the roof edge. (The boxes used to end at the inner faces of the parapets, then at the roof
 * edge: a walk along a parapet top went past every one of them.)
 *
 * @param alongX true when the slab is crossed travelling along X (its ends are then on Z)
 */
function standingRoomBeside(trigger: AABB, alongX: boolean, floorY: number): string {
  const lateralMin = alongX ? trigger.minZ : trigger.minX;
  const lateralMax = alongX ? trigger.maxZ : trigger.maxX;
  const from = alongX ? trigger.minX : trigger.minZ;
  const to = alongX ? trigger.maxX : trigger.maxZ;
  const jumpAndStep = PLAYER.jumpSpeed ** 2 / (2 * PLAYER.gravity) + PLAYER.stepHeight;
  for (let along = from; along <= to + 1e-6; along += 0.25) {
    for (let beyond = 0.01; beyond <= 1.5; beyond += 0.05) {
      for (const lateral of [lateralMin - beyond, lateralMax + beyond]) {
        const x = alongX ? along : lateral;
        const z = alongX ? lateral : along;
        for (const highest of [floorY + PLAYER.stepHeight, floorY + jumpAndStep]) {
          const floor = floorUnder(solids, x, z, highest);
          if (floor !== null && floor > floorY - 1 && firstOverlap(solids, bodyBox(x, floor, z)) === null) {
            return `at (${x.toFixed(2)}, ${z.toFixed(2)}), feet at ${floor.toFixed(2)}`;
          }
        }
      }
    }
  }
  return '';
}

describe('level blueprint: geometry', () => {
  it('is deterministic', () => {
    expect(JSON.stringify(buildLevel())).toBe(JSON.stringify(level));
  });

  it('contains only finite numbers', () => {
    const walk = (value: unknown, path: string): void => {
      if (typeof value === 'number') {
        expect(Number.isFinite(value), path).toBe(true);
      } else if (Array.isArray(value)) {
        value.forEach((entry, index) => walk(entry, `${path}[${index}]`));
      } else if (value && typeof value === 'object') {
        for (const [key, entry] of Object.entries(value)) walk(entry, `${path}.${key}`);
      }
    };
    walk(level, 'level');
  });

  it('gives every part a positive size', () => {
    for (const part of level.parts) {
      expect(part.sx > 0 && part.sy > 0 && part.sz > 0, JSON.stringify(part)).toBe(true);
    }
  });

  it('collides only with unrotated boxes of positive size', () => {
    for (const part of level.parts) {
      if (!part.collide) continue;
      expect(part.shape, JSON.stringify(part)).toBe('box');
      expect(part.rotX ?? 0, JSON.stringify(part)).toBe(0);
      expect(part.rotY ?? 0, JSON.stringify(part)).toBe(0);
      expect(part.rotZ ?? 0, JSON.stringify(part)).toBe(0);
    }
    for (const spec of level.colliders) {
      expect(spec.maxX - spec.minX, JSON.stringify(spec)).toBeGreaterThan(0.01);
      expect(spec.maxY - spec.minY, JSON.stringify(spec)).toBeGreaterThan(0.01);
      expect(spec.maxZ - spec.minZ, JSON.stringify(spec)).toBeGreaterThan(0.01);
    }
  });

  it('stays inside the part and collider budgets', () => {
    expect(level.parts.length).toBeLessThanOrEqual(2600);
    expect(solids.length).toBeLessThanOrEqual(900);
  });

  it('reports bounds that contain every part and collider', () => {
    const { bounds } = level;
    for (const part of level.parts) {
      const box = rotatedPartBox(part);
      const inside =
        box.minX >= bounds.minX - 1e-6 &&
        box.maxX <= bounds.maxX + 1e-6 &&
        box.minY >= bounds.minY - 1e-6 &&
        box.maxY <= bounds.maxY + 1e-6 &&
        box.minZ >= bounds.minZ - 1e-6 &&
        box.maxZ <= bounds.maxZ + 1e-6;
      expect(inside, JSON.stringify(part)).toBe(true);
    }
    for (const solid of solids) {
      expect(solid.minX >= bounds.minX && solid.maxX <= bounds.maxX && solid.minZ >= bounds.minZ && solid.maxZ <= bounds.maxZ).toBe(true);
      expect(solid.minY >= bounds.minY && solid.maxY <= bounds.maxY).toBe(true);
    }
  });

  it('has no fake geometry: whatever looks solid within reach collides', () => {
    // A visual-only part is fine when it is paint or slim trim, belongs to a prop that has its
    // own collision box, or sits far above anything the player can reach.
    const thin = 0.16;
    const reachY = highestRouteY + 6;
    for (const part of level.parts) {
      if (part.collide) continue;
      if (Math.min(part.sx, part.sy, part.sz) <= thin) continue;
      const box = rotatedPartBox(part);
      if (box.minY > reachY) continue;
      const covered = solids.some((solid) => containsPoint(solid, part.x, part.y, part.z, 0.2));
      expect(covered, `visual-only part without collision: ${JSON.stringify(part)}`).toBe(true);
    }
  });

  it('lets nothing thicker than a cable be walked through: poles, pipes and lids are solid too', () => {
    // The test above goes by a part's centre and lets everything slim pass, which is how a mast
    // pole 8 m tall and a shin-high pipe came to be holograms. This one goes by how far any point
    // of a part stands out of the nearest collision box: paint, copings and trim stay within a
    // hand's width of the solid they belong to; anything further out has to be solid itself.
    const cable = 0.04;
    const proudLimit = 0.17;
    const reachY = highestRouteY + 6;
    const shares = [0, 0.25, 0.5, 0.75, 1];
    const distanceToSolids = (x: number, y: number, z: number): number => {
      let nearest = Infinity;
      for (const solid of solids) {
        const distance = Math.max(solid.minX - x, x - solid.maxX, solid.minY - y, y - solid.maxY, solid.minZ - z, z - solid.maxZ, 0);
        if (distance < nearest) nearest = distance;
        if (nearest === 0) break;
      }
      return nearest;
    };
    let checked = 0;
    for (const part of level.parts) {
      if (part.collide || Math.min(part.sx, part.sy, part.sz) <= cable) continue;
      const box = rotatedPartBox(part);
      if (box.minY > reachY) continue;
      checked++;
      let proud = 0;
      for (const sx of shares) {
        for (const sy of shares) {
          for (const sz of shares) {
            const x = box.minX + (box.maxX - box.minX) * sx;
            const y = Math.min(box.minY + (box.maxY - box.minY) * sy, reachY);
            const z = box.minZ + (box.maxZ - box.minZ) * sz;
            proud = Math.max(proud, distanceToSolids(x, y, z));
          }
        }
      }
      expect(proud, `stands ${proud.toFixed(2)} m out of every collider: ${JSON.stringify(part)}`).toBeLessThanOrEqual(proudLimit);
    }
    expect(checked).toBeGreaterThan(300);
  });

  it('has no invisible walls: every collision box is filled by visible parts', () => {
    // Collision-only boxes simplify a prop; the prop must actually be there. Sample the box
    // and require visible geometry near the centre of each third of its longest axis.
    const visible = level.parts.map((part) => rotatedPartBox(part));
    for (const spec of level.colliders) {
      const sizeX = spec.maxX - spec.minX;
      const sizeZ = spec.maxZ - spec.minZ;
      for (const t of [1 / 6, 1 / 2, 5 / 6]) {
        const x = sizeX >= sizeZ ? spec.minX + sizeX * t : (spec.minX + spec.maxX) / 2;
        const z = sizeX >= sizeZ ? (spec.minZ + spec.maxZ) / 2 : spec.minZ + sizeZ * t;
        const probe: AABB = { minX: x - 0.5, maxX: x + 0.5, minY: spec.minY, maxY: spec.maxY, minZ: z - 0.5, maxZ: z + 0.5 };
        const seen = visible.some(
          (box) =>
            box.minX < probe.maxX && box.maxX > probe.minX && box.minY < probe.maxY && box.maxY > probe.minY && box.minZ < probe.maxZ && box.maxZ > probe.minZ,
        );
        expect(seen, `collision box without visible geometry: ${JSON.stringify(spec)}`).toBe(true);
      }
    }
  });

  it('keeps Wayline teal sparing', () => {
    // Compare the painted area (largest face of each teal part) with the walkable roof area.
    const tealArea = level.parts
      .filter((part) => part.mat === 'accent' || part.mat === 'accentGlow')
      .reduce((sum, part) => sum + Math.max(part.sx * part.sy, part.sx * part.sz, part.sy * part.sz), 0);
    const roofArea = Object.values(ROOFS).reduce((sum, roof) => sum + (roof.maxX - roof.minX) * (roof.maxZ - roof.minZ), 0);
    expect(tealArea / roofArea).toBeLessThan(0.06);
    expect(tealArea / roofArea).toBeGreaterThan(0.01);
  });

  it('lists a footprint for every playable roof and tower', () => {
    const covers = (rect: { minX: number; maxX: number; minZ: number; maxZ: number }): boolean =>
      level.buildings.some(
        (footprint) => footprint.minX <= rect.minX + 1e-6 && footprint.maxX >= rect.maxX - 1e-6 && footprint.minZ <= rect.minZ + 1e-6 && footprint.maxZ >= rect.maxZ - 1e-6,
      );
    for (const [name, roof] of Object.entries(ROOFS)) expect(covers(roof), name).toBe(true);
    for (const [name, tower] of Object.entries(TOWERS)) expect(covers(tower), name).toBe(true);
    for (const footprint of level.buildings) {
      expect(footprint.maxX - footprint.minX).toBeGreaterThan(1);
      expect(footprint.maxZ - footprint.minZ).toBeGreaterThan(1);
      expect(footprint.topY).toBeGreaterThan(level.streetY);
    }
  });
});

/** Unit vector along the longest side of a box part, in world space. */
function longAxis(part: Part): Vector3 {
  const axis = part.sx >= part.sy && part.sx >= part.sz ? new Vector3(1, 0, 0) : part.sz >= part.sy ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0);
  return axis.applyEuler(new Euler(part.rotX ?? 0, part.rotY ?? 0, part.rotZ ?? 0, 'YXZ'));
}

interface Chevron {
  tip: Vector3;
  /** From the open side to the tip: the way a chevron sends the eye. */
  direction: Vector3;
}

/** The chevrons among `parts`: pairs of arms tilted in the plane of a wall that meet at a point. */
function chevronsOf(parts: readonly Part[]): Chevron[] {
  const arms = parts.filter((part) => part.shape === 'box' && !part.rotY && Boolean(part.rotX || part.rotZ));
  const ends = (arm: Part): Vector3[] => {
    const [, width, length] = [arm.sx, arm.sy, arm.sz].sort((a, b) => a - b);
    const axis = longAxis(arm);
    // Either arm runs half its own width past the point where the two centre lines cross.
    return [1, -1].map((side) => new Vector3(arm.x, arm.y, arm.z).addScaledVector(axis, (side * (length - width)) / 2));
  };
  const found: Chevron[] = [];
  for (let a = 0; a < arms.length; a++) {
    for (let b = a + 1; b < arms.length; b++) {
      for (const endA of ends(arms[a])) {
        for (const endB of ends(arms[b])) {
          if (endA.distanceTo(endB) > 0.02) continue;
          const tip = endA.clone().add(endB).multiplyScalar(0.5);
          const middle = new Vector3(arms[a].x + arms[b].x, arms[a].y + arms[b].y, arms[a].z + arms[b].z).multiplyScalar(0.5);
          found.push({ tip, direction: tip.clone().sub(middle).normalize() });
        }
      }
    }
  }
  return found;
}

function legNamed(name: string): RouteLeg {
  const leg = ROUTE_LEGS.find((candidate) => candidate.name === name);
  if (!leg) throw new Error(`no route leg called ${name}`);
  return leg;
}

describe('level blueprint: doors, turn guidance and the Wayline pipe', () => {
  const teal = level.parts.filter((part) => part.mat === 'accent');
  /** The two right-angled turns of the route: the leg that runs in at the stair head, and the leg that leaves the roof. */
  const TURNS = [
    { entry: legNamed('corner-entry'), exit: legNamed('corner-exit') },
    { entry: legNamed('turn-entry'), exit: legNamed('turn-exit') },
  ];

  it('paints no door teal: teal is for what can be used', () => {
    // This test used to pin the opposite ("stands a teal door at the end of a line the route runs
    // straight down"): the stair doors behind the spawn and on the corner roof were Wayline teal, as
    // landmarks. People walked into both. Teal promises a way on, and these doors never open, so the
    // doors are steel now and nothing teal has the shape of a door leaf: upright, about a metre wide,
    // a few centimetres thick. The landmark at the turn is a sign instead (see below).
    const leaves = level.parts.filter(
      (part) =>
        (part.mat === 'accent' || part.mat === 'accentGlow') &&
        part.shape === 'box' &&
        part.sy > 1.5 &&
        Math.max(part.sx, part.sz) > 0.6 &&
        Math.max(part.sx, part.sz) < 1.6 &&
        Math.min(part.sx, part.sz) < 0.2,
    );
    expect(leaves).toEqual([]);
  });

  /** A flat piece on a wall, in the wall's own frame: across it, up it, and how far its back and its face stand from it. */
  interface WallPiece {
    part: Part;
    from: number;
    to: number;
    bottom: number;
    top: number;
    back: number;
    proud: number;
  }

  /** The leaves of the stair doors, each with the stair head it hangs on: `out` is +1 when the door looks toward +X / +Z. */
  function stairDoors(): Array<{ leaf: Part; alongX: boolean; out: number; body: Solid; onWall: (part: Part, plane: number, facing: number) => WallPiece }> {
    const leaves = level.parts.filter(
      (part) =>
        part.shape === 'box' &&
        part.mat === 'metalDark' &&
        part.tint !== undefined &&
        part.sy > 1.9 &&
        part.sy < 2.2 &&
        Math.abs(Math.max(part.sx, part.sz) - 1) < 0.05 &&
        Math.min(part.sx, part.sz) < 0.05,
    );
    return leaves.map((leaf) => {
      const alongX = leaf.sx > leaf.sz;
      const box = partBox(leaf);
      const behind = (side: number): Solid | undefined =>
        solids.find((solid) =>
          containsPoint(solid, alongX ? leaf.x : (side > 0 ? box.minX : box.maxX) - side * 0.05, leaf.y, alongX ? (side > 0 ? box.minZ : box.maxZ) - side * 0.05 : leaf.z),
        );
      const out = behind(1) ? 1 : -1;
      const body = behind(out);
      if (!body) throw new Error(`door leaf at ${leaf.x}, ${leaf.z} hangs on nothing`);
      const onWall = (part: Part, plane: number, facing: number): WallPiece => {
        const b = partBox(part);
        const near = alongX ? (facing > 0 ? b.minZ : b.maxZ) : facing > 0 ? b.minX : b.maxX;
        const far = alongX ? (facing > 0 ? b.maxZ : b.minZ) : facing > 0 ? b.maxX : b.minX;
        return { part, from: alongX ? b.minX : b.minZ, to: alongX ? b.maxX : b.maxZ, bottom: b.minY, top: b.maxY, back: (near - plane) * facing, proud: (far - plane) * facing };
      };
      return { leaf, alongX, out, body, onWall };
    });
  }

  /** Flat, upright, non-colliding boxes that lie on the wall plane `plane` of `body` (the face that looks along `facing`). */
  function piecesOn(door: ReturnType<typeof stairDoors>[number], plane: number, facing: number): WallPiece[] {
    const { body, alongX } = door;
    return level.parts
      .filter((part) => part.shape === 'box' && !part.collide && !part.rotX && !part.rotY && !part.rotZ)
      .map((part) => door.onWall(part, plane, facing))
      .filter(
        (piece) =>
          Math.abs(piece.back) < 1e-6 &&
          piece.proud > 0 &&
          piece.proud < 0.2 &&
          piece.from > (alongX ? body.minX : body.minZ) &&
          piece.to < (alongX ? body.maxX : body.maxZ) &&
          piece.bottom > body.minY - 1e-6 &&
          piece.top < body.maxY,
      );
  }

  it('builds every stair door as a door: a bronze leaf set back in a steel frame, with a handle and a kick plate', () => {
    // A door used to be two panels in the plain dark paint, the leaf standing proud of its frame.
    // That paint gives back a fiftieth of the light, so a door in shade was one flat black rectangle
    // that people took for a hole in the wall. A tint of 1 is that paint: the leaf is several times lighter.
    const doors = stairDoors();
    expect(doors).toHaveLength(8);
    for (const door of doors) {
      const { leaf, alongX, out, body } = door;
      for (const channel of leaf.tint ?? []) expect(channel).toBeGreaterThanOrEqual(2);
      const plane = alongX ? (out > 0 ? body.maxZ : body.minZ) : out > 0 ? body.maxX : body.minX;
      const own = door.onWall(leaf, plane, out);
      expect(own.back).toBeCloseTo(0, 6);
      const steel = piecesOn(door, plane, out).filter((piece) => piece.part.mat === 'metal' && piece.from > own.from - 0.3 && piece.to < own.to + 0.3);

      // The frame: a jamb either side and a head across, all at least 3 cm prouder than the leaf.
      const jambs = steel.filter((piece) => piece.top - piece.bottom > 1.9 && (piece.to <= own.from + 1e-6 || piece.from >= own.to - 1e-6));
      const heads = steel.filter((piece) => piece.bottom >= own.top - 1e-6 && piece.from <= own.from + 1e-6 && piece.to >= own.to - 1e-6);
      expect(jambs).toHaveLength(2);
      expect(heads).toHaveLength(1);
      for (const piece of [...jambs, ...heads]) expect(piece.proud - own.proud).toBeGreaterThanOrEqual(0.03);

      // On the leaf: a kick plate along its foot and a pull bar at the height of a hand.
      const onLeaf = steel.filter((piece) => piece.from > own.from && piece.to < own.to && piece.bottom > own.bottom && piece.top < own.top && piece.proud > own.proud);
      const kickPlates = onLeaf.filter((piece) => piece.top < own.bottom + 0.4 && piece.to - piece.from > 0.7 * (own.to - own.from));
      const handles = onLeaf.filter((piece) => {
        const height = (piece.bottom + piece.top) / 2 - own.bottom;
        return piece.to - piece.from < 0.06 && piece.top - piece.bottom > 0.2 && piece.top - piece.bottom < 0.5 && height > 0.9 && height < 1.3 && piece.proud - own.proud >= 0.03;
      });
      expect(kickPlates).toHaveLength(1);
      expect(handles).toHaveLength(1);

      // Nothing reaches further from the wall than a hand's breadth (no foothold, nothing to snag
      // on), and where two pieces overlap their faces lie in different planes (no flicker).
      const all = [own, ...steel];
      for (const piece of all) expect(piece.proud).toBeLessThanOrEqual(0.1);
      for (let a = 0; a < all.length; a++) {
        for (let b = a + 1; b < all.length; b++) {
          const shared = Math.min(all[a].to, all[b].to) - Math.max(all[a].from, all[b].from) > 1e-6 && Math.min(all[a].top, all[b].top) - Math.max(all[a].bottom, all[b].bottom) > 1e-6;
          if (shared) expect(Math.abs(all[a].proud - all[b].proud)).toBeGreaterThanOrEqual(0.004);
        }
      }
    }
  });

  it('sets the louvre of every stair shaft in a steel surround, on the face opposite the door', () => {
    // The louvre was a bare panel of the near-black grate material: in shade, a second black rectangle.
    const doors = stairDoors();
    expect(doors).toHaveLength(8);
    for (const door of doors) {
      const { alongX, out, body } = door;
      const plane = alongX ? (out > 0 ? body.minZ : body.maxZ) : out > 0 ? body.minX : body.maxX;
      const pieces = piecesOn(door, plane, -out);
      const louvres = pieces.filter((piece) => piece.part.mat === 'grate');
      expect(louvres).toHaveLength(1);
      const [louvre] = louvres;
      const surrounds = pieces.filter(
        (piece) =>
          piece.part.mat === 'metal' && piece.from < louvre.from && piece.to > louvre.to && piece.bottom < louvre.bottom && piece.top > louvre.top && louvre.proud - piece.proud >= 0.004,
      );
      expect(surrounds).toHaveLength(1);
    }
  });

  it('bends its painted lines away at least 5 m before anything that closes the way', () => {
    // A stripe on the floor says "run along me". One that runs squarely at a stair head and stops at
    // its foot says "run at that door": on the corner and the turn roof the old lines ended 3.45 m
    // and 3.65 m short of one. What closes the way is anything too tall to vault that the racing
    // line never crosses (a climb wall or a slide trunk is the way on, not the end of it).
    const closesTheWay = (solid: Solid, floorY: number): boolean =>
      solid.maxY > floorY + PLAYER.vaultMaxHeight &&
      !routeSamples.some((point) => point[0] > solid.minX && point[0] < solid.maxX && point[2] > solid.minZ && point[2] < solid.maxZ);
    // The lines to follow: flat teal strips that a leg of the route runs along. (A landing lip is
    // a strip too, but it lies across the way, and nobody runs along it into the wall it ends at.)
    const followed = (line: Part): boolean => {
      const alongX = line.sx > line.sz;
      const box = partBox(line);
      return ROUTE_LEGS.some((leg) => {
        const direction = legDirection(leg);
        if (Math.abs(alongX ? direction.x : direction.z) < 0.99) return false;
        return sampleLeg(leg, 0.5).some((point) =>
          containsPoint({ ...box, minY: box.minY - 0.5, maxY: box.maxY + 0.5 }, point[0], point[1], point[2], 0.5),
        );
      });
    };
    const lines = teal.filter(
      (part) =>
        part.shape === 'box' && !part.rotX && !part.rotY && !part.rotZ && part.sy < 0.08 && Math.min(part.sx, part.sz) < 0.4 && Math.max(part.sx, part.sz) >= 0.5 && followed(part),
    );
    expect(lines.length).toBeGreaterThanOrEqual(6);
    const clearAhead = 5;
    for (const line of lines) {
      const alongX = line.sx > line.sz;
      const box = partBox(line);
      for (const side of [-1, 1]) {
        const end = alongX ? (side > 0 ? box.maxX : box.minX) : side > 0 ? box.maxZ : box.minZ;
        const ahead: AABB = {
          minX: alongX ? Math.min(end, end + side * clearAhead) : box.minX,
          maxX: alongX ? Math.max(end, end + side * clearAhead) : box.maxX,
          minY: box.minY + STEP_HEIGHT,
          maxY: box.minY + STAND_HEIGHT,
          minZ: alongX ? box.minZ : Math.min(end, end + side * clearAhead),
          maxZ: alongX ? box.maxZ : Math.max(end, end + side * clearAhead),
        };
        const blocker = solids.find((solid) => overlaps(solid, ahead) && closesTheWay(solid, box.minY));
        expect(blocker, `a line ends at ${alongX ? 'x' : 'z'} = ${end.toFixed(2)}, less than ${clearAhead} m short of ${JSON.stringify(blocker)}`).toBeUndefined();
      }
    }
  });

  it('carries each painted line across its corner on a diagonal', () => {
    // The racing line cuts both corners from 4 m out; the paint cuts them with it instead of going
    // to the corner point and turning there.
    const diagonals = teal.filter((part) => part.shape === 'box' && Boolean(part.rotY) && !part.rotX && !part.rotZ && part.sy < 0.08);
    for (const { entry, exit } of TURNS) {
      const way = legDirection(exit);
      const corner = { x: entry.to[0] + legDirection(entry).x * 4, z: entry.to[2] + legDirection(entry).z * 4 };
      const across = diagonals.filter((part) => Math.hypot(part.x - corner.x, part.z - corner.z) < 4 && Math.abs(part.y - entry.to[1]) < 0.1);
      expect(across, `no diagonal stripe at the turn after ${entry.name}`).toHaveLength(1);
      const axis = longAxis(across[0]);
      // Half way between the heading in and the heading out, and on the inside of the corner.
      const heading = legDirection(entry);
      expect(Math.abs(axis.x * heading.x + axis.z * heading.z)).toBeCloseTo(Math.SQRT1_2, 3);
      expect(Math.abs(axis.x * way.x + axis.z * way.z)).toBeCloseTo(Math.SQRT1_2, 3);
      expect((across[0].x - corner.x) * way.x + (across[0].z - corner.z) * way.z).toBeGreaterThan(1);
      expect((across[0].x - corner.x) * heading.x + (across[0].z - corner.z) * heading.z).toBeLessThan(-1);
      // Wholly on the roof it is painted on: no end hangs out over a gap or runs under a parapet.
      const bounds = rotatedPartBox(across[0]);
      for (const [x, z] of [
        [bounds.minX, bounds.minZ],
        [bounds.minX, bounds.maxZ],
        [bounds.maxX, bounds.minZ],
        [bounds.maxX, bounds.maxZ],
      ]) {
        expect(floorAtPoint(solids, x, z, entry.to[1] + 0.01)).toBeCloseTo(entry.to[1], 6);
      }
    }
  });

  it('hangs a pair of teal chevrons on the stair head beyond each turn, pointing the way on', () => {
    const chevrons = chevronsOf(teal);
    for (const { entry, exit } of TURNS) {
      const heading = legDirection(entry);
      const way = legDirection(exit);
      const seen = chevrons.filter((chevron) => {
        const ahead = (chevron.tip.x - entry.to[0]) * heading.x + (chevron.tip.z - entry.to[2]) * heading.z;
        const aside = Math.abs((chevron.tip.x - entry.to[0]) * heading.z - (chevron.tip.z - entry.to[2]) * heading.x);
        const height = chevron.tip.y - entry.to[1];
        // Straight on from where the turn begins, close to the line, at the height of the eyes.
        return ahead > 4 && ahead < 12 && aside < 3 && Math.abs(height - PLAYER.standEyeHeight) < 0.3;
      });
      expect(seen, `no chevrons ahead of ${entry.name}`).toHaveLength(2);
      const eye = new Vector3(entry.from[0], entry.from[1] + PLAYER.standEyeHeight, entry.from[2]);
      for (const chevron of seen) {
        expect(chevron.direction.x * way.x + chevron.direction.z * way.z).toBeGreaterThan(0.99);
        // On a wall, not in mid air: the stair head is right behind it.
        expect(solids.some((solid) => containsPoint(solid, chevron.tip.x + heading.x * 0.15, chevron.tip.y, chevron.tip.z + heading.z * 0.15))).toBe(true);
        // In plain sight from the landing: nothing stands between the eye and the sign.
        const sight = chevron.tip.clone().sub(eye);
        const steps = Math.ceil(sight.length() / 0.05);
        for (let step = 1; step < steps - 2; step++) {
          const point = eye.clone().addScaledVector(sight, step / steps);
          expect(solids.some((solid) => containsPoint(solid, point.x, point.y, point.z))).toBe(false);
        }
      }
    }
  });

  it('builds a sign whose chevrons point where they are told, on a wall of any facing', () => {
    const facings = [
      { facing: 'north', out: [0, -1] },
      { facing: 'south', out: [0, 1] },
      { facing: 'east', out: [1, 0] },
      { facing: 'west', out: [-1, 0] },
    ] as const;
    for (const { facing, out } of facings) {
      for (const pointing of [1, -1] as const) {
        const kit = new LevelKit();
        directionSign(kit, facing, 10, 20, 5, pointing);
        const alongX = out[0] === 0;
        const outward = out[0] + out[1];
        const chevrons = chevronsOf(kit.parts);
        expect(chevrons, `${facing} ${pointing}`).toHaveLength(2);
        for (const chevron of chevrons) {
          expect(alongX ? chevron.direction.x : chevron.direction.z, `${facing} ${pointing}`).toBeCloseTo(pointing, 6);
          expect(chevron.direction.y).toBeCloseTo(0, 6);
        }
        // Everything lies flat against the wall, proud of it by a few centimetres and no more, and
        // the chevrons stay within the plate they are painted on.
        const plate = kit.parts.filter((part) => part.mat !== 'accent').map(partBox);
        expect(plate).toHaveLength(1);
        for (const part of kit.parts) {
          const box = rotatedPartBox(part);
          const near = alongX ? (outward > 0 ? box.minZ : box.maxZ) : outward > 0 ? box.minX : box.maxX;
          const far = alongX ? (outward > 0 ? box.maxZ : box.minZ) : outward > 0 ? box.maxX : box.minX;
          expect((near - 10) * outward).toBeGreaterThanOrEqual(-1e-9);
          expect((far - 10) * outward).toBeLessThan(0.06);
          expect(box.minY).toBeGreaterThanOrEqual(plate[0].minY - 1e-9);
          expect(box.maxY).toBeLessThanOrEqual(plate[0].maxY + 1e-9);
          expect(alongX ? box.minX : box.minZ).toBeGreaterThanOrEqual((alongX ? plate[0].minX : plate[0].minZ) - 1e-9);
          expect(alongX ? box.maxX : box.maxZ).toBeLessThanOrEqual((alongX ? plate[0].maxX : plate[0].maxZ) + 1e-9);
        }
      }
    }
  });

  it('runs exactly one teal pipe beside the route, ending at a take-off', () => {
    const pipes = teal.filter((part) => part.shape === 'cylinder');
    expect(pipes).toHaveLength(1);
    const [pipe] = pipes;
    const alongX = Boolean(pipe.rotZ);
    expect(alongX || Boolean(pipe.rotX)).toBe(true);
    const from = (alongX ? pipe.x : pipe.z) - pipe.sy / 2;
    const to = (alongX ? pipe.x : pipe.z) + pipe.sy / 2;
    const beside = ROUTE_LEGS.findIndex((leg) => {
      if (leg.move !== 'sprint') return false;
      const direction = legDirection(leg);
      if (Math.abs(alongX ? direction.x : direction.z) < 0.99) return false;
      const lateral = Math.abs(alongX ? leg.from[2] - pipe.z : leg.from[0] - pipe.x);
      const legFrom = Math.min(alongX ? leg.from[0] : leg.from[2], alongX ? leg.to[0] : leg.to[2]);
      const legTo = Math.max(alongX ? leg.from[0] : leg.from[2], alongX ? leg.to[0] : leg.to[2]);
      const shared = Math.min(to, legTo) - Math.max(from, legFrom);
      // Close enough to be read as the edge of the lane, far enough to be out of the way; for 8 m or more.
      return lateral > 1.5 && lateral < 4.5 && shared >= 8;
    });
    expect(beside, 'no sprint leg runs along the pipe').toBeGreaterThanOrEqual(0);
    // The leg it accompanies ends on a take-off edge, and the pipe reaches that edge.
    const leg = ROUTE_LEGS[beside];
    expect(ROUTE_LEGS[beside + 1].move).toBe('jump');
    const edge = alongX ? leg.to[0] : leg.to[2];
    expect(Math.min(Math.abs(edge - from), Math.abs(edge - to))).toBeLessThan(0.5);
  });
});

describe('level blueprint: kill height', () => {
  it('sits a few metres below the lowest route surface and above the street', () => {
    expect(level.killY).toBe(KILL_Y);
    expect(level.killY).toBeGreaterThan(level.streetY);
    for (const point of routeSamples) expect(point[1]).toBeGreaterThan(level.killY);
    expect(lowestRouteY - level.killY).toBeGreaterThanOrEqual(3);
    expect(lowestRouteY - level.killY).toBeLessThanOrEqual(6);
  });

  it('keeps the overall height range of the route within 10 m', () => {
    expect(highestRouteY - lowestRouteY).toBeLessThanOrEqual(10);
    expect(highestRouteY - lowestRouteY).toBeGreaterThanOrEqual(4);
  });

  it('leaves nothing to stand on between the kill height and 3 m above it', () => {
    for (const solid of solids) {
      const stranded = solid.maxY > level.killY && solid.maxY < level.killY + 3;
      expect(stranded, JSON.stringify(solid)).toBe(false);
    }
  });

  it('has no off-route surface below the route: every low collider top is a route roof', () => {
    // Anything whose top lies below the lowest roof of the route would catch a falling player.
    for (const solid of solids) {
      if (solid.maxY >= lowestRouteY - 1e-6) continue;
      expect(solid.maxY, JSON.stringify(solid)).toBeLessThanOrEqual(level.killY);
    }
  });

  it('puts roofs roughly 70..95 m above the street', () => {
    for (const roof of Object.values(ROOFS)) {
      expect(roof.y - level.streetY).toBeGreaterThanOrEqual(70);
      expect(roof.y - level.streetY).toBeLessThanOrEqual(95);
    }
  });
});

describe('level blueprint: spawn, checkpoints and finish', () => {
  const placements = [
    { name: 'spawn', point: level.spawn },
    ...level.checkpoints.map((checkpoint) => ({ name: checkpoint.id, point: checkpoint.respawn })),
  ];

  it('stands every spawn point exactly on a collider top with 1.9 m of headroom, inside nothing', () => {
    for (const { name, point } of placements) {
      const floor = floorAtPoint(solids, point.x, point.z, point.y + 1e-3);
      expect(floor, name).not.toBeNull();
      expect(Math.abs((floor ?? 0) - point.y), name).toBeLessThan(1e-6);
      expect(firstOverlap(solids, bodyBox(point.x, point.y, point.z, 1.9)), name).toBeNull();
      // The whole footprint is supported, not just the centre.
      for (const dx of [-BODY_RADIUS, BODY_RADIUS]) {
        for (const dz of [-BODY_RADIUS, BODY_RADIUS]) {
          expect(floorAtPoint(solids, point.x + dx, point.z + dz, point.y + 1e-3), name).toBeCloseTo(point.y, 6);
        }
      }
    }
  });

  it('faces every spawn point along the route with a clear run-up ahead', () => {
    for (const { name, point } of placements) {
      const forward = forwardOf(point.yaw);
      for (let distance = 0.5; distance <= 8; distance += 0.25) {
        const x = point.x + forward.x * distance;
        const z = point.z + forward.z * distance;
        expect(canStandAt(solids, x, point.y, z), `${name}: blocked ${distance} m ahead`).toBe(true);
      }
      // The route passes 6 m ahead of the spawn point, within 2.5 m of the straight line.
      const aheadX = point.x + forward.x * 6;
      const aheadZ = point.z + forward.z * 6;
      const nearest = Math.min(...routeSamples.map((sample) => Math.hypot(sample[0] - aheadX, sample[2] - aheadZ)));
      expect(nearest, name).toBeLessThan(2.5);
      expect(routeProgress(aheadX, aheadZ), name).toBeGreaterThan(routeProgress(point.x, point.z));
    }
  });

  it('has six checkpoints in route order, one after each of sections 1-6', () => {
    expect(level.checkpoints).toHaveLength(6);
    expect(new Set(level.checkpoints.map((checkpoint) => checkpoint.id)).size).toBe(6);
    let previous = routeProgress(level.spawn.x, level.spawn.z);
    for (const checkpoint of level.checkpoints) {
      const progress = routeProgress(checkpoint.respawn.x, checkpoint.respawn.z);
      expect(progress, checkpoint.id).toBeGreaterThan(previous + 20);
      previous = progress;
      expect(checkpoint.label.length, checkpoint.id).toBeGreaterThan(0);
      expect(checkpoint.label.length, checkpoint.id).toBeLessThanOrEqual(20);
    }
    // Checkpoint n is reached by a leg of section n or the first leg of section n + 1.
    level.checkpoints.forEach((checkpoint, index) => {
      const entering = ROUTE_LEGS.find((leg) => sampleLeg(leg, 0.1).some((p) => containsPoint(checkpoint.trigger, p[0], p[1], p[2])));
      expect(entering, checkpoint.id).toBeDefined();
      const section = entering?.section ?? 0;
      expect(section === index + 1 || section === index + 2, `${checkpoint.id} entered in section ${section}`).toBe(true);
    });
  });

  it('makes every checkpoint trigger tall, on standable ground and impossible to walk around', () => {
    for (const checkpoint of level.checkpoints) {
      const { trigger, respawn, id } = checkpoint;
      expect(trigger.maxY - trigger.minY, id).toBeGreaterThanOrEqual(4);
      expect(containsPoint(trigger, respawn.x, respawn.y, respawn.z), `${id}: respawn inside its trigger`).toBe(true);
      expect(trigger.maxY - respawn.y, id).toBeGreaterThanOrEqual(4);

      // The trigger is a slab across the direction of travel...
      const forward = forwardOf(respawn.yaw);
      const alongX = Math.abs(forward.x) > 0.5;
      const depth = alongX ? trigger.maxX - trigger.minX : trigger.maxZ - trigger.minZ;
      expect(depth, id).toBeGreaterThanOrEqual(2);
      // ...and nobody can stand beside either end of it.
      expect(standingRoomBeside(trigger, alongX, respawn.y), `${id}: can be passed`).toBe('');
    }
  });

  it('lays the finish line across the middle of the final platform', () => {
    const { finish } = level;
    const pad = ROOFS.finish;
    // Across the pad, over both parapets and far above any jump: there is no way around the line or over it.
    expect(pad.minZ - finish.minZ).toBeGreaterThan(BODY_RADIUS);
    expect(finish.maxZ - pad.maxZ).toBeGreaterThan(BODY_RADIUS);
    expect(standingRoomBeside(finish, true, pad.y)).toBe('');
    expect(finish.minY).toBeLessThanOrEqual(pad.y);
    expect(finish.maxY - pad.y).toBeGreaterThanOrEqual(4);
    // A line, not the whole pad: the gate and the light curtain stand at the centre of this box, so
    // the run ends where the light is. Deep enough that the fastest tick (0.2 m) cannot step over it.
    const centreX = (finish.minX + finish.maxX) / 2;
    const centreZ = (finish.minZ + finish.maxZ) / 2;
    expect(centreX).toBeCloseTo((pad.minX + pad.maxX) / 2, 6);
    expect(centreZ).toBeCloseTo((pad.minZ + pad.maxZ) / 2, 6);
    expect(finish.maxX - finish.minX).toBeGreaterThanOrEqual(0.4);
    expect(finish.maxX - finish.minX).toBeLessThanOrEqual(1);
    expect(canStandAt(solids, centreX, pad.y, centreZ)).toBe(true);
    // The last jump comes down on the pad well before the line: it is crossed on foot.
    const landing = ROUTE_LEGS[ROUTE_LEGS.length - 2].to;
    expect(landing[0] - finish.maxX).toBeGreaterThan(4);
    const last = ROUTE_LEGS[ROUTE_LEGS.length - 1].to;
    expect(containsPoint(finish, last[0], last[1], last[2])).toBe(true);
    // Nothing before the last few steps touches the finish box, and no checkpoint overlaps it.
    for (const leg of ROUTE_LEGS.slice(0, -1)) {
      for (const point of sampleLeg(leg, 0.25)) expect(containsPoint(finish, point[0], point[1], point[2]), leg.name).toBe(false);
    }
    for (const checkpoint of level.checkpoints) {
      const { trigger } = checkpoint;
      const apart = trigger.maxX < finish.minX || trigger.minX > finish.maxX || trigger.maxZ < finish.minZ || trigger.minZ > finish.maxZ;
      expect(apart, checkpoint.id).toBe(true);
    }
  });

  it('puts the spawn on the start roof, outside every trigger', () => {
    const { spawn } = level;
    const start = ROOFS.start;
    expect(spawn.x > start.minX && spawn.x < start.maxX && spawn.z > start.minZ && spawn.z < start.maxZ).toBe(true);
    expect(spawn.y).toBe(start.y);
    for (const checkpoint of level.checkpoints) expect(containsPoint(checkpoint.trigger, spawn.x, spawn.y, spawn.z)).toBe(false);
    expect(containsPoint(level.finish, spawn.x, spawn.y, spawn.z)).toBe(false);
  });
});

describe('level blueprint: hints and camera shots', () => {
  it('covers every mechanic with a short one-line hint on the route', () => {
    const ids = level.hints.map((hint) => hint.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const required of ['move', 'sprint', 'jump', 'slide', 'vault', 'wall-run', 'climb', 'retry']) expect(ids).toContain(required);
    for (const hint of level.hints) {
      expect(hint.keys.length, hint.id).toBeGreaterThan(0);
      expect(hint.text.length, hint.id).toBeGreaterThan(0);
      expect(hint.text.length, hint.id).toBeLessThanOrEqual(45);
      const onRoute = routeSamples.some((point) => containsPoint(hint.zone, point[0], point[1], point[2]));
      expect(onRoute, `${hint.id}: the route never enters this zone`).toBe(true);
    }
  });

  it('never shows two hints at once', () => {
    for (let i = 0; i < level.hints.length; i++) {
      for (let j = i + 1; j < level.hints.length; j++) {
        const a = level.hints[i].zone;
        const b = level.hints[j].zone;
        const overlap =
          a.minX < b.maxX - 1e-6 && a.maxX > b.minX + 1e-6 && a.minY < b.maxY - 1e-6 && a.maxY > b.minY + 1e-6 && a.minZ < b.maxZ - 1e-6 && a.maxZ > b.minZ + 1e-6;
        expect(overlap, `${level.hints[i].id} / ${level.hints[j].id}`).toBe(false);
      }
    }
  });

  it('shows the tutorial hints in order along section 1', () => {
    const order = ['move', 'sprint', 'vault', 'slide', 'jump'];
    const firstSeen = order.map((id) => {
      const hint = level.hints.find((entry) => entry.id === id);
      return routeSamples.findIndex((point) => hint !== undefined && containsPoint(hint.zone, point[0], point[1], point[2]));
    });
    for (let i = 1; i < firstSeen.length; i++) expect(firstSeen[i], order[i]).toBeGreaterThan(firstSeen[i - 1]);
    // The player spawns inside the first hint.
    const move = level.hints.find((hint) => hint.id === 'move');
    expect(move && containsPoint(move.zone, level.spawn.x, level.spawn.y, level.spawn.z)).toBe(true);
  });

  /** The leg whose key each hint teaches: the hint has to be read before that leg's action point. */
  const TEACHES: Record<string, string> = {
    vault: 'tutorial-vault',
    slide: 'tutorial-slide',
    jump: 'first-gap',
    climb: 'ledge-climb',
    'wall-run': 'wall-run-1',
    'wall-jump': 'wall-run-2',
  };
  /** Metres of route between the point where a hint comes up and the point where its key goes down. */
  const READING_DISTANCE = 13;

  it('brings every hint up a second and a half before its key is needed, at a sprint', () => {
    const fullSpeed = PLAYER.sprintSpeed + PLAYER.flowBonusSpeed;
    for (const [id, legName] of Object.entries(TEACHES)) {
      const hint = level.hints.find((entry) => entry.id === id);
      const leg = ROUTE_LEGS.find((entry) => entry.name === legName);
      expect(hint, id).toBeDefined();
      expect(leg, legName).toBeDefined();
      if (!hint || !leg) continue;
      const entry = routeSamples.find((point) => containsPoint(hint.zone, point[0], point[1], point[2]));
      expect(entry, id).toBeDefined();
      if (!entry) continue;
      const distance = routeProgress(leg.from[0], leg.from[2]) - routeProgress(entry[0], entry[2]);
      expect(distance, `${id}: metres from the hint to the key`).toBeGreaterThanOrEqual(READING_DISTANCE);
      // Even flat out with full flow that is well over a second; at a plain sprint, a second and a half.
      expect(distance / fullSpeed, id).toBeGreaterThan(1.2);
      expect(distance / PLAYER.sprintSpeed, id).toBeGreaterThan(1.4);
      // The key goes down inside the zone: the hint is still up when it matters.
      expect(containsPoint(hint.zone, leg.from[0], leg.from[1], leg.from[2], 0.01), `${id}: the key is pressed outside the zone`).toBe(true);
    }
  });

  it('ends every hint where its move is made', () => {
    // The HUD swaps hints when the next zone begins, and keeps a lone one up for a moment after its
    // zone. So no zone may contain the action point of a move it does not teach.
    const moves = ROUTE_LEGS.filter((leg) => leg.move !== 'run' && leg.move !== 'sprint');
    for (const hint of level.hints) {
      for (const leg of moves) {
        if (TEACHES[hint.id] === leg.name) continue;
        expect(containsPoint(hint.zone, leg.from[0], leg.from[1], leg.from[2]), `${hint.id} is up at ${leg.name}`).toBe(false);
      }
    }
  });

  it('keeps a hint up for a player the obstacle has stopped, or who has just respawned before it', () => {
    const zoneOf = (id: string): AABB => {
      const hint = level.hints.find((entry) => entry.id === id);
      if (!hint) throw new Error(`no hint ${id}`);
      return hint.zone;
    };
    const start = ROOFS.start;
    // Standing against the trunk anywhere across the roof, and against the duct anywhere along it.
    for (let x = start.minX + 0.6; x <= start.maxX - 0.6; x += 1) {
      expect(containsPoint(zoneOf('slide'), x, start.y, TUTORIAL_SLIDE.maxZ + BODY_RADIUS), `slide at x ${x}`).toBe(true);
    }
    for (let x = TUTORIAL_VAULT.minX + BODY_RADIUS; x <= TUTORIAL_VAULT.maxX - BODY_RADIUS; x += 0.4) {
      expect(containsPoint(zoneOf('vault'), x, start.y, TUTORIAL_VAULT.maxZ + BODY_RADIUS), `vault at x ${x}`).toBe(true);
    }
    // The vault hint is the duct's: in front of the plain wall either side of it, it is not up.
    for (const x of [start.minX + 0.6, TUTORIAL_VAULT.minX - BODY_RADIUS, TUTORIAL_VAULT.maxX + BODY_RADIUS, start.maxX - 0.6]) {
      for (const z of [TUTORIAL_VAULT.maxZ + BODY_RADIUS, TUTORIAL_VAULT.maxZ + 8]) {
        expect(containsPoint(zoneOf('vault'), x, start.y, z), `vault at x ${x}, z ${z}`).toBe(false);
      }
    }
    // At the foot of the terrace wall, and at the lip of the two wall-run gaps.
    const ledge = ROOFS.ledgeLow;
    expect(containsPoint(zoneOf('climb'), ledge.maxX - BODY_RADIUS, ledge.y, (zoneOf('climb').minZ + zoneOf('climb').maxZ) / 2)).toBe(true);
    const wallRun = ROUTE_LEGS.find((leg) => leg.name === 'wall-run-1');
    const wallRun2 = ROUTE_LEGS.find((leg) => leg.name === 'wall-run-2');
    expect(wallRun && containsPoint(zoneOf('wall-run'), wallRun.from[0] - BODY_RADIUS, wallRun.from[1], wallRun.from[2])).toBe(true);
    expect(wallRun2 && containsPoint(zoneOf('wall-jump'), wallRun2.from[0], wallRun2.from[1], wallRun2.from[2] - BODY_RADIUS)).toBe(true);
    // A fall at the first wall run puts the player back at a checkpoint inside its hint.
    const before = level.checkpoints.find((checkpoint) => checkpoint.id === 'cp-3-vent-run');
    expect(before && containsPoint(zoneOf('wall-run'), before.respawn.x, before.respawn.y, before.respawn.z)).toBe(true);
    // The first hint to restart with R comes with the first checkpoint, from the moment of landing.
    const first = level.checkpoints[0];
    expect(containsPoint(zoneOf('retry'), first.respawn.x, first.respawn.y, first.respawn.z)).toBe(true);
    const landing = ROUTE_LEGS.find((leg) => leg.name === 'first-gap');
    expect(landing && containsPoint(zoneOf('retry'), landing.to[0], landing.to[1], landing.to[2])).toBe(true);
  });

  it('offers three or four camera shots in free air, the first one overlooking the start roof', () => {
    expect(level.cameraShots.length).toBeGreaterThanOrEqual(3);
    expect(level.cameraShots.length).toBeLessThanOrEqual(4);
    for (const shot of level.cameraShots) {
      const cameraBox: AABB = { minX: shot.x - 0.5, maxX: shot.x + 0.5, minY: shot.y - 0.5, maxY: shot.y + 0.5, minZ: shot.z - 0.5, maxZ: shot.z + 0.5 };
      expect(firstOverlap(solids, cameraBox), JSON.stringify(shot)).toBeNull();
      expect(shot.y).toBeGreaterThan(lowestRouteY);
      expect(Math.hypot(shot.lookX - shot.x, shot.lookY - shot.y, shot.lookZ - shot.z)).toBeGreaterThan(5);
    }
    // The menu backdrop looks across the start roof: the view ray passes over it.
    const [menu] = level.cameraShots;
    const start = ROOFS.start;
    let overStart = false;
    for (let t = 0; t <= 1; t += 0.02) {
      const x = menu.x + (menu.lookX - menu.x) * t;
      const z = menu.z + (menu.lookZ - menu.z) * t;
      if (x > start.minX && x < start.maxX && z > start.minZ && z < start.maxZ) overStart = true;
    }
    expect(overStart).toBe(true);
    expect(menu.y - start.y).toBeGreaterThan(STAND_HEIGHT);
  });

  it('composes its shots for a title panel that covers the left third of the picture', () => {
    // The title screen's camera: 52 degrees tall (CINEMATIC_FOV in src/game/Game.ts), swaying this far to either side.
    const tanHalfFov = Math.tan((52 / 2) * (Math.PI / 180));
    const aspect = 16 / 9;
    const sway = 1.6;
    /** Where a point falls in the picture of a shot: 0..1 from the left edge and from the top edge. */
    const inPicture = (shot: CameraShot, sideways: number, x: number, y: number, z: number): { x: number; y: number } => {
      const forward = [shot.lookX - shot.x, shot.lookY - shot.y, shot.lookZ - shot.z];
      const length = Math.hypot(forward[0], forward[1], forward[2]);
      const [fx, fy, fz] = forward.map((value) => value / length);
      const flat = Math.hypot(fx, fz);
      // Right = forward x up, up = right x forward.
      const [rx, rz] = [-fz / flat, fx / flat];
      const [ux, uy, uz] = [-rz * fy, rz * fx - rx * fz, rx * fy];
      const [dx, dy, dz] = [x - (shot.x + rx * sideways), y - shot.y, z - (shot.z + rz * sideways)];
      const depth = dx * fx + dy * fy + dz * fz;
      expect(depth, 'in front of the camera').toBeGreaterThan(1);
      return {
        x: 0.5 + (dx * rx + dz * rz) / (depth * tanHalfFov * aspect) / 2,
        y: 0.5 - (dx * ux + dy * uy + dz * uz) / (depth * tanHalfFov) / 2,
      };
    };

    // The glass wall. Its band is the one long teal line of the level, and the panel's main button is
    // a teal bar: seen square on, the band lay level across the picture and ran out of the button's end
    // like a tail. It has to cross the picture at a slant, the far side of the gap clear of the panel.
    const glassShot = level.cameraShots[1];
    const bandY = ROOFS.glass.y + 1;
    for (const sideways of [-sway, 0, sway]) {
      const takeOff = inPicture(glassShot, sideways, WALL_RUN_1.takeOffX, bandY, WALL_RUN_1.planeZ);
      const landing = inPicture(glassShot, sideways, WALL_RUN_1.landingX, bandY, WALL_RUN_1.planeZ);
      const slant = Math.atan2(Math.abs(landing.y - takeOff.y), Math.abs(landing.x - takeOff.x) * aspect) * (180 / Math.PI);
      expect(slant, `slant of the band, camera ${sideways} m aside`).toBeGreaterThan(8);
      expect(landing.x).toBeGreaterThan(0.42);
      expect(landing.x).toBeLessThan(0.9);
      expect(landing.y).toBeGreaterThan(0.2);
      expect(landing.y).toBeLessThan(0.8);
    }

    // The terrace. Seen from its south-west side it lay under the panel (and half out of the
    // picture), which left a bare facade over a street in the middle. Now all of it stands right
    // of the panel, and the lip the route climbs onto it by is right of centre.
    const terraceShot = level.cameraShots[2];
    const terrace = ROOFS.ledgeHigh;
    for (const sideways of [-sway, 0, sway]) {
      for (const x of [terrace.minX, terrace.maxX]) {
        for (const z of [terrace.minZ, terrace.maxZ]) {
          const corner = inPicture(terraceShot, sideways, x, terrace.y, z);
          expect(corner.x, `terrace corner (${x}, ${z}), camera ${sideways} m aside`).toBeGreaterThan(0.36);
          expect(corner.x).toBeLessThan(0.95);
          expect(corner.y).toBeGreaterThan(0.3);
          expect(corner.y).toBeLessThan(0.85);
        }
      }
      const lip = inPicture(terraceShot, sideways, terrace.minX, terrace.y, LINES.eastZ);
      expect(lip.x, `lip of the climb, camera ${sideways} m aside`).toBeGreaterThan(0.5);
      expect(lip.x).toBeLessThan(0.75);
    }

    // The tour turns from one shot's subject to the next one's in a straight line, so a shot that
    // looks back the way its neighbours came would swing the camera right round on the way.
    const heading = (shot: CameraShot): number => Math.atan2(shot.lookX - shot.x, shot.z - shot.lookZ) * (180 / Math.PI);
    level.cameraShots.forEach((shot, index) => {
      const next = level.cameraShots[(index + 1) % level.cameraShots.length];
      const turn = Math.abs(((heading(next) - heading(shot) + 540) % 360) - 180);
      expect(turn, `turn from shot ${index} to the next`).toBeLessThan(90);
    });

    // The finish: the pad and the foot of its beam stand right of centre, never behind the panel.
    const finishShot = level.cameraShots[level.cameraShots.length - 1];
    const finish = level.finish;
    for (const sideways of [-sway, 0, sway]) {
      const pad = inPicture(finishShot, sideways, (finish.minX + finish.maxX) / 2, ROOFS.finish.y, (finish.minZ + finish.maxZ) / 2);
      expect(pad.x, `finish pad, camera ${sideways} m aside`).toBeGreaterThan(0.55);
      expect(pad.x).toBeLessThan(0.8);
      expect(pad.y).toBeGreaterThan(0.35);
      expect(pad.y).toBeLessThan(0.8);
    }
  });
});
