/**
 * The sun's shadow map is laid out on the ground (GroundGridShadowCamera in Lighting.ts): columns
 * along world X, rows along world Z, depth as a height. That rests on two things three does by
 * itself: it aims the shadow camera down the light every frame, and it builds the projection
 * through updateProjectionMatrix. These tests run three's own per-frame step
 * (LightShadow.updateMatrices) and measure the map that comes out, so an upgrade of three that
 * changes either one fails here instead of showing up as crooked shadows.
 */
import { describe, expect, it } from 'vitest';
import { Scene, Vector3, Vector4 } from 'three';
import { buildLevel } from '../../src/world/Level';
import { antennaMast, LevelKit } from '../../src/world/LevelKit';
import { Lighting } from '../../src/world/Lighting';

/** The game's sun (Sky.ts), and a second one from another quarter so nothing is tuned to a single heading. */
const SUNS = [new Vector3(0.45, 0.55, 0.7), new Vector3(-0.6, 0.4, 0.25)];
/** Side of the square of roof the map covers, in metres. */
const MAP_SPAN = 96;

/** Where a world point lands in the shadow map: x and y are map coordinates 0..1, z is the depth 0..1. */
function mapPoint(lighting: Lighting, x: number, y: number, z: number): Vector3 {
  const shadow = lighting.sun.shadow;
  shadow.updateMatrices(lighting.sun);
  const p = new Vector4(x, y, z, 1).applyMatrix4(shadow.matrix);
  return new Vector3(p.x / p.w, p.y / p.w, p.z / p.w);
}

function build(sun: Vector3, focus = new Vector3(12.3, 41.7, -208.4), size?: 2048 | 4096): Lighting {
  const lighting = new Lighting(new Scene(), sun.clone(), size ? { shadowMapSize: size } : {});
  lighting.update(focus);
  return lighting;
}

describe.each(SUNS.map((sun, index) => ({ sun, name: index === 0 ? 'the game sun' : 'a sun from another quarter' })))(
  'ground-grid shadow map under $name',
  ({ sun }) => {
    it('runs its columns along world X and its rows along world Z, with square texels', () => {
      const lighting = build(sun);
      const origin = mapPoint(lighting, 10, 40, -200);
      const alongX = mapPoint(lighting, 11, 40, -200).sub(origin);
      const alongZ = mapPoint(lighting, 10, 40, -199).sub(origin);

      expect(alongX.x).toBeCloseTo(1 / MAP_SPAN, 9);
      expect(alongX.y).toBeCloseTo(0, 9);
      expect(alongZ.x).toBeCloseTo(0, 9);
      expect(alongZ.y).toBeCloseTo(-1 / MAP_SPAN, 9);
    });

    it('gives a level floor one single depth, less the nearer it is to the sun', () => {
      const lighting = build(sun);
      const floor = mapPoint(lighting, 10, 40, -200).z;
      expect(mapPoint(lighting, 31, 40, -200).z).toBeCloseTo(floor, 9);
      expect(mapPoint(lighting, 10, 40, -236).z).toBeCloseTo(floor, 9);
      expect(mapPoint(lighting, -20, 40, -170).z).toBeCloseTo(floor, 9);

      const roofAbove = mapPoint(lighting, 10, 43, -200).z;
      const roofBelow = mapPoint(lighting, 10, 37, -200).z;
      expect(roofAbove).toBeLessThan(floor - 1e-4);
      expect(roofBelow).toBeGreaterThan(floor + 1e-4);
    });

    it('puts a point and the place its shadow falls on the same texel', () => {
      const lighting = build(sun);
      const towardSun = sun.clone().normalize();
      const top = new Vector3(14, 52, -205);
      for (const drop of [1, 7.5, 12]) {
        const below = top.clone().addScaledVector(towardSun, -drop / towardSun.y);
        expect(below.y).toBeCloseTo(top.y - drop, 9);
        const a = mapPoint(lighting, top.x, top.y, top.z);
        const b = mapPoint(lighting, below.x, below.y, below.z);
        expect(b.x).toBeCloseTo(a.x, 9);
        expect(b.y).toBeCloseTo(a.y, 9);
        expect(b.z).toBeGreaterThan(a.z);
      }
    });

    it('centres the map on the focus and reaches the towers above and the streets below', () => {
      const focus = new Vector3(-3.21, 38.4, -377.7);
      const lighting = build(sun, focus);
      const texel = 1 / 2048;

      const centre = mapPoint(lighting, focus.x, focus.y, focus.z);
      expect(Math.abs(centre.x - 0.5)).toBeLessThanOrEqual(texel / 2 + 1e-9);
      expect(Math.abs(centre.y - 0.5)).toBeLessThanOrEqual(texel / 2 + 1e-9);

      // Towers stand up to 120 m over the route; the streets lie 80 m below it.
      const towerTop = mapPoint(lighting, focus.x, focus.y + 110, focus.z).z;
      const street = mapPoint(lighting, focus.x, focus.y - 90, focus.z).z;
      expect(towerTop).toBeGreaterThan(0);
      expect(street).toBeLessThan(1);
      expect(towerTop).toBeLessThan(centre.z);
      expect(street).toBeGreaterThan(centre.z);
    });

    it('moves over the ground in whole texels, whatever the height of the focus', () => {
      const lighting = build(sun);
      const size = lighting.sun.shadow.mapSize.x;
      const fixed = new Vector3(4.321, 40, -190.123);
      const reference = mapPoint(lighting, fixed.x, fixed.y, fixed.z);

      const focuses = [
        new Vector3(12.31, 41.7, -208.4),
        new Vector3(12.34, 41.7, -208.4),
        new Vector3(9.87654, 44.123, -201.2345),
        new Vector3(20.5, 30.77, -215.01),
        new Vector3(-7.77, 57.3, -180.42),
      ];
      for (const focus of focuses) {
        lighting.update(focus);
        const moved = mapPoint(lighting, fixed.x, fixed.y, fixed.z);
        const texelsX = (moved.x - reference.x) * size;
        const texelsY = (moved.y - reference.y) * size;
        expect(Math.abs(texelsX - Math.round(texelsX))).toBeLessThan(1e-6);
        expect(Math.abs(texelsY - Math.round(texelsY))).toBeLessThan(1e-6);
        // The floor keeps its single depth relative to the focus height: only the height moves it.
        expect(moved.z - mapPoint(lighting, fixed.x + 9, fixed.y, fixed.z - 6).z).toBeCloseTo(0, 9);
      }
    });
  },
);

