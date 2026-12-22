/**
 * In-game overlay: clock, route progress, checkpoint splits, speed, prompts, hints and the
 * screen effects. `update` runs every frame, so every DOM write is guarded by a cached value.
 */
import { createRandom, damp, smoothstep } from '../core/math.ts';
import type { MoveMode } from '../player/types.ts';
import { formatDelta, formatTime } from './format.ts';
import type { HudFrame, HudView } from './types.ts';

/** Upper-case words in hint copy that are drawn as key caps. */
const KEY_WORDS = /\b(WASD|SHIFT|SPACE|CTRL|C|E|W|R)\b/;
/** "E  VAULT": a key, at least two spaces, then what it does. */
const PROMPT_PARTS = /^(\S+)\s{2,}(.+)$/;
/** Horizontal speed (m/s) where the streaks start to show, and where they are at full strength. */
const STREAKS_FROM = 9;
const STREAKS_FULL = 15;
const TOAST_MS = 3200;

/** Moves that rename the momentum bar while they last. */
const MOVE_LABELS: Partial<Record<MoveMode, string>> = { slide: 'Slide', wallrun: 'Wall run', zip: 'Cable' };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderKeys(target: HTMLElement, text: string): void {
  // Splitting on a capture group puts the key names at the odd indices.
  target.replaceChildren(...text.split(KEY_WORDS).map((part, i) => (i % 2 === 1 ? el('kbd', 'cap', part) : part)));
}

/**
 * Speed streaks are painted once and only faded and jittered afterwards, so they cost
 * nothing but compositing. Nothing is drawn near the centre of the screen.
 */
function paintStreaks(canvas: HTMLCanvasElement, seed: number): void {
  canvas.width = 960;
  canvas.height = 540;
  const g = canvas.getContext('2d');
  if (!g) return;
  const random = createRandom(seed);
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  for (let i = 0; i < 100; i++) {
    const angle = random() * Math.PI * 2;
    // Radius 1 touches the middle of each screen edge, about 1.41 reaches the corners.
    const inner = 0.74 + random() * 0.38;
    const outer = inner + 0.14 + random() * 0.34;
    const dx = Math.cos(angle) * cx;
    const dy = Math.sin(angle) * cy;
    const length = Math.hypot(dx, dy);
    const half = 0.5 + random() * 1.9;
    const sx = (-dy / length) * half;
    const sy = (dx / length) * half;
    const alpha = 0.3 + random() * 0.55;
    g.fillStyle = random() < 0.72 ? `rgba(255,255,255,${alpha})` : `rgba(24,52,92,${alpha * 0.45})`;
    g.beginPath();
    g.moveTo(cx + dx * inner, cy + dy * inner);
    g.lineTo(cx + dx * outer + sx, cy + dy * outer + sy);
    g.lineTo(cx + dx * outer - sx, cy + dy * outer - sy);
    g.closePath();
    g.fill();
  }
}

export class HUD implements HudView {
  private readonly root: HTMLElement;
  private readonly layer = el('div', 'hud');

  private readonly streaks = el('div', 'hud-lines');
  private readonly vignette = el('div', 'hud-vignette');
  private readonly flash = el('div', 'hud-flash');

  private readonly timer = el('div', 'hud-timer is-idle');
  private readonly timeText = el('span', 'hud-time', formatTime(0));
  private readonly pips = el('div', 'hud-pips');

  private readonly toast = el('div', 'hud-toast');
  private readonly toastName = el('div', 'toast-name');
  private readonly toastTime = el('span', 'toast-time');
  private readonly toastDelta = el('span', 'delta');

  private readonly prompt = el('div', 'hud-prompt');
  private readonly hintLayers = [el('p', 'hud-hint-text'), el('p', 'hud-hint-text')];

  private readonly speedText = el('span', 'speed-value', '0');
  private readonly flowFill = el('div', 'flow-fill');
  private readonly flowLabel = el('div', 'flow-label', 'Flow');

