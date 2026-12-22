/**
 * The slide trunks of the real level, slid into where they are solid: from both sides, slow and
 * fast, straight and at an angle, at every quarter metre across the roof. Wherever such a slide
 * ends, the player is not left crouched with forward dead: there is no lip to end under, and the
 * jamb of an opening does not hold a body that crosses it on the diagonal.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { PlayerController } from '../../src/player/PlayerController';
import { createNeutralInput } from '../../src/player/PlayerTypes';
import type { InputFrame } from '../../src/player/PlayerTypes';
import { GALLERY_SLIDE, ROOFS, TUTORIAL_SLIDE, VENT_SLIDES, buildLevel } from '../../src/world/Level';
import { worldOf } from '../support/RoutePilot';

const world = worldOf(buildLevel());
const DEG = Math.PI / 180;
const DT = PLAYER.fixedDt;
const R = PLAYER.radius;
/** One slide every this many metres across the roof... */
const SPACING = 0.25;
/** ...at these angles off straight through. The diagonal is the one a jamb used to hold. */
const HEADINGS = [0, 20, -20, 45, -45];

interface Trunk {
  name: string;
  /** The axis the route runs along under it. */
  axis: 'x' | 'z';
  /** Its two long faces, along that axis. */
  low: number;
  high: number;
  /** The roof it crosses, from edge to edge. */
  acrossMin: number;
  acrossMax: number;
  y: number;
}

const TRUNKS: readonly Trunk[] = [
  { name: 'tutorial trunk', axis: 'z', low: TUTORIAL_SLIDE.minZ, high: TUTORIAL_SLIDE.maxZ, acrossMin: ROOFS.start.minX, acrossMax: ROOFS.start.maxX, y: ROOFS.start.y },
  ...VENT_SLIDES.map((trunk, index) => ({
    name: `vent trunk ${index + 1}`,
    axis: 'x' as const,
    low: trunk.minX,
    high: trunk.maxX,
    acrossMin: ROOFS.vents.minZ,
    acrossMax: ROOFS.vents.maxZ,
    y: ROOFS.vents.y,
  })),
  { name: 'gallery trunk', axis: 'z', low: GALLERY_SLIDE.minZ, high: GALLERY_SLIDE.maxZ, acrossMin: ROOFS.galleryLow.minX, acrossMax: ROOFS.galleryLow.maxX, y: ROOFS.galleryLow.y },
];

/** A sprint from 6 m out and a long slide, or a run from 2.4 m and a short one. */
const APPROACHES = [
  { name: 'fast', distance: 6, runUp: 0.5, sprint: true, slide: 1.6 },
  { name: 'slow', distance: 2.4, runUp: 0.3, sprint: false, slide: 1.4 },
] as const;

function run(player: PlayerController, seconds: number, input: Partial<InputFrame>): void {
  const frame = createNeutralInput(0);
  Object.assign(frame, input);
  const ticks = Math.round(seconds / DT);
  for (let i = 0; i < ticks; i++) {
    player.step(frame);
    frame.slidePressed = false;
  }
}

/** True where a standing body has room and a floor under its feet. */
function canStandAt(x: number, y: number, z: number): boolean {
  const r = R - 1e-3;
  const clear = !world.overlapsBounds(x - r, y + 1e-3, z - r, x + r, y + PLAYER.standHeight - 1e-3, z + r);
  return clear && world.overlapsBounds(x - 0.02, y - 0.3, z - 0.02, x + 0.02, y + 1e-3, z + 0.02);
}

describe('slides into the slide trunks', () => {
  it('never leave the player crouched with forward dead', () => {
    let slides = 0;
    let crouchedAtRest = 0;
    let againstSomething = 0;
    const trunksSlidInto = new Set<string>();
    const held: string[] = [];

    for (const trunk of TRUNKS) {
      for (const travel of [1, -1] as const) {
        // The yaw that looks along the travel direction, and the face of the trunk it meets.
        const straight = (trunk.axis === 'x' ? -90 * travel : travel === 1 ? 180 : 0) * DEG;
        const face = travel === 1 ? trunk.low : trunk.high;
        for (const approach of APPROACHES) {
          for (let across = trunk.acrossMin + 0.35; across <= trunk.acrossMax - 0.35 + 1e-9; across += SPACING) {
            for (const heading of HEADINGS) {
              const yaw = straight + heading * DEG;
              const reach = approach.distance / Math.cos(heading * DEG);
              const meetAlong = face - travel * R;
              const startX = (trunk.axis === 'x' ? meetAlong : across) + Math.sin(yaw) * reach;
              const startZ = (trunk.axis === 'x' ? across : meetAlong) + Math.cos(yaw) * reach;
              if (!canStandAt(startX, trunk.y, startZ)) continue;

              const player = new PlayerController(world);
              player.respawn({ x: startX, y: trunk.y, z: startZ, yaw });
              run(player, approach.runUp, { yaw, moveZ: 1, sprint: approach.sprint });
              run(player, approach.slide, { yaw, moveZ: 1, sprint: approach.sprint, slidePressed: true, slideHeld: true });
              run(player, 0.8, { yaw });
              slides++;
              trunksSlidInto.add(trunk.name);

              const state = player.state;
              const crouched = state.crouching;
              if (crouched) crouchedAtRest++;
              const fromX = state.position.x;
              const fromZ = state.position.z;
              run(player, 1, { yaw, moveZ: 1 });
              if (Math.hypot(state.position.x - fromX, state.position.z - fromZ) >= 0.3) continue;
              againstSomething++;
              if (crouched) {
                held.push(
                  `${trunk.name}, ${approach.name} slide toward ${travel === 1 ? '+' : '-'}${trunk.axis}, ${heading} degrees, meeting it ${across.toFixed(2)} across: crouched at (${fromX.toFixed(2)}, ${fromZ.toFixed(2)})`,
                );
              }
            }
          }
        }
      }
    }

    expect(held).toEqual([]);
    // The sweep reaches what it is about: all six trunks, slides that end against a housing or
    // in a corner, and slides that end under a trunk, where the body cannot stand up.
    expect(trunksSlidInto.size).toBe(TRUNKS.length);
    expect(slides).toBeGreaterThan(4000);
    expect(againstSomething).toBeGreaterThan(1500);
    expect(crouchedAtRest).toBeGreaterThan(300);
  });
});
