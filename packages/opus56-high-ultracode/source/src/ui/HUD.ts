import { el, keyCaps } from './dom.ts';
import { formatDelta, formatTime, toKilometresPerHour } from './format.ts';
import { createOutlinedGlyph } from './Pictograms.ts';

export interface HudFrame {
  time: number;
  /** Metres per second. */
  speed: number;
  maxSpeed: number;
  /** 0..1 along the route. */
  progress: number;
  checkpoint: number;
  checkpointCount: number;
}

export type ActionPrompt = 'none' | 'vault' | 'climb' | 'wall' | 'zip';

/** Marks around the crosshair on a 64 unit grid; the centre stays free for the dot. */
const PROMPT_PATHS: Record<Exclude<ActionPrompt, 'none'>, string> = {
  vault: 'M18 22L32 9L46 22M18 56V44H46V56',
  climb: 'M8 16V5H56V16M20 24L32 13L44 24',
  wall: 'M10 12V52M54 12V52',
  zip: 'M4 6L60 18M32 12V22M23 22H41',
};

const NOTICE_SECONDS = 3.2;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export class HUD {
  private readonly fade = el('div', 'hud-fade');
  private readonly hud = el('div', 'hud');
  private readonly clock = new ClockFace();
  private readonly checkpoint = el('span', 'timing__checkpoint');
  private readonly progress = el('span', 'timing__progress');
  private readonly speedValue = el('span', 'speed__value', '0');
  private readonly speedBar = el('span', 'speed__fill');
  private readonly crosshair = el('div', 'crosshair', el('span', 'crosshair__dot'));
  private readonly notice = el('div', 'notice');
  private readonly hint = el('div', 'hint');

  private shownCheckpoint = '';
  private shownProgress = -1;
  private shownSpeed = 0;
  private shownSpeedFill = -1;
  private shownFade = 0;
  private shownHint = '';
  private noticeTimer = 0;

  constructor(root: HTMLElement) {
    for (const [name, path] of Object.entries(PROMPT_PATHS)) {
      this.crosshair.append(createOutlinedGlyph(path, `prompt prompt--${name}`));
    }
    this.notice.role = 'status';
    this.hud.append(
      this.crosshair,
      el('div', 'timing', this.checkpoint, this.clock.element, el('span', 'timing__track', this.progress)),
      el('div', 'speed', this.speedValue, el('span', 'speed__unit', 'km/h'), el('span', 'speed__bar', this.speedBar)),
      this.notice,
      this.hint,
    );
    this.hud.hidden = true;
    root.append(this.fade, this.hud);
    this.reset();
  }

  setVisible(on: boolean): void {
    this.hud.hidden = !on;
  }

  /** Called every frame. Each value is compared with what is on screen before the DOM is touched. */
  update(frame: HudFrame): void {
    this.clock.set(frame.time);

    const checkpoint = `${frame.checkpoint}/${frame.checkpointCount}`;
    if (checkpoint !== this.shownCheckpoint) {
      this.shownCheckpoint = checkpoint;
      this.checkpoint.textContent = checkpoint;
    }

    const progress = Math.round(clamp01(frame.progress) * 400) / 400;
    if (progress !== this.shownProgress) {
      this.shownProgress = progress;
      this.progress.style.transform = `scaleX(${progress})`;
    }

    const speed = toKilometresPerHour(frame.speed);
    if (speed !== this.shownSpeed) {
      this.shownSpeed = speed;
      this.speedValue.textContent = String(speed);
    }

    const speedFill = frame.maxSpeed > 0 ? Math.round(clamp01(frame.speed / frame.maxSpeed) * 100) / 100 : 0;
    if (speedFill !== this.shownSpeedFill) {
      this.shownSpeedFill = speedFill;
      this.speedBar.style.transform = `scaleX(${speedFill})`;
    }
  }

  notifyCheckpoint(name: string, time: number, delta: number | null): void {
    const parts = [
      el('span', 'notice__label', 'Checkpoint'),
      el('span', 'notice__name', name),
      el('span', 'notice__time', formatTime(time)),
    ];
    if (delta !== null) parts.push(el('span', delta < 0 ? 'notice__delta notice__delta--ahead' : 'notice__delta', formatDelta(delta)));
    // A fresh element restarts the entrance even if the previous notice is still up.
    this.notice.replaceChildren(el('div', 'notice__plate', ...parts));
    window.clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => this.notice.replaceChildren(), NOTICE_SECONDS * 1000);
  }

  setHint(hint: { keys: string[]; text: string } | null): void {
    const signature = hint ? `${hint.keys.join('+')}|${hint.text}` : '';
    if (signature === this.shownHint) return;
    this.shownHint = signature;
    this.hint.replaceChildren();
    if (hint) this.hint.append(el('div', 'hint__plate', keyCaps(hint.keys), el('span', '', hint.text)));
  }

  setPrompt(state: ActionPrompt): void {
    if (this.crosshair.dataset.prompt !== state) this.crosshair.dataset.prompt = state;
  }

  setFade(amount: number): void {
    const opacity = Math.round(clamp01(amount) * 100) / 100;
    if (opacity === this.shownFade) return;
    this.shownFade = opacity;
    this.fade.style.opacity = String(opacity);
  }

  reset(): void {
    window.clearTimeout(this.noticeTimer);
    this.notice.replaceChildren();
    this.setHint(null);
    this.setPrompt('none');
    this.setFade(0);
    this.clock.set(0);
  }
}

/**
 * One fixed-width cell per character, so the digits never jitter in any font and
 * a frame usually changes a single text node.
 */
class ClockFace {
  readonly element = el('span', 'clock');
  private cells: Text[] = [];
  private shown = '';

  set(time: number): void {
    const text = formatTime(time);
    if (text === this.shown) return;
    if (text.length !== this.shown.length) this.rebuild(text);
    for (let i = 0; i < text.length; i++) {
      if (text[i] !== this.shown[i]) this.cells[i].data = text[i];
    }
    this.shown = text;
  }

  private rebuild(text: string): void {
    this.shown = '';
    this.cells = [...text].map(() => document.createTextNode(''));
    const isMark = (character: string) => character === ':' || character === '.';
    this.element.replaceChildren(...this.cells.map((cell, i) => el('span', isMark(text[i]) ? 'clock__mark' : 'clock__digit', cell)));
  }
}
