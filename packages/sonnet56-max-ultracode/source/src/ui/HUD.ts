/** In-game overlay: crosshair, timer, section, checkpoint toasts, hints, prompts. */
import type { PlayerEvent } from '../game/events.ts';
import { formatTime } from '../game/Settings.ts';
import type { ActionPrompt, MoveState } from '../player/PlayerController.ts';
import { el, keyCap, richText } from './dom.ts';

export interface HudState {
  time: number;
  /** False until the first movement input. */
  running: boolean;
  /** Horizontal speed in m/s. */
  speed: number;
  /** 0..1 momentum bonus. */
  flow: number;
  state: MoveState;
  sectionName: string;
  checkpointIndex: number;
  checkpointCount: number;
  prompt: ActionPrompt;
  /** Contextual control hint for the current spot; key names in [brackets]. */
  hint: string | null;
  /** On a zipline: letting go here would come down on something. */
  dropSafe: boolean;
  best: number | null;
}

const PROMPT_LABELS: Record<Exclude<ActionPrompt, null>, string> = {
  vault: 'Vault',
  climb: 'Climb',
  zipline: 'Grab cable',
};

/** Shown while riding a cable, where the course itself has no hint zone. The drop is offered only when safe. */
const ZIPLINE_HINT = '[Space] leap off';
const ZIPLINE_DROP_HINT = '[Space] leap off  ·  [C] drop';

/** A hint stays at least this long, so one passed at a sprint can still be read. */
const HINT_SECONDS = 2.5;
/** How long after a vault or climb the hint stays away while the hands leave the view. */
const HANDS_SECONDS = 0.25;

const TOAST_SECONDS = 2.8;
const TAG_SECONDS = 1.1;
/** Fade to black on a fall, then back in on respawn (the game waits 0.6 s before respawning). */
const FADE_OUT_SECONDS = 0.3;
const FADE_IN_SECONDS = 0.45;
/** The shorter blink used when restarting without having fallen. */
const BLINK_SECONDS = 0.28;

/** Restart a CSS animation that is bound to a class. */
function replay(node: HTMLElement, className: string): void {
  node.classList.remove(className);
  void node.offsetWidth; // force a style flush so the animation starts again
  node.classList.add(className);
}

export class HUD {
  private readonly element: HTMLElement;
  /** Outside `element`: the finish flash has to outlive `hide()`. */
  private readonly flash: HTMLElement;

  private readonly fade: HTMLElement;
  private readonly fadeCaption: HTMLElement;
  private readonly vignette: HTMLElement;
  private readonly crosshair: HTMLElement;
  private readonly sectionCount: Text;
  private readonly sectionName: Text;
  private readonly ticks: HTMLElement;
  private readonly clock: HTMLElement;
  private readonly timeText: Text;
  private readonly clockNote: Text;
  private readonly toast: HTMLElement;
  private readonly toastEyebrow: Text;
  private readonly toastTitle: Text;
  private readonly toastTime: Text;
  private readonly toastSplit: Text;
  private readonly tag: HTMLElement;
  private readonly tagText: Text;
  private readonly prompt: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly flow: HTMLElement;
  private readonly flowFill: HTMLElement;

  // Last values written to the DOM, so update() only touches it when something changes.
  private lastCentis = -1;
  private lastBest: number | null = null;
  private lastIdle: boolean | null = null;
  private lastSection = '';
  private lastIndex = -1;
  private lastCount = -1;
  private lastPrompt: ActionPrompt = null;
  private lastHint: string | null = null;
  private lastFlow = -1;

  private fadeLevel = 0;
  private fadeTarget = 0;
  private fadeInRate = 1 / FADE_IN_SECONDS;
  private toastLeft = 0;
  private tagLeft = 0;
  private hintLeft = 0;
  private handsLeft = 0;
  private introPending = true;