  // What is currently on screen; null or -1 forces the next write.
  private shownTime: string | null = null;
  private shownIdle: boolean | null = null;
  private shownSpeed = -1;
  private shownFlow = -1;
  private shownFlowLabel = 'Flow';
  private shownPrompt: string | null = null;
  private shownHint: string | null = null;
  private pipCount = 0;
  private shownCheckpoint = -1;
  private shownStreaks = -1;
  private hintIndex = 0;
  private intensity = 0;
  private toastAnimation: Animation | null = null;

  constructor(root: HTMLElement) {
    this.root = root;

    for (const seed of [7, 41]) {
      const canvas = el('canvas', 'hud-streak');
      paintStreaks(canvas, seed);
      this.streaks.append(canvas);
    }

    const top = el('div', 'hud-top');
    this.timer.append(this.timeText);
    top.append(this.timer, this.pips);

    const toastRow = el('div', 'toast-row');
    toastRow.append(this.toastTime, this.toastDelta);
    this.toast.append(el('div', 'toast-kicker', 'Checkpoint'), this.toastName, toastRow);
    this.toast.setAttribute('role', 'status');

    const hint = el('div', 'hud-hint');
    hint.append(...this.hintLayers);

    const speed = el('div', 'hud-speed');
    const speedRow = el('div', 'speed-row');
    speedRow.append(this.speedText, el('span', 'speed-unit', 'km/h'));
    const flow = el('div', 'flow');
    flow.append(this.flowFill);
    speed.append(speedRow, flow, this.flowLabel);

    this.layer.append(
      this.streaks,
      this.vignette,
      top,
      this.toast,
      el('div', 'hud-crosshair'),
      this.prompt,
      hint,
      speed,
      this.flash,
    );
    root.append(this.layer);
  }

  setVisible(visible: boolean): void {
    this.layer.classList.toggle('is-hidden', !visible);
  }

  update(frame: HudFrame, dt: number): void {
    const time = formatTime(frame.time);
    if (time !== this.shownTime) {
      this.timeText.textContent = time;
      this.shownTime = time;
    }
    // Dim only before the start: after the line the clock stops but the time should stay bright.
    const idle = !frame.running && frame.time === 0;
    if (idle !== this.shownIdle) {
      this.timer.classList.toggle('is-idle', idle);
      this.shownIdle = idle;
    }

    const speed = Math.round(frame.speed * 3.6);
    if (speed !== this.shownSpeed) {
      this.speedText.textContent = String(speed);
      this.shownSpeed = speed;
    }
    const flow = Math.round(Math.min(1, Math.max(0, frame.flow)) * 100);
    if (flow !== this.shownFlow) {
      this.flowFill.style.transform = `scaleX(${flow / 100})`;
      this.flowLabel.classList.toggle('is-full', flow >= 100);
      this.shownFlow = flow;
    }
    const label = MOVE_LABELS[frame.mode] ?? 'Flow';
    if (label !== this.shownFlowLabel) {
      this.flowLabel.textContent = label;
      this.shownFlowLabel = label;
    }

    if (frame.prompt !== this.shownPrompt) this.showPrompt(frame.prompt);
    if (frame.hint !== this.shownHint) this.showHint(frame.hint);

    if (frame.checkpointCount !== this.pipCount) this.buildPips(frame.checkpointCount);
    if (frame.checkpoint !== this.shownCheckpoint) this.markPips(frame.checkpoint);

    const target = smoothstep((frame.speed - STREAKS_FROM) / (STREAKS_FULL - STREAKS_FROM));
    this.intensity = damp(this.intensity, target, 6, dt);
    this.applyIntensity();
  }

