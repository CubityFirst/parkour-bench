import {
  ContextualPrompt,
  formatRunTime,
  ParkourAction,
  PlayerTelemetry,
  RunStats,
} from '../game/GameState';

/**
 * Clean, minimal Mirror's Edge-inspired in-game HUD:
 * crosshair, run timer, speed flow bar, section ticks, checkpoint toast, and contextual hints.
 */
export class HUD {
  private readonly root: HTMLDivElement;
  private readonly crosshair: HTMLDivElement;
  private readonly sectionLabel: HTMLDivElement;
  private readonly tickEls: HTMLDivElement[] = [];
  private readonly timerEl: HTMLDivElement;
  private readonly actionTagEl: HTMLSpanElement;
  private readonly speedFillEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly toastTitleEl: HTMLDivElement;
  private readonly promptEl: HTMLDivElement;
  private readonly promptKeyEl: HTMLSpanElement;
  private readonly promptTextEl: HTMLSpanElement;

  private toastTimer = 0;

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud-layer hidden';
    this.root.innerHTML = `
      <div class="hud-crosshair" id="hud-crosshair">
        <div class="hud-crosshair-ring"></div>
        <div class="hud-crosshair-dot"></div>
      </div>

      <div class="hud-top-left">
        <div class="hud-section-label" id="hud-section-label">SECTION 1 / 6</div>
        <div class="hud-progress-ticks" id="hud-progress-ticks"></div>
      </div>

      <div class="hud-top-right">
        <div class="hud-timer" id="hud-timer">00:00.00</div>
        <div class="hud-speed-row">
          <span class="hud-action-tag" id="hud-action-tag">READY</span>
          <div class="hud-speed-bar-track">
            <div class="hud-speed-bar-fill" id="hud-speed-fill"></div>
          </div>
        </div>
      </div>

      <div class="hud-checkpoint-toast" id="hud-checkpoint-toast">
        <div class="hud-toast-kicker">CHECKPOINT REACHED</div>
        <div class="hud-toast-title" id="hud-toast-title">SECTION 2</div>
      </div>

      <div class="hud-prompt" id="hud-prompt">
        <span class="hud-prompt-key" id="hud-prompt-key">E</span>
        <span class="hud-prompt-text" id="hud-prompt-text">Vault obstacle</span>
      </div>

      <div class="hud-bottom-left">
        <span><strong>R</strong> Checkpoint</span>
        <span><strong>ESC</strong> Pause</span>
      </div>
    `;

    container.appendChild(this.root);

    this.crosshair = this.root.querySelector('#hud-crosshair')!;
    this.sectionLabel = this.root.querySelector('#hud-section-label')!;
    this.timerEl = this.root.querySelector('#hud-timer')!;
    this.actionTagEl = this.root.querySelector('#hud-action-tag')!;
    this.speedFillEl = this.root.querySelector('#hud-speed-fill')!;
    this.toastEl = this.root.querySelector('#hud-checkpoint-toast')!;
    this.toastTitleEl = this.root.querySelector('#hud-toast-title')!;
    this.promptEl = this.root.querySelector('#hud-prompt')!;
    this.promptKeyEl = this.root.querySelector('#hud-prompt-key')!;
    this.promptTextEl = this.root.querySelector('#hud-prompt-text')!;

    const ticksRoot = this.root.querySelector('#hud-progress-ticks')!;
    for (let i = 0; i < 6; i++) {
      const tick = document.createElement('div');
      tick.className = 'hud-tick';
      ticksRoot.appendChild(tick);
      this.tickEls.push(tick);
    }
  }

  public setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  public showCheckpointBanner(title: string): void {
    this.toastTitleEl.textContent = title;
    this.toastEl.classList.add('visible');
    this.toastTimer = 2.6;
  }

  public update(
    stats: RunStats,
    telemetry: PlayerTelemetry,
    prompt: ContextualPrompt | null,
    dt: number
  ): void {
    this.timerEl.textContent = formatRunTime(stats.elapsedTime);
    this.sectionLabel.textContent = `SECTION ${stats.currentSection} / ${stats.totalSections}`;

    for (let i = 0; i < this.tickEls.length; i++) {
      const secNum = i + 1;
      const el = this.tickEls[i];
      el.classList.toggle('done', secNum < stats.currentSection);
      el.classList.toggle('current', secNum === stats.currentSection);
    }

    // Speed bar & crisp action readout
    const pct = Math.max(0, Math.min(100, (telemetry.horizontalSpeed / 12.2) * 100));
    this.speedFillEl.style.width = `${pct.toFixed(1)}%`;
    this.speedFillEl.classList.toggle('fast', telemetry.horizontalSpeed > 9.0 || telemetry.action === 'zipline');
    this.actionTagEl.textContent = this.formatActionLabel(telemetry.action);

    // Crosshair reactivity
    const interactive = telemetry.canVault || telemetry.canZipline;
    this.crosshair.classList.toggle('interactive', interactive);
    this.crosshair.classList.toggle(
      'flowing',
      !interactive && (telemetry.horizontalSpeed > 9.4 || telemetry.action === 'wallrun')
    );

    // Contextual control hint
    if (prompt) {
      this.promptKeyEl.textContent = prompt.key;
      this.promptTextEl.textContent = prompt.label;
      this.promptEl.classList.toggle('accent', Boolean(prompt.accent));
      this.promptEl.classList.add('visible');
    } else {
      this.promptEl.classList.remove('visible');
    }

    // Checkpoint toast countdown
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.remove('visible');
      }
    }
  }

  private formatActionLabel(action: ParkourAction): string {
    switch (action) {
      case 'wallrun':
        return 'WALL RUN';
      case 'slide':
        return 'SLIDE';
      case 'vault':
        return 'VAULT';
      case 'mantle':
        return 'MANTLE';
      case 'zipline':
        return 'ZIPLINE';
      case 'sprint':
        return 'SPRINT';
      case 'air':
        return 'AIRBORNE';
      case 'run':
        return 'RUN';
      default:
        return 'FLOW';
    }
  }

  public dispose(): void {
    this.root.remove();
  }
}
