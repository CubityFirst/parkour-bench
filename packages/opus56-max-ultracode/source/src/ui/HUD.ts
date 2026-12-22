import type { ActionPrompt } from '../player/PlayerController';
import { formatTime } from '../game/GameState';
import { drawing, element, line } from './dom';
import { keyCaps } from './keyCaps';
import { timeGap } from './timeGap';

export interface HintView {
  keys: readonly string[];
  text: string;
}

const PROMPTS = { vault: 'Vault', zipline: 'Grab' } as const;
/** How long a checkpoint notice stays, in milliseconds, including its way in and out. */
const NOTICE_TIME = 2600;
/** The momentum pennant flies red above the first value and goes back to ink below the second. */
const FULL = 0.995;
const NOT_FULL = 0.96;
/** Speed in m/s that holds the momentum pennant out straight. Below it the cloth droops, in this many steps. */
const STIFF_BREEZE = 6;
const WIND_STEPS = 12;

/** The in-run overlay: clock, crosshair, momentum, hints and checkpoint notices. */
export class HUD {
  private readonly root = element('div', 'hud');
  private readonly clock = element('div', 'clock pointed');
  private readonly momentum = element('div', 'momentum');
  private readonly momentumFlag = drawing('<svg class="momentum-flag" viewBox="0 0 28 17"><path class="momentum-cloth" d="M0 0 28 8.5 0 17"/></svg>');
  private readonly prompt = element('div', 'plate prompt');
  private readonly hint = element('div', 'plate hint');
  private readonly checkpoint = element('div', 'checkpoint pointed');

  private shownTime = '';
  private shownMomentum = -1;
  private shownWind = -1;
  private full = false;
  private shownPrompt: ActionPrompt = null;
  private shownHint: HintView | null = null;

  constructor(parent: HTMLElement) {
    this.clock.setAttribute('role', 'timer');
    this.clock.setAttribute('aria-label', 'Run time');
    this.momentum.setAttribute('aria-hidden', 'true');
    this.hint.setAttribute('role', 'status');
    this.checkpoint.setAttribute('role', 'status');
    this.momentum.append(element('div', 'momentum-line'), this.momentumFlag);
    this.root.append(
      element('div', 'instruments', this.clock, this.momentum),
      element('div', 'crosshair'), this.prompt, this.hint, this.checkpoint,
    );
    parent.append(this.root);
    this.reset();
    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
  }

  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text === this.shownTime) return;
    if (text.length !== this.shownTime.length) {
      // Every figure gets a slot of the same width, so the clock never jitters, whatever the font.
      this.clock.replaceChildren(...[...text].map((character) => (
        element('span', /\d/.test(character) ? 'line figure' : 'line', character)
      )));
    } else {
      for (let i = 0; i < text.length; i++) {
        if (text[i] !== this.shownTime[i]) this.clock.children[i]!.firstChild!.nodeValue = text[i]!;
      }
    }
    this.shownTime = text;
  }

  /** Momentum runs from 0 to 1, raises top speed, and is how high the small pennant flies. Speed fills the cloth. */
  setMomentum(momentum: number, speed: number): void {
    const { style } = this.momentumFlag;
    // A thousandth of the scale is a fraction of a pixel.
    if (Math.abs(momentum - this.shownMomentum) >= 0.001) {
      this.shownMomentum = momentum;
      style.setProperty('--raised', momentum.toFixed(3));
      const full = momentum >= (this.full ? NOT_FULL : FULL);
      if (full !== this.full) {
        this.full = full;
        this.momentum.classList.toggle('is-full', full);
      }
    }
    const wind = Math.round(Math.min(1, speed / STIFF_BREEZE) * WIND_STEPS) / WIND_STEPS;
    if (wind !== this.shownWind) {
      this.shownWind = wind;
      style.setProperty('--wind', wind.toFixed(3));
    }
  }

  setHint(hint: HintView | null): void {
    if (sameHint(hint, this.shownHint)) return;
    this.shownHint = hint;
    this.hint.classList.toggle('is-shown', hint !== null);
    if (!hint) return;
    const { keys, text } = hint;
    this.hint.replaceChildren(...(keys.length ? [keyCaps(keys)] : []), line(text.charAt(0).toUpperCase() + text.slice(1)));
  }

  /** The move that pressing E would make right now. */
  setPrompt(prompt: ActionPrompt): void {
    if (prompt === this.shownPrompt) return;
    this.shownPrompt = prompt;
    this.prompt.classList.toggle('is-shown', prompt !== null);
    if (prompt) this.prompt.replaceChildren(keyCaps(['E']), line(PROMPTS[prompt]));
  }

  showCheckpoint(name: string, index: number, total: number, delta: number | null): void {
    this.clearCheckpoint();
    this.checkpoint.replaceChildren(
      element('span', 'checkpoint-count', line(element('span', 'unseen', 'Checkpoint '), `${index}/${total}`)),
      element('strong', 'line', name), ...(delta === null ? [] : [timeGap(delta)]),
    );
    const away = { opacity: 0, transform: 'translateY(var(--drift))' };
    const here = { opacity: 1, transform: 'none' };
    this.checkpoint.animate(
      [{ ...away, easing: 'ease-out' }, { ...here, offset: 0.07 }, { ...here, offset: 0.92, easing: 'ease-in' }, away],
      NOTICE_TIME,
    );
  }

  /**
   * Shows everything at once, behind the loading screen. Browsers take a tenth of a second to draw it for the
   * first time, and otherwise that would be in the first moment of a run.
   */
  rehearse(): void {
    this.setVisible(true);
    this.root.setAttribute('aria-hidden', 'true');
    this.setHint({ keys: ['SHIFT', 'SPACE'], text: 'sprint' });
    this.setPrompt('vault');
    this.showCheckpoint('Start', 0, 0, 1);
  }

  /** Clears everything left over from the previous run. */
  reset(): void {
    this.root.removeAttribute('aria-hidden');
    this.clearCheckpoint();
    this.setHint(null);
    this.setPrompt(null);
    this.setTime(0);
    this.setMomentum(0, 0);
  }

  private clearCheckpoint(): void {
    for (const animation of this.checkpoint.getAnimations()) animation.cancel();
  }
}

function sameHint(a: HintView | null, b: HintView | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.text === b.text && a.keys.length === b.keys.length && a.keys.every((key, i) => key === b.keys[i]);
}