describe('shadow map size', () => {
  it('is 2048 unless a larger one is asked for, and the larger one halves the texel', () => {
    const sun = SUNS[0]!;
    const standard = build(sun);
    const large = build(sun, undefined, 4096);
    expect(standard.sun.shadow.mapSize.x).toBe(2048);
    expect(standard.sun.shadow.mapSize.y).toBe(2048);
    expect(large.sun.shadow.mapSize.x).toBe(4096);

    // Same ground covered: one metre is the same share of either map.
    const a = mapPoint(large, 11, 40, -200).sub(mapPoint(large, 10, 40, -200));
    expect(a.x).toBeCloseTo(1 / MAP_SPAN, 9);
  });
});

describe('what the level casts into the map', () => {
  /**
   * A shadow narrower than this many texels is not drawn, it is sampled: where it climbs a parapet
   * it crosses the grid at an angle and comes out as a band of teeth (the pole of an antenna mast,
   * two texels thick, did exactly that). The thinnest things that do cast are tree trunks, at 3.4.
   */
  const NARROWEST_SHADOW_TEXELS = 3;

  it('leaves out everything too thin for a texel grid to draw', () => {
    const texel = MAP_SPAN / build(SUNS[0]!).sun.shadow.mapSize.x;
    const level = buildLevel();
    const casters = level.parts.filter((part) => part.shadow !== false);
    expect(casters.length).toBeGreaterThan(500);

    // A plate casts a wide shadow from some side, a pole from none: its shadow is never wider
    // than the second smallest of its three sizes.
    const tooThin = casters.filter((part) => [part.sx, part.sy, part.sz].sort((a, b) => a - b)[1]! < NARROWEST_SHADOW_TEXELS * texel);
    expect(tooThin.map((part) => `${part.mat} ${part.shape} ${part.sx} x ${part.sy} x ${part.sz} at ${part.x}, ${part.y}, ${part.z}`)).toEqual([]);
  });

  it('still lets a mast stand in a shadow of its own: the foot casts, the pole and the crossbars do not', () => {
    const kit = new LevelKit();
    antennaMast(kit, 0, 0, 0, 8);
    const casting = kit.parts.filter((part) => part.shadow !== false);
    expect(casting.map((part) => part.mat)).toEqual(['concrete']);
    expect(kit.parts.some((part) => part.shape === 'cylinder' && part.sy > 7)).toBe(true);
  });
});
