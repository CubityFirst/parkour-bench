/**
 * The rims of the roofs, on the real level. A parapet with the street behind it ends the roof
 * for anything that walks (tests/core/rim.test.ts holds the body to that), so the level must
 * not hand out a way over it: nothing the interact key gets a player onto may stand higher than
 * the parapet beside it, and the floor a vault comes down on has to be floor all the way to
 * the parapet.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { LINK_VAULT, PIER_VAULT, ROOFS, buildLevel } from '../../src/world/Level';
import type { Roof } from '../../src/world/Level';
import { PARAPET_HEIGHT } from '../../src/world/LevelKit';
import { ColliderFlags } from '../../src/world/types';
import type { AABB } from '../../src/world/types';
import { BODY_RADIUS, EPS, STAND_HEIGHT, STEP_HEIGHT, collectSolids, firstOverlap } from './levelGeometry';
import type { Solid } from './levelGeometry';

const solids = collectSolids(buildLevel());
const PARAPET_THICKNESS = 0.3;
/** A fall this deep behind a parapet is the street (the drop from one roof of the course to the next is less). */
const STREET_DROP = 3;

type SideName = 'west' | 'east' | 'north' | 'south';
const SIDES: readonly SideName[] = ['west', 'east', 'north', 'south'];

/**
 * A box along one side of a roof, as long as `solid` is along that side, from `inner` to
 * `outer` metres measured outward from the roof's outline (negative is on the roof).
 */
function beside(roof: Roof, side: SideName, solid: AABB, inner: number, outer: number, minY: number, maxY: number): AABB {
  if (side === 'west') return { minX: roof.minX - outer, maxX: roof.minX - inner, minY, maxY, minZ: solid.minZ, maxZ: solid.maxZ };
  if (side === 'east') return { minX: roof.maxX + inner, maxX: roof.maxX + outer, minY, maxY, minZ: solid.minZ, maxZ: solid.maxZ };
  if (side === 'north') return { minX: solid.minX, maxX: solid.maxX, minY, maxY, minZ: roof.minZ - outer, maxZ: roof.minZ - inner };
  return { minX: solid.minX, maxX: solid.maxX, minY, maxY, minZ: roof.maxZ + inner, maxZ: roof.maxZ + outer };
}

/** Free floor between the solid and the inner face of the parapet on that side of the roof. */
function gapTo(roof: Roof, side: SideName, solid: AABB): number {
  if (side === 'west') return solid.minX - (roof.minX + PARAPET_THICKNESS);
  if (side === 'east') return roof.maxX - PARAPET_THICKNESS - solid.maxX;
  if (side === 'north') return solid.minZ - (roof.minZ + PARAPET_THICKNESS);
  return roof.maxZ - PARAPET_THICKNESS - solid.maxZ;
}

/** True when, where `solid` stands, that side of the roof is a parapet with nothing but the street behind it. */
function rimBeside(roof: Roof, side: SideName, solid: AABB): boolean {
  const parapet = beside(roof, side, solid, -PARAPET_THICKNESS, 0, roof.y + STEP_HEIGHT, roof.y + PARAPET_HEIGHT);
  const street = beside(roof, side, solid, 0.05, 2 * BODY_RADIUS + 0.9, roof.y - STREET_DROP, roof.y + STAND_HEIGHT);
  return firstOverlap(solids, parapet) !== null && firstOverlap(solids, street) === null;
}

/** True when something else sits on the whole of the solid's top (a casing under its trunk): nobody stands there. */
function covered(solid: Solid): boolean {
  return solids.some(
    (other) =>
      other !== solid &&
      other.minY >= solid.maxY - EPS &&
      other.minY < solid.maxY + STAND_HEIGHT &&
      other.minX <= solid.minX + EPS &&
      other.maxX >= solid.maxX - EPS &&
      other.minZ <= solid.minZ + EPS &&
      other.maxZ >= solid.maxZ - EPS,
  );
}

