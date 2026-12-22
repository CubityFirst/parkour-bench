import { COLOR } from '../palette';
import { STREET_Y } from '../Section';
import { chooseLook, type FacadeKind } from './facades';
import type { Mason } from './Mason';
import { depthOf, inset, middleX, middleZ, plot, widthOf, type Plot } from './plot';
import type { Random } from './random';

/** The outline a tower cuts against the sky, which is all that can be told apart from far away. */
type Shape = 'slab' | 'stepped' | 'slant' | 'round' | 'twin' | 'portal';

const SHAPES: Readonly<Record<Shape, number>> = { slab: 0.24, stepped: 0.28, slant: 0.16, round: 0.12, twin: 0.1, portal: 0.1 };

export interface TowerStyle {
  facades: Readonly<Partial<Record<FacadeKind, number>>>;
  /** Stretches the windows of towers too far away to count floors on. */
  storey: number;
  /** Height its walls start from. */
  from?: number;
}

/** Raises a tower that fills `site` and ends at height `top`, give or take a crown or an aerial. */
export function raiseTower(mason: Mason, site: Plot, top: number, random: Random, style: TowerStyle): void {
  const look = chooseLook(random.weighted(style.facades), random, style.storey);
  const shape = random.weighted(SHAPES);
  const { kit } = mason;
  const x = middleX(site);
  const z = middleZ(site);
  const w = widthOf(site);
  const d = depthOf(site);
  const from = style.from ?? STREET_Y;
  const rise = top - from;

  switch (shape) {
    case 'round': {
      const radius = Math.min(w, d) / 2;
      kit.cylinder(x, z, radius, from, top, look.facade, { sides: 20, cap: false });
      kit.cylinder(x, z, radius * 0.72, top, top + rise * 0.06, look.trim, { sides: 16, cap: false });
      break;
    }
    case 'slant': {
      const low = top - rise * random.range(0.1, 0.22);
      mason.walls(site, from, low, look.facade);
      const yaw = random.pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]);
      const [across, along] = yaw === 0 || yaw === Math.PI ? [w, d] : [d, w];
      kit.ramp({ x, z, w: across, d: along, y0: low, y1: top, yaw }, low + 0.5, { side: look.facade, top: look.trim });
      break;
    }
    case 'stepped': {
      let part = site;
      let foot = from;
      for (const share of [0.62, 0.84, 1]) {
        const head = from + rise * share;
        mason.block(part, foot, head, look.facade, look.trim);
        foot = head;
        part = inset(part, w * 0.13, d * 0.13);
      }
      if (random.chance(0.6)) kit.beam([x, top, z], [x, top + rise * 0.2, z], 0.02 * w, { color: COLOR.mist }, 5);
      break;
    }
    case 'twin': {
      const half = w * 0.38;
      mason.block({ ...site, x1: site.x0 + half }, from, top, look.facade, look.trim);
      mason.block({ ...site, x0: site.x1 - half }, from, top - rise * 0.07, look.facade, look.trim);
      mason.block(plot(site.x0 + half, site.x1 - half, z - d * 0.2, z + d * 0.2), top - rise * 0.4, top - rise * 0.34, look.trim);
      break;
    }
    case 'portal': {
      const leg = w * 0.28;
      const lintel = top - rise * 0.14;
      mason.walls({ ...site, x1: site.x0 + leg }, from, lintel, look.facade);
      mason.walls({ ...site, x0: site.x1 - leg }, from, lintel, look.facade);
      mason.block(site, lintel, top, look.facade, look.trim);
      break;
    }
    case 'slab': {
      mason.block(site, from, top, look.facade, look.trim);
      mason.block(inset(site, w * 0.16, d * 0.16), top, top + rise * 0.035, look.trim);
    }
  }
}
