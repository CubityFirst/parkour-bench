import type { Vector3 } from 'three';
import { clamp } from '../core/math.ts';
import { svg } from './dom.ts';

const WIDTH = 480;
const HEIGHT = 74;
/** Half the gap drawn between two roofs. */
const GAP = 3.5;
/** Smaller differences in height are slopes on one and the same roof. */
const SMALLEST_STEP = 0.55;
/** A drop larger than this is the cable, which is a slope rather than a step. */
const CABLE_DROP = 10;

/**
 * The course seen from the side: every red dash is a roof at its own height,
 * and the long slope is the cable. Serves as the game's mark and as the
 * loading bar.
 */
export class RouteProfile {
  readonly element: SVGSVGElement;
  private readonly line: SVGPathElement;

  constructor(route: readonly Vector3[], { track = false }: { track?: boolean } = {}) {
    const path = profilePath(route);
    this.line = svg('path', { d: path, class: 'profile-line' });
    this.element = svg('svg', { viewBox: `0 -3 ${WIDTH} ${HEIGHT + 6}`, class: 'profile', 'aria-hidden': 'true' });
    if (track) this.element.append(svg('path', { d: path, class: 'profile-track' }));
    this.element.append(this.line);
  }

  /** Draws the line from the start up to a share of its width. */
  setProgress(share: number): void {
    this.line.style.clipPath = `inset(-10px ${((1 - clamp(share, 0, 1)) * 100).toFixed(1)}% -10px 0)`;
  }
}

function profilePath(route: readonly Vector3[]): string {
  // Small steps are drawn larger than life, or the cable would flatten them.
  const levels = [0];
  const distances = [0];
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1] as Vector3;
    const b = route[i] as Vector3;
    distances.push((distances[i - 1] as number) + Math.hypot(b.x - a.x, b.z - a.z));
    levels.push((levels[i - 1] as number) + Math.sign(a.y - b.y) * Math.abs(a.y - b.y) ** 0.62);
  }
  const total = distances.at(-1) as number;
  const top = Math.min(...levels);
  const bottom = Math.max(...levels);
  const x = (i: number): number => ((distances[i] as number) / total) * WIDTH;
  const y = (i: number): number => (((levels[i] as number) - top) / (bottom - top)) * HEIGHT;

  let path = `M0 ${y(0).toFixed(1)}`;
  for (let i = 1; i < route.length; i++) {
    const drop = Math.abs((route[i] as Vector3).y - (route[i - 1] as Vector3).y);
    if (drop > SMALLEST_STEP && drop < CABLE_DROP) {
      const middle = (x(i - 1) + x(i)) / 2;
      path += `H${(middle - GAP).toFixed(1)}M${(middle + GAP).toFixed(1)} ${y(i).toFixed(1)}`;
    }
    path += `L${x(i).toFixed(1)} ${y(i).toFixed(1)}`;
  }
  return path;
}
