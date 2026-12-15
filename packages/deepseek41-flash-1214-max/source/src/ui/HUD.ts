import { CHECKPOINTS, SECTIONS, type SectionDef } from '../world/LevelData';
import { formatTime } from '../game/GameState';
import type { MotionState } from '../player/PlayerController';

export type HudMotionState = MotionState;

/**
 * Minimal white / charcoal / red HUD: objective, run timer, checkpoint pips,
 * crosshair, speed + move-state readout, contextual hints, banners and fade.
 */
export class HUD {
  private readonly root: HTMLElement;

  private readonly objectiveKicker: HTMLElement;
  private readonly objectiveTitle: HTMLElement;
  private readonly timer: HTMLElement;
  private readonly cpCount: HTMLElement;
  private readonly cpPips: HTMLElement[];
  private readonly crosshair: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly hintText: HTMLElement;
  private readonly flowMeter: HTMLElement;
  private readonly flowState: HTMLElement;
  private readonly flowSpeed: HTMLElement;
  private readonly flowFill: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly toastKicker: HTMLElement;
  private readonly toastTitle: HTMLElement;
  private readonly banner: HTMLElement;
  private readonly bannerKicker: HTMLElement;
  private readonly bannerTitle: HTMLElement;
  private readonly bannerTagline: HTMLElement;
  private readonly fade: HTMLElement;
  private readonly fadeText: HTMLElement;

  private lastTimerText = '';
  private lastHint: string | null = null;
  private lastSection = -1;
  private lastSpeedText = '';
  private lastFlowState = '';
  private lastCrosshairState = '';
  private bannerTimer: number | null = null;
  private toastTimer: number | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    const total = CHECKPOINTS.length;
    const pips = Array.from({ length: total }, (_, i) => `<div class="cp-pip" data-index="${i}"><span></span></div>`).join('');

    root.innerHTML = `
      <div class="hud-layer">
        <div class="hud-vignette"></div>
        <div class="hud-top">
          <div class="objective-card">
            <span class="objective-accent"></span>
            <div class="objective-copy">
              <span class="objective-kicker" data-el="obj-kicker">SECTION 01 / 06</span>
              <span class="objective-title" data-el="obj-title">FIRST STEPS</span>
            </div>
          </div>
          <div class="timer-wrap">
            <div class="timer-pill"><span class="timer-dot"></span><span class="timer" data-el="timer">00:00.000</span></div>
            <div class="timer-label">RUN TIME</div>
          </div>
          <div class="cp-card">
            <div class="cp-head"><span>CHECKPOINTS</span><span class="cp-count" data-el="cp-count">0 / ${total}</span></div>
            <div class="cp-track" data-el="cp-track">${pips}</div>
          </div>
        </div>

        <div class="hud-crosshair" data-el="crosshair">
          <span class="ch-dot"></span>
          <span class="ch-tick ch-t"></span>
          <span class="ch-tick ch-r"></span>
          <span class="ch-tick ch-b"></span>
          <span class="ch-tick ch-l"></span>
        </div>

        <div class="hud-toast" data-el="toast" role="status">
          <span class="toast-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.4 4.4L19 7.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>
          </span>
          <div class="toast-copy">
            <span class="toast-kicker" data-el="toast-kicker">CHECKPOINT 1 / ${total}</span>
            <span class="toast-title" data-el="toast-title">CHECKPOINT SAVED</span>
          </div>
        </div>

        <div class="hud-banner" data-el="banner" aria-hidden="true">
          <div class="banner-kicker" data-el="banner-kicker">SECTION 01</div>
          <div class="banner-title" data-el="banner-title">FIRST STEPS</div>
          <div class="banner-tagline" data-el="banner-tagline"></div>
        </div>

        <div class="hud-bottom">
          <div class="flow-meter" data-el="flow">
            <div class="flow-head">
              <span class="flow-state" data-el="flow-state">READY</span>
              <span class="flow-speed"><span data-el="flow-speed">0.0</span><small>M/S</small></span>
            </div>
            <div class="flow-bar"><div class="flow-fill" data-el="flow-fill"></div></div>
          </div>
          <div class="hint is-hidden" data-el="hint">
            <span class="hint-tag">TIP</span>
            <span class="hint-text" data-el="hint-text"></span>
          </div>
          <div class="hud-mini-keys">R&nbsp; CHECKPOINT&nbsp;&nbsp;·&nbsp;&nbsp;ESC&nbsp; PAUSE</div>
        </div>

        <div class="hud-fade" data-el="fade">
          <div class="fade-mark">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M39 24a15 15 0 1 1-4.4-10.6M39 8v10H29" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square"/></svg>
          </div>
          <div class="fade-text" data-el="fade-text">RESPAWNING AT CHECKPOINT</div>
        </div>
      </div>
    `;

    const el = <T extends HTMLElement>(name: string): T => {
      const found = root.querySelector<T>(`[data-el="${name}"]`);
      if (!found) throw new Error(`HUD element not found: ${name}`);
      return found;
    };

    this.objectiveKicker = el('obj-kicker');
    this.objectiveTitle = el('obj-title');
    this.timer = el('timer');
    this.cpCount = el('cp-count');
    this.cpPips = Array.from(root.querySelectorAll<HTMLElement>('.cp-pip'));
    this.crosshair = el('crosshair');
    this.hint = el('hint');
    this.hintText = el('hint-text');
    this.flowMeter = el('flow');
    this.flowState = el('flow-state');
    this.flowSpeed = el('flow-speed');
    this.flowFill = el('flow-fill');
    this.toast = el('toast');
    this.toastKicker = el('toast-kicker');
    this.toastTitle = el('toast-title');
    this.banner = el('banner');
    this.bannerKicker = el('banner-kicker');
    this.bannerTitle = el('banner-title');
    this.bannerTagline = el('banner-tagline');
    this.fade = el('fade');
    this.fadeText = el('fade-text');

