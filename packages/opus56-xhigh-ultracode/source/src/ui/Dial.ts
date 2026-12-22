import { element, svg } from './dom';

/** Radius of the window in SVG units; everything outside of it lies on the white page. */
const RIM = 100;
/** Half the size of the drawing: leaves room for ticks and section numbers around the rim. */
const EXTENT = 114;

const point = (turn: number, radius: number): string => {
  const angle = turn * Math.PI * 2;
  return `${(Math.sin(angle) * radius).toFixed(2)} ${(-Math.cos(angle) * radius).toFixed(2)}`;
};

/**
 * The clock face around the window through which the menus show the city. Both hands always stand at
 * twelve. Position and size come from the custom properties --cx, --cy and --r (see main.css).
 */
export class Dial {
  readonly root = element('div', 'dial');
  private readonly scale: Element;
  private readonly face: SVGElement;
  private readonly caption = element('p', 'dial-caption');

  constructor() {
    this.face = svg(
      `<svg viewBox="${-EXTENT} ${-EXTENT} ${EXTENT * 2} ${EXTENT * 2}" aria-hidden="true">
        <g/>
        <path class="dial-hand-minute" d="M0 -${RIM}V-54"/>
        <path class="dial-hand-hour" d="M0 -54V7"/>
      </svg>`,
    );
    this.scale = this.face.firstElementChild!;
    this.root.append(this.face, this.caption);
    this.showMinutes();
  }

  /** Middle of the part of the window that is on screen, as fractions of the view. */
  visibleCentre(): { x: number; y: number } {
    const box = this.face.getBoundingClientRect();
    const radius = (box.width / 2) * (RIM / EXTENT);
    const middle = (centre: number, size: number): number =>
      (Math.max(0, centre - radius) + Math.min(size, centre + radius)) / 2 / size;
    return {
      x: middle(box.left + box.width / 2, window.innerWidth),
      y: middle(box.top + box.height / 2, window.innerHeight),
    };
  }

  /** The line above twelve o'clock. */
  setCaption(...content: (Node | string)[]): void {
    this.caption.replaceChildren(...content);
  }

  /** Sixty minute marks. */
  showMinutes(): void {
    let marks = '';
    let hours = '';
    for (let i = 0; i < 60; i++) {
      const isHour = i % 5 === 0;
      const segment = `M${point(i / 60, RIM + 1.4)}L${point(i / 60, RIM + (isHour ? 4.6 : 3.2))}`;
      if (isHour) hours += segment;
      else marks += segment;
    }
    this.scale.innerHTML = `<path class="dial-minutes" d="${marks}"/><path class="dial-hours" d="${hours}"/>`;
  }

  /** One full turn is the whole run, divided into its sections. */
  showSections(durations: number[]): void {
    const total = durations.reduce((sum, duration) => sum + duration, 0);
    const gap = 0.0035;
    const radius = RIM + 2.6;
    let markup = '';
    let from = 0;
    durations.forEach((duration, i) => {
      const to = from + (total > 0 ? duration / total : 1 / durations.length);
      if (to - from > gap * 2) {
        const large = to - from - gap * 2 > 0.5 ? 1 : 0;
        const arc = `M${point(from + gap, radius)}A${radius} ${radius} 0 ${large} 1 ${point(to - gap, radius)}`;
        const [x, y] = point((from + to) / 2, RIM + 9.4).split(' ');
        markup += `<path class="dial-section" d="${arc}"/><text class="dial-number" x="${x}" y="${y}">${i + 1}</text>`;
      }
      from = to;
    });
    this.scale.innerHTML = markup;
  }
}
