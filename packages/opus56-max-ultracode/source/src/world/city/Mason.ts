import type { Finish, Kit } from '../Kit';
import { fitBays } from '../Section';
import { depthOf, inset, widthOf, type Plot } from './plot';

/** Where the runner's eyes can be. */
export interface Viewers extends Plot {
  /** Nothing is ever seen from higher up than this. */
  top: number;
}

/**
 * Builds upright walls and flat roofs for the city. The city is only ever seen
 * from the course, so faces that point away from all of it are left out, which
 * saves about a third of the geometry.
 */
export class Mason {
  constructor(readonly kit: Kit, readonly viewers: Viewers) {}

  /** Wall facing west (-x). */
  west(x: number, z0: number, z1: number, y0: number, y1: number, finish: Finish): void {
    if (this.viewers.x0 >= x) return;
    this.kit.face([[x, y1, z0], [x, y0, z0], [x, y0, z1], [x, y1, z1]], [z1 - z0, y1 - y0], fitBays(finish, z1 - z0));
  }

  /** Wall facing east (+x). */
  east(x: number, z0: number, z1: number, y0: number, y1: number, finish: Finish): void {
    if (this.viewers.x1 <= x) return;
    this.kit.face([[x, y1, z1], [x, y0, z1], [x, y0, z0], [x, y1, z0]], [z1 - z0, y1 - y0], fitBays(finish, z1 - z0));
  }

  /** Wall facing north (-z). */
  north(z: number, x0: number, x1: number, y0: number, y1: number, finish: Finish): void {
    if (this.viewers.z0 >= z) return;
    this.kit.face([[x1, y1, z], [x1, y0, z], [x0, y0, z], [x0, y1, z]], [x1 - x0, y1 - y0], fitBays(finish, x1 - x0));
  }

  /** Wall facing south (+z). */
  south(z: number, x0: number, x1: number, y0: number, y1: number, finish: Finish): void {
    if (this.viewers.z1 <= z) return;
    this.kit.face([[x0, y1, z], [x0, y0, z], [x1, y0, z], [x1, y1, z]], [x1 - x0, y1 - y0], fitBays(finish, x1 - x0));
  }

  /** Four outer walls. */
  walls(p: Plot, y0: number, y1: number, finish: Finish): void {
    this.west(p.x0, p.z0, p.z1, y0, y1, finish);
    this.east(p.x1, p.z0, p.z1, y0, y1, finish);
    this.north(p.z0, p.x0, p.x1, y0, y1, finish);
    this.south(p.z1, p.x0, p.x1, y0, y1, finish);
  }

  /** A level surface facing up. */
  deck(p: Plot, y: number, finish: Finish): void {
    if (y >= this.viewers.top) return;
    this.kit.face(
      [[p.x0, y, p.z0], [p.x0, y, p.z1], [p.x1, y, p.z1], [p.x1, y, p.z0]], [widthOf(p), depthOf(p)], finish,
    );
  }

  /** A plain box standing on something. */
  block(p: Plot, y0: number, y1: number, side: Finish, top: Finish = side): void {
    this.walls(p, y0, y1, side);
    this.deck(p, y1, top);
  }

  /** A band round the top of a building that stands up above its roof: fascia outside, upstand inside. */
  rim(p: Plot, y0: number, roof: number, y1: number, thickness: number, outside: Finish, inside: Finish, cap: Finish): void {
    this.walls(p, y0, y1, outside);
    if (y1 >= this.viewers.top) return;
    const i = inset(p, thickness);
    // Seen from within, the walls face the other way round.
    this.east(i.x0, i.z0, i.z1, roof, y1, inside);
    this.west(i.x1, i.z0, i.z1, roof, y1, inside);
    this.south(i.z0, i.x0, i.x1, roof, y1, inside);
    this.north(i.z1, i.x0, i.x1, roof, y1, inside);
    const { kit } = this;
    kit.face([[p.x0, y1, p.z0], [p.x0, y1, p.z1], [i.x0, y1, i.z1], [i.x0, y1, i.z0]], [thickness, depthOf(p)], cap);
    kit.face([[i.x1, y1, i.z0], [i.x1, y1, i.z1], [p.x1, y1, p.z1], [p.x1, y1, p.z0]], [thickness, depthOf(p)], cap);
    kit.face([[p.x0, y1, p.z0], [i.x0, y1, i.z0], [i.x1, y1, i.z0], [p.x1, y1, p.z0]], [widthOf(p), thickness], cap);
    kit.face([[i.x0, y1, i.z1], [p.x0, y1, p.z1], [p.x1, y1, p.z1], [i.x1, y1, i.z1]], [widthOf(p), thickness], cap);
  }
}