    this.setSection(SECTIONS[0]);
  }

  show(): void {
    this.root.classList.add('hud--visible');
  }

  hide(): void {
    this.root.classList.remove('hud--visible');
    this.setHint(null);
    this.setFade(false);
  }

  resetTransient(): void {
    if (this.bannerTimer !== null) window.clearTimeout(this.bannerTimer);
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.banner.classList.remove('is-visible');
    this.toast.classList.remove('is-visible');
    this.setFade(false);
    this.fade.classList.remove('is-visible');
    this.lastTimerText = '';
    this.lastHint = null;
    this.lastSection = -1;
    this.lastFlowState = '';
    this.lastSpeedText = '';
    this.lastCrosshairState = '';
    this.timer.textContent = formatTime(0);
    this.setHint(null);
  }

  setSection(section: SectionDef): void {
    if (this.lastSection === section.number) return;
    this.lastSection = section.number;
    this.objectiveKicker.textContent = `SECTION ${String(section.number).padStart(2, '0')} / 06`;
    this.objectiveTitle.textContent = section.name;
  }

  setTimer(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.lastTimerText) {
      this.lastTimerText = text;
      this.timer.textContent = text;
    }
  }

  setCheckpointProgress(passed: number, pulseIndex = -1): void {
    const total = this.cpPips.length;
    this.cpCount.textContent = `${passed} / ${total}`;
    this.cpPips.forEach((pip, i) => {
      pip.classList.toggle('is-done', i < passed);
      pip.classList.toggle('is-next', i === passed);
      pip.classList.remove('is-pulse');
    });
    if (pulseIndex >= 0 && pulseIndex < total) {
      const pip = this.cpPips[pulseIndex];
      void pip.offsetWidth;
      pip.classList.add('is-pulse');
    }
  }

  setHint(text: string | null): void {
    if (text === this.lastHint) return;
    this.lastHint = text;
    if (text) {
      this.hintText.textContent = text;
      this.hint.classList.remove('is-hidden');
    } else {
      this.hint.classList.add('is-hidden');
    }
  }

  setMovement(speed: number, state: MotionState, grounded: boolean): void {
    let label = 'READY';
    if (state === 'sliding') label = 'SLIDE';
    else if (state === 'wallrun') label = 'WALL RUN';
    else if (state === 'vault') label = 'VAULT';
    else if (state === 'mantle') label = 'MANTLE';
    else if (!grounded) label = speed > 11 ? 'FLIGHT' : 'AIRBORNE';
    else if (speed > 8.8) label = 'SPRINT';
    else if (speed > 1.0) label = 'RUN';

    if (label !== this.lastFlowState) {
      this.lastFlowState = label;
      this.flowState.textContent = label;
      this.flowState.dataset.mode = label.toLowerCase().replace(' ', '-');
    }
    const speedText = speed.toFixed(1);
    if (speedText !== this.lastSpeedText) {
      this.lastSpeedText = speedText;
      this.flowSpeed.textContent = speedText;
    }
    const ratio = Math.max(0, Math.min(1, speed / 12.4));
    this.flowFill.style.transform = `scaleX(${ratio.toFixed(3)})`;
    this.flowMeter.classList.toggle('is-hot', speed > 9.4);
    this.flowMeter.classList.toggle('is-special', state !== 'normal');

    const crossState = state === 'normal' ? (grounded ? '' : 'air') : state;
    if (crossState !== this.lastCrosshairState) {
      this.lastCrosshairState = crossState;
      this.crosshair.dataset.state = crossState;
    }
  }

  bumpCheckpoint(crosshair = false): void {
    this.crosshair.classList.remove('is-bump');
    if (!crosshair) return;
    void this.crosshair.offsetWidth;
    this.crosshair.classList.add('is-bump');
  }

  showToast(kicker: string, title: string, duration = 2600): void {
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastKicker.textContent = kicker;
    this.toastTitle.textContent = title;
    this.toast.classList.remove('is-visible');
    void this.toast.offsetWidth;
    this.toast.classList.add('is-visible');
    this.toastTimer = window.setTimeout(() => {
      this.toast.classList.remove('is-visible');
      this.toastTimer = null;
    }, duration);
  }

  showBanner(kicker: string, title: string, tagline: string, duration = 2100): void {
    if (this.bannerTimer !== null) window.clearTimeout(this.bannerTimer);
    this.bannerKicker.textContent = kicker;
    this.bannerTitle.textContent = title;
    this.bannerTagline.textContent = tagline;
    this.banner.classList.remove('is-visible');
    void this.banner.offsetWidth;
    this.banner.classList.add('is-visible');
    this.bannerTimer = window.setTimeout(() => {
      this.banner.classList.remove('is-visible');
      this.bannerTimer = null;
    }, duration);
  }

  setFade(active: boolean, text = 'RESPAWNING AT CHECKPOINT'): void {
    if (active) {
      this.fadeText.textContent = text;
      this.fade.classList.add('is-visible');
    } else {
      this.fade.classList.remove('is-visible');
    }
  }
}
