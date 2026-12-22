import { Pattern, type Finish } from '../Kit';
import { COLOR } from '../palette';
import { STREET_Y } from '../Section';
import type { CourseLimits } from './CourseLimits';
import type { Mason } from './Mason';
import { around, overlaps, plot, type Plot } from './plot';
import { Random } from './random';
import { GRID } from './streets';
import { raiseTower, type TowerStyle } from './towers';

/**
 * The far skyline: groups of tall towers with open sky between them, standing in
 * a carpet of lower buildings that runs out into the haze.
 */

interface Cluster {
  x: number;
  z: number;
  /** Radius of the group. */
  reach: number;
  count: number;
  /** Height of its tallest towers above the start roof. */
  peak: number;
}

const CLUSTERS: readonly Cluster[] = [
  { x: -170, z: -1330, reach: 300, count: 17, peak: 250 },
  { x: 1240, z: -640, reach: 230, count: 12, peak: 200 },
  { x: 1500, z: -90, reach: 260, count: 13, peak: 215 },
  { x: -1080, z: -560, reach: 260, count: 13, peak: 210 },
  { x: -820, z: 620, reach: 240, count: 10, peak: 170 },
  { x: 260, z: 1020, reach: 280, count: 13, peak: 200 },
  { x: 1150, z: 700, reach: 220, count: 9, peak: 160 },
];

const REACH = 2600;
const STYLE: TowerStyle = { facades: { bands: 0.4, ribbon: 0.2, glass: 0.24, dark: 0.08, punched: 0.08 }, storey: 2 };

export function raiseSkyline(mason: Mason, limits: CourseLimits): void {
  const built: Plot[] = [GRID];
  for (const cluster of CLUSTERS) raiseCluster(mason, cluster, built);
  layCarpet(mason, limits, built);

  // Open ground out to where the haze has closed in.
  const far = REACH + 500;
  const { x0, x1, z0, z1 } = GRID;
  const field: Finish = { color: 0x7d8791 };
  for (const p of [plot(-far, far, -far, z0), plot(-far, far, z1, far), plot(-far, x0, z0, z1), plot(x1, far, z0, z1)]) {
    mason.deck(p, STREET_Y, field);
  }
}

function raiseCluster(mason: Mason, cluster: Cluster, built: Plot[]): void {
  const random = Random.at(cluster.x, cluster.z, 7);
  for (let i = 0, tries = 0; i < cluster.count && tries < cluster.count * 12; tries++) {
    // Tallest in the middle, dropping away towards the edges.
    const out = Math.sqrt((i + 0.5) / cluster.count);
    const angle = i * 2.39996 + random.range(-0.4, 0.4);
    const x = cluster.x + Math.cos(angle) * out * cluster.reach;
    const z = cluster.z + Math.sin(angle) * out * cluster.reach;
    const site = around(x, z, random.range(34, 58), random.range(34, 58));
    if (built.some((other) => overlaps(site, other, 8))) continue;
    built.push(site);
    const top = cluster.peak * (1 - 0.72 * out) * random.range(0.8, 1.08) + 20;
    raiseTower(mason, site, top, random, STYLE);
    i++;
  }
}

/** Ordinary buildings between the grid and the horizon. */
function layCarpet(mason: Mason, limits: CourseLimits, built: readonly Plot[]): void {
  const centre = { x: (limits.extent.x0 + limits.extent.x1) / 2, z: (limits.extent.z0 + limits.extent.z1) / 2 };
  const finishes: Finish[] = [COLOR.white, COLOR.chalk, 0xd3dde6, COLOR.mist].map((color, i) => ({
    color, pattern: Pattern.ribbon, a: 6, b: 6.4, seed: i,
  }));
  for (let ring = 780; ring < REACH; ring *= 1.13) {
    const pitch = ring * 0.075 + 36;
    const count = Math.floor((Math.PI * 2 * ring) / pitch);
    for (let i = 0; i < count; i++) {
      const angle = ((i + 0.5) / count) * Math.PI * 2;
      const random = Random.at(ring, i, 11);
      const distance = ring * random.range(0.96, 1.08);
      const site = around(
        centre.x + Math.cos(angle) * distance, centre.z + Math.sin(angle) * distance,
        pitch * random.range(0.55, 0.85), pitch * random.range(0.5, 0.8),
      );
      if (built.some((other) => overlaps(site, other, 4))) continue;
      const wanted = random.chance(0.14) ? random.range(8, 46) : random.range(-52, 4);
      const roof = Math.min(wanted, limits.ceiling(site));
      mason.block(site, STREET_Y, roof, random.pick(finishes), { color: COLOR.white });
    }
  }
}
