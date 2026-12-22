/**
 * The high cirrus. Its fibres all lie along one wind, so they close in on the two points of
 * the horizon that wind comes from and goes to; a frame with one of those points near its
 * middle shows the cirrus as a fan of streaks standing behind the skyline.
 */
import { describe, expect, it } from 'vitest';
import { FirstPersonCamera } from '../../src/player/FirstPersonCamera';
import { buildLevel } from '../../src/world/Level';
import { CIRRUS_WIND_HEADING } from '../../src/world/Sky';
import { Sim, slab } from '../support/TestWorld';

const DEG = Math.PI / 180;

/** Smallest angle between a heading and the line the wind blows along (0..90 degrees). */
function offTheWind(heading: number): number {
  const turned = Math.abs(Math.atan2(Math.sin(heading - CIRRUS_WIND_HEADING), Math.cos(heading - CIRRUS_WIND_HEADING)));
  return Math.min(turned, Math.PI - turned) / DEG;
}

/** Half of the horizontal field of view of the game's camera at rest, in degrees. */
function halfFrameWidth(aspect: number): number {
  const { camera } = new FirstPersonCamera(aspect, new Sim([slab(-5, -5, 5, 5)]).world);
  return Math.atan(Math.tan((camera.fov * DEG) / 2) * aspect) / DEG;
}

describe('the wind the cirrus is combed along', () => {
  // Yaw 0 looks along -Z and positive yaw turns left, toward -X; the wind's heading is
  // measured from -Z toward +X.
  const opening = -(buildLevel().spawn.yaw ?? 0);

  it.each([
    ['4:3', 4 / 3],
    ['16:10', 16 / 10],
    ['16:9', 16 / 9],
  ])('has both of its ends outside the frame of the opening view (%s)', (_name, aspect) => {
    // On a diagonal of the street grid (45 degrees) one end was inside every frame, and in
    // the opening view the streaks fanned out from behind the tower the run heads for.
    expect(offTheWind(opening)).toBeGreaterThan(halfFrameWidth(aspect) + 5);
  });

  it('is never looked straight along by a leg of the route', () => {
    // The route runs along the street grid: with the wind on an axis of it, two of the four
    // headings would look right into the fan.
    for (const heading of [0, 90, 180, 270]) {
      expect(offTheWind(opening + heading * DEG), `heading ${heading}`).toBeGreaterThan(25);
    }
  });
});