  checkpoint(name: string, time: number, delta: number | null): void {
    this.toastName.textContent = name;
    this.toastTime.textContent = formatTime(time);
    this.toastDelta.hidden = delta === null;
    if (delta !== null) {
      // Colour is never the only cue: the sign and the word say the same thing.
      const state = Math.abs(delta) < 0.005 ? 'even' : delta < 0 ? 'ahead' : 'behind';
      this.toastDelta.className = `delta is-${state}`;
      this.toastDelta.textContent = `${formatDelta(delta)} ${state}`;
    }

    const still = this.root.classList.contains('reduced-motion');
    const at = (y: number): string => `translate(-50%, ${still ? 0 : y}em)`;
    this.toastAnimation?.cancel();
    this.toastAnimation = this.toast.animate(
      [
        { opacity: 0, transform: at(-0.9), easing: 'cubic-bezier(0.2, 0.7, 0.1, 1)' },
        { opacity: 1, transform: at(0), offset: 0.08 },
        { opacity: 1, transform: at(0), offset: 0.86 },
        { opacity: 0, transform: at(-0.5) },
      ],
      { duration: TOAST_MS },
    );
  }

  respawnFlash(reason: 'fall' | 'manual'): void {
    const fall = reason === 'fall';
    this.flash.dataset.reason = reason;
    for (const animation of this.flash.getAnimations()) animation.cancel();
    this.flash.animate([{ opacity: fall ? 1 : 0.8 }, { opacity: fall ? 1 : 0.8, offset: 0.12 }, { opacity: 0 }], {
      duration: fall ? 700 : 380,
      easing: 'ease-out',
    });
    this.intensity = 0;
    this.applyIntensity();
  }

  /** Forget the previous run. A respawn flash already in progress is left to finish. */
  reset(): void {
    this.toastAnimation?.cancel();
    this.toastAnimation = null;
    this.showPrompt(null);
    this.showHint(null);
    this.intensity = 0;
    this.applyIntensity();
    this.shownTime = null;
    this.shownIdle = null;
    this.shownSpeed = -1;
    this.shownFlow = -1;
    this.shownCheckpoint = -1;
  }

  private showPrompt(text: string | null): void {
    this.shownPrompt = text;
    this.layer.classList.toggle('has-prompt', text !== null);
    // The old text stays in place while the box fades out.
    if (text === null) return;
    // Several actions may share the line: "SPACE  JUMP OFF  ·  C  DROP".
    this.prompt.replaceChildren(
      ...text.split('·').flatMap((action) => {
        const parts = PROMPT_PARTS.exec(action.trim());
        return parts
          ? [el('kbd', 'cap', parts[1]), el('span', 'prompt-label', parts[2])]
          : [el('span', 'prompt-label', action.trim())];
      }),
    );
  }

  /** Cross-fade: the new line comes in on the idle layer while the old one leaves. */
  private showHint(text: string | null): void {
    this.shownHint = text;
    this.hintLayers[this.hintIndex].classList.remove('is-on');
    if (text === null) return;
    this.hintIndex = 1 - this.hintIndex;
    const layer = this.hintLayers[this.hintIndex];
    renderKeys(layer, text);
    layer.classList.add('is-on');
  }

  private buildPips(count: number): void {
    this.pips.replaceChildren(...Array.from({ length: count }, () => el('span', 'pip')));
    this.pipCount = count;
    this.shownCheckpoint = -1;
  }

  /** One pip per stretch of the route: finished ones are red, the current one is lit. */
  private markPips(checkpoint: number): void {
    Array.from(this.pips.children).forEach((pip, i) => {
      pip.classList.toggle('is-done', i < checkpoint);
      pip.classList.toggle('is-current', i === checkpoint);
    });
    this.shownCheckpoint = checkpoint;
  }

  private applyIntensity(): void {
    const level = Math.round(this.intensity * 40) / 40;
    if (level === this.shownStreaks) return;
    this.shownStreaks = level;
    this.streaks.style.opacity = String(level * 0.85);
    this.streaks.classList.toggle('is-on', level > 0);
    this.vignette.style.opacity = String(level);
  }
}
