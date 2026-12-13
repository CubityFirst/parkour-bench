/**
 * Street surface geometry: one quad per street segment, one per intersection and (near the playable
 * area) zebra crossings at the ends of every segment. Nothing overlaps, so there is no z-fighting between
 * road pieces; the whole mesh floats 0 m above the ground plane and wins against it through
 * polygonOffset (see CityMaterials.road).
 *
 * UV atlas layout (see CityMaterials.drawRoadAtlas):
 *   u 0.00-0.50  street cross-section (u across the street, v along it, repeats every ROAD_TILE m)
 *   u 0.50-0.75  zebra crossing (u along the crossing depth, v across the street, repeats every ZEBRA_PERIOD m)
 *   u 0.75-1.00  plain asphalt (intersections)
 */
import { GeoBuffer } from './cityGeometry';
import type { CityPlan, Rect } from './cityPlan';
import { rectDist } from './cityPlan';

export const ROAD_TILE = 24;
export const ZEBRA_PERIOD = 1.6;
export const ZEBRA_DEPTH = 3.2;
/** Crossings are only generated this close (plan distance) to the playable bounds. */
const CROSSWALK_RANGE = 1300;

export function buildRoadGeometry(plan: CityPlan): GeoBuffer {
  const buf = new GeoBuffer();
  const { xRoads, zRoads, bounds } = plan;

  // intersections
  for (const xr of xRoads) {
    for (const zr of zRoads) {
      const x0 = xr.c - xr.w / 2, x1 = xr.c + xr.w / 2, z0 = zr.c - zr.w / 2, z1 = zr.c + zr.w / 2;
      buf.uvs(0.8, 0, 0.8, 0.2, 0.95, 0.2, 0.95, 0).roof(x0, z0, x1, z1, 0, 1, 1, 1);
    }
  }

  // N-S streets (constant x) between consecutive E-W streets
  for (const xr of xRoads) {
    const x0 = xr.c - xr.w / 2, x1 = xr.c + xr.w / 2;
    for (let j = 0; j + 1 < zRoads.length; j++) {
      const z0 = zRoads[j]!.c + zRoads[j]!.w / 2, z1 = zRoads[j + 1]!.c - zRoads[j + 1]!.w / 2;
      const len = z1 - z0;
      if (len < 1) continue;
      const seg: Rect = { x0, x1, z0, z1 };
      const cross = len > 14 && rectDist(seg, bounds) < CROSSWALK_RANGE;
      const b0 = cross ? z0 + ZEBRA_DEPTH : z0;
      const b1 = cross ? z1 - ZEBRA_DEPTH : z1;
      const lv = (b1 - b0) / ROAD_TILE;
      buf.uvs(0, 0, 0, lv, 0.5, lv, 0.5, 0).roof(x0, b0, x1, b1, 0, 1, 1, 1);
      if (cross) {
        const zv = xr.w / ZEBRA_PERIOD;
        buf.uvs(0.5, 0, 0.75, 0, 0.75, zv, 0.5, zv).roof(x0, z0, x1, z0 + ZEBRA_DEPTH, 0, 1, 1, 1);
        buf.uvs(0.5, 0, 0.75, 0, 0.75, zv, 0.5, zv).roof(x0, z1 - ZEBRA_DEPTH, x1, z1, 0, 1, 1, 1);
      }
    }
  }

  // E-W streets (constant z) between consecutive N-S streets
  for (const zr of zRoads) {
    const z0 = zr.c - zr.w / 2, z1 = zr.c + zr.w / 2;
    for (let i = 0; i + 1 < xRoads.length; i++) {
      const x0 = xRoads[i]!.c + xRoads[i]!.w / 2, x1 = xRoads[i + 1]!.c - xRoads[i + 1]!.w / 2;
      const len = x1 - x0;
      if (len < 1) continue;
      const seg: Rect = { x0, x1, z0, z1 };
      const cross = len > 14 && rectDist(seg, bounds) < CROSSWALK_RANGE;
      const b0 = cross ? x0 + ZEBRA_DEPTH : x0;
      const b1 = cross ? x1 - ZEBRA_DEPTH : x1;
      const lv = (b1 - b0) / ROAD_TILE;
      buf.uvs(0, 0, 0.5, 0, 0.5, lv, 0, lv).roof(b0, z0, b1, z1, 0, 1, 1, 1);
      if (cross) {
        const zv = zr.w / ZEBRA_PERIOD;
        buf.uvs(0.5, 0, 0.5, zv, 0.75, zv, 0.75, 0).roof(x0, z0, x0 + ZEBRA_DEPTH, z1, 0, 1, 1, 1);
        buf.uvs(0.5, 0, 0.5, zv, 0.75, zv, 0.75, 0).roof(x1 - ZEBRA_DEPTH, z0, x1, z1, 0, 1, 1, 1);
      }
    }
  }
  return buf;
}