/** Everything on the roof with a top a body can be put on by the interact key from the roof floor. */
function climbable(roof: Roof): Solid[] {
  return solids.filter((solid) => {
    if ((solid.flags & ColliderFlags.NoLedge) !== 0) return false;
    if (solid.maxX <= roof.minX || solid.minX >= roof.maxX || solid.maxZ <= roof.minZ || solid.minZ >= roof.maxZ) return false;
    if (solid.minY > roof.y + STEP_HEIGHT) return false;
    const top = solid.maxY - roof.y;
    return top > STEP_HEIGHT && top <= PLAYER.mantleReach && !covered(solid);
  });
}

describe('what stands beside a parapet', () => {
  it('is never taller than the parapet where a body could walk off its top and over the rim', () => {
    const ramps: string[] = [];
    let lower = 0;
    for (const [name, roof] of Object.entries(ROOFS)) {
      for (const solid of climbable(roof)) {
        const above = solid.maxY - (roof.y + PARAPET_HEIGHT);
        // From a top above the parapet a sprint with full flow carries the body this far before it
        // has dropped to the parapet's height: within that, and its own width, it lands beyond it.
        const flight = above > 0 ? (PLAYER.sprintSpeed + PLAYER.flowBonusSpeed) * Math.sqrt((2 * above) / PLAYER.gravity) : 0;
        const reach = flight + 2 * BODY_RADIUS;
        for (const side of SIDES) {
          const gap = gapTo(roof, side, solid);
          if (gap < -PARAPET_THICKNESS - 1e-6 || gap > reach || !rimBeside(roof, side, solid)) continue;
          if (above > 1e-6) {
            ramps.push(
              `${name} ${side}: top ${(solid.maxY - roof.y).toFixed(2)} m, ${gap.toFixed(2)} m from the parapet, x ${solid.minX.toFixed(2)}..${solid.maxX.toFixed(2)} z ${solid.minZ.toFixed(2)}..${solid.maxZ.toFixed(2)}`,
            );
          } else if (gap >= 0) {
            lower++;
          }
        }
      }
    }
    // The roofs are not bare along their edges: units, hedges and low walls do stand there, lower than the rim.
    expect(lower).toBeGreaterThan(40);
    expect(ramps).toEqual([]);
  });
});

describe('the floor behind a vault block', () => {
  it.each([
    { name: 'gauntlet block', roof: ROOFS.link, block: LINK_VAULT },
    { name: 'pier block', roof: ROOFS.pier, block: PIER_VAULT },
  ])('is open from parapet to parapet for three metres behind the $name', ({ roof, block }) => {
    // A vault taken across the block at an angle comes down behind the end of a flank wall and
    // runs out against the parapet. What stood there (an AC unit, the end of a hedge) was a
    // second thing to climb, half a metre from the rim.
    const landing: AABB = {
      minX: roof.minX + PARAPET_THICKNESS,
      maxX: roof.maxX - PARAPET_THICKNESS,
      minY: roof.y + STEP_HEIGHT,
      maxY: roof.y + STAND_HEIGHT,
      minZ: block.maxZ + 0.01,
      maxZ: block.maxZ + 3,
    };
    const inTheWay = solids.filter(
      (solid) =>
        solid.minX < landing.maxX - 1e-6 &&
        solid.maxX > landing.minX + 1e-6 &&
        solid.minY < landing.maxY - 1e-6 &&
        solid.maxY > landing.minY + 1e-6 &&
        solid.minZ < landing.maxZ - 1e-6 &&
        solid.maxZ > landing.minZ + 1e-6,
    );
    expect(inTheWay.map((solid) => `x ${solid.minX.toFixed(2)}..${solid.maxX.toFixed(2)} z ${solid.minZ.toFixed(2)}..${solid.maxZ.toFixed(2)} top ${(solid.maxY - roof.y).toFixed(2)}`)).toEqual([]);
  });
});