  constructor(container: HTMLElement) {
    this.fadeCaption = el('p', 'hud-fade-caption', 'Back to the last checkpoint');
    this.fade = el('div', 'hud-fade', this.fadeCaption);
    this.vignette = el('div', 'hud-vignette');
    this.crosshair = el('div', 'hud-crosshair');

    this.sectionCount = document.createTextNode('');
    this.sectionName = document.createTextNode('');
    this.ticks = el('div', 'hud-ticks');
    const progress = el(
      'div',
      'hud-chip hud-progress',
      el('span', 'hud-eyebrow', this.sectionCount),
      el('strong', 'hud-section', this.sectionName),
      this.ticks,
    );

    this.timeText = document.createTextNode('00:00.00');
    this.clockNote = document.createTextNode('');
    this.clock = el('div', 'hud-chip hud-clock', el('span', 'hud-time', this.timeText), el('span', 'hud-note', this.clockNote));

    this.toastEyebrow = document.createTextNode('');
    this.toastTitle = document.createTextNode('');
    this.toastTime = document.createTextNode('');
    this.toastSplit = document.createTextNode('');
    this.toast = el(
      'div',
      'hud-toast',
      el('span', 'hud-toast-eyebrow', this.toastEyebrow),
      el('strong', 'hud-toast-title', this.toastTitle),
      el('span', 'hud-toast-meta', el('span', 'hud-toast-time', this.toastTime), el('span', 'hud-toast-split', this.toastSplit)),
    );
    this.toast.setAttribute('role', 'status');

    this.tagText = document.createTextNode('');
    this.tag = el('div', 'hud-tag', this.tagText);
    this.prompt = el('div', 'hud-chip hud-prompt');
    this.hint = el('div', 'hud-chip hud-hint');
    this.flowFill = el('i', 'hud-flow-fill');
    this.flow = el('div', 'hud-flow', el('div', 'hud-flow-track', this.flowFill), el('span', 'hud-flow-label', 'Momentum'));

    // Order is paint order: the fall fade covers the aiming aids but not the run's status.
    this.element = el(
      'div',
      'hud',
      this.vignette,
      this.crosshair,
      this.tag,
      this.prompt,
      this.hint,
      this.flow,
      this.fade,
      progress,
      this.clock,
      this.toast,
    );
    this.element.hidden = true;
    this.flash = el('div', 'hud-flash');
    this.flash.hidden = true;
    this.flash.addEventListener('animationend', (event) => {
      if (event.target === this.flash) this.flash.hidden = true;
    });
    container.append(this.element, this.flash);
    this.reset();
  }

  show(): void {
    this.element.hidden = false;
  }

  hide(): void {
    this.element.hidden = true;
  }

  /** Forget toasts, fades and animations (new run). */
  reset(): void {
    this.fadeLevel = 0;
    this.fadeTarget = 0;
    this.applyFade();
    this.toastLeft = 0;
    this.tagLeft = 0;
    this.toast.classList.remove('is-visible');
    this.tag.classList.remove('is-visible');
    this.vignette.classList.remove('is-hit');
    this.prompt.classList.remove('is-visible');
    this.clearHint();
    this.handsLeft = 0;
    this.hint.classList.remove('is-aside');
    this.crosshair.classList.remove('is-ready');
    this.flow.classList.remove('is-visible', 'is-full');
    this.flash.hidden = true;
    this.introPending = true;

    this.lastCentis = -1;
    this.lastBest = null;
    this.lastIdle = null;
    this.lastSection = '';
    this.lastIndex = -1;
    this.lastCount = -1;
    this.lastPrompt = null;
    this.lastFlow = -1;
  }

  /** Called every rendered frame while playing. */
  update(state: HudState, dt: number): void {
    this.updateClock(state);
    this.updateProgress(state);
    this.updatePrompt(state.prompt);
    this.updateHint(state, dt);
    this.updateFlow(state.flow);
    this.updateTimers(dt);

    if (this.introPending) {
      this.introPending = false;
      if (state.checkpointIndex === 0 && state.time < 0.5) this.showToast('New delivery', 'Reach the Beacon', 'Follow the vermilion', '');
    }
  }

  /** React to checkpoints, falls, respawns, landings and so on. */
  handleEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'checkpoint': {
        const total = Math.max(event.index, this.lastCount - 1);
        this.showToast(`Checkpoint ${event.index} of ${total}`, event.name, formatTime(event.time), `Split ${formatTime(event.split)}`);
        break;
      }
      case 'fall':
        this.fadeTarget = 1;
        this.fadeCaption.hidden = false;
        this.toastLeft = 0;
        this.toast.classList.remove('is-visible');
        break;
      case 'respawn': {
        this.clearHint();
        const fell = this.fadeTarget === 1;
        // A restart without a fall blinks to black first, then both cases fade back in.
        this.fadeCaption.hidden = !fell;
        this.fadeLevel = 1;
        this.fadeTarget = 0;
        this.fadeInRate = 1 / (fell ? FADE_IN_SECONDS : BLINK_SECONDS);
        this.applyFade();
        break;
      }
      case 'land':
        if (event.kind === 'roll') this.showTag('Roll');
        else if (event.kind === 'hard') {
          this.showTag('Hard landing');
          replay(this.vignette, 'is-hit');
        }
        break;
      case 'bonk':
        replay(this.vignette, 'is-hit');
        break;
      case 'finish':
        this.clearHint();
        this.flash.hidden = false;
        replay(this.flash, 'is-active');
        break;
      default:
        break;
    }
  }

  dispose(): void {
    this.element.remove();
    this.flash.remove();
  }

  // ---------------------------------------------------------------------------------------------

  private updateClock(state: HudState): void {
    const centis = Math.floor(state.time * 100);
    if (centis !== this.lastCentis) {
      this.lastCentis = centis;
      this.timeText.nodeValue = formatTime(state.time);
    }
    const idle = !state.running && state.time === 0;
    if (idle !== this.lastIdle || state.best !== this.lastBest) {
      this.lastIdle = idle;
      this.lastBest = state.best;
      this.clock.classList.toggle('is-idle', idle);
      this.clockNote.nodeValue = idle ? 'Starts when you move' : state.best === null ? '' : `Best ${formatTime(state.best)}`;
    }
  }

  private updateProgress(state: HudState): void {
    if (state.sectionName !== this.lastSection) {
      this.lastSection = state.sectionName;
      this.sectionName.nodeValue = state.sectionName;
    }
    const { checkpointIndex: index, checkpointCount: count } = state;
    if (count !== this.lastCount) {
      this.lastCount = count;
      this.lastIndex = -1;
      this.ticks.replaceChildren(...Array.from({ length: count }, () => el('i')));
    }
    if (index !== this.lastIndex) {
      this.lastIndex = index;
      this.sectionCount.nodeValue = `Section ${index + 1} of ${count}`;
      for (let i = 0; i < this.ticks.children.length; i++) {
        const tick = this.ticks.children[i];
        tick.classList.toggle('is-done', i < index);
        tick.classList.toggle('is-current', i === index);
      }
    }
  }

  private updatePrompt(prompt: ActionPrompt): void {
    if (prompt === this.lastPrompt) return;
    this.lastPrompt = prompt;
    if (prompt) this.prompt.replaceChildren(keyCap('E'), el('span', '', PROMPT_LABELS[prompt]));
    // On hide the old content stays put while it fades out.
    this.prompt.classList.toggle('is-visible', prompt !== null);
    this.crosshair.classList.toggle('is-ready', prompt !== null);
  }

  private updateHint(state: HudState, dt: number): void {
    // Hands reach through the bottom of the view during a vault or climb, right where the panel is.
    const handsIn = state.state === 'vault' || state.state === 'mantle';
    this.handsLeft = handsIn ? HANDS_SECONDS : Math.max(0, this.handsLeft - dt);
    const aside = this.handsLeft > 0;
    this.hint.classList.toggle('is-aside', aside);
    // Time spent out of the way does not count toward the hint's time on screen.
    if (!aside) this.hintLeft = Math.max(0, this.hintLeft - dt);
    // A climb answers the hint that asked for it, so it must not come back on top of the roof.
    if (state.state === 'mantle') this.hintLeft = 0;

    const riding = state.state === 'zipline';
    const hint = riding ? (state.dropSafe ? ZIPLINE_DROP_HINT : ZIPLINE_HINT) : state.hint;
    if (hint === this.lastHint) return;
    // A spot's hint outlasts the spot until it has had its time; a newer one replaces it at once.
    if (hint === null && this.hintLeft > 0) return;
    this.lastHint = hint;
    if (hint) this.hint.replaceChildren(...richText(hint));
    this.hint.classList.toggle('is-visible', hint !== null);
    // The riding hint belongs to the ride, so it leaves with it.
    this.hintLeft = hint && !riding ? HINT_SECONDS : 0;
  }

  private clearHint(): void {
    this.lastHint = null;
    this.hintLeft = 0;
    this.hint.classList.remove('is-visible');
  }

  private updateFlow(flow: number): void {
    const level = Math.round(Math.min(1, Math.max(0, flow)) * 100);
    if (level === this.lastFlow) return;
    this.lastFlow = level;
    this.flowFill.style.transform = `scaleX(${level / 100})`;
    this.flow.classList.toggle('is-visible', level > 4);
    this.flow.classList.toggle('is-full', level >= 100);
  }

  private updateTimers(dt: number): void {
    if (this.toastLeft > 0) {
      this.toastLeft -= dt;
      if (this.toastLeft <= 0) this.toast.classList.remove('is-visible');
    }
    if (this.tagLeft > 0) {
      this.tagLeft -= dt;
      if (this.tagLeft <= 0) this.tag.classList.remove('is-visible');
    }
    if (this.fadeLevel !== this.fadeTarget) {
      this.fadeLevel =
        this.fadeTarget > this.fadeLevel
          ? Math.min(this.fadeTarget, this.fadeLevel + dt / FADE_OUT_SECONDS)
          : Math.max(this.fadeTarget, this.fadeLevel - dt * this.fadeInRate);
      this.applyFade();
    }
  }

  private applyFade(): void {
    const level = this.fadeLevel;
    this.fade.hidden = level <= 0;
    this.fade.style.opacity = level.toFixed(3);
  }

  private showToast(eyebrow: string, title: string, time: string, split: string): void {
    this.toastEyebrow.nodeValue = eyebrow;
    this.toastTitle.nodeValue = title;
    this.toastTime.nodeValue = time;
    this.toastSplit.nodeValue = split;
    this.toastLeft = TOAST_SECONDS;
    replay(this.toast, 'is-visible');
  }

  private showTag(text: string): void {
    this.tagText.nodeValue = text;
    this.tagLeft = TAG_SECONDS;
    replay(this.tag, 'is-visible');
  }
}
