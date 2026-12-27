import { formatTime, ParkourAction } from '../game/GameState';

export interface HudUpdateData {
  visible: boolean;
  elapsedTime: number;
  speedMs: number;
  checkpointIndex: number;
  totalCheckpoints: number;
  action: ParkourAction;
  vaultPrompt: boolean;
  ziplinePrompt: boolean;
  contextualHint: string | null;
  reducedMotion: boolean;
}

export class HUD {
  private readonly root: HTMLElement;
  private readonly container: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly checkpointEl: HTMLElement;
  private readonly speedFillEl: HTMLElement;
  private readonly speedTextEl: HTMLElement;
  private readonly crosshairEl: HTMLElement;
  private readonly actionPromptEl: HTMLElement;
  private readonly hintEl: HTMLElement;
  private readonly bannerEl: HTMLElement;
  private readonly bannerTitleEl: HTMLElement;
  private readonly bannerSubEl: HTMLElement;
  private readonly speedLinesEl: HTMLElement | null;

  private bannerTimer = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.speedLinesEl = document.getElementById('speed-lines');

    this.container = document.createElement('div');
    this.container.className = 'hud hidden';
    this.container.innerHTML = `
      <div class="hud-top-right">
        <div class="hud-timer" id="hud-timer">00:00.00</div>
        <div class="hud-meta-row">
          <span class="hud-cp" id="hud-cp">CP 0 / 5</span>
          <span class="hud-speed-val" id="hud-speed-val">0 KM/H</span>
        </div>
        <div class="hud-flow-bar">
          <div class="hud-flow-fill" id="hud-flow-fill"></div>
        </div>
      </div>

      <div class="hud-banner" id="hud-banner" aria-live="polite">
        <div class="hud-banner-tag">CHECKPOINT REACHED</div>
        <div class="hud-banner-title" id="hud-banner-title"></div>
        <div class="hud-banner-sub" id="hud-banner-sub"></div>
      </div>

      <div class="hud-crosshair" id="hud-crosshair">
        <span class="crosshair-dot"></span>
      </div>

      <div class="hud-bottom">
        <div class="hud-action-pill hidden" id="hud-action-pill"></div>
        <div class="hud-hint hidden" id="hud-hint"></div>
      </div>
    `;

    this.root.appendChild(this.container);
    this.timerEl = this.container.querySelector('#hud-timer')!;
    this.checkpointEl = this.container.querySelector('#hud-cp')!;
    this.speedFillEl = this.container.querySelector('#hud-flow-fill')!;
    this.speedTextEl = this.container.querySelector('#hud-speed-val')!;
    this.crosshairEl = this.container.querySelector('#hud-crosshair')!;
    this.actionPromptEl = this.container.querySelector('#hud-action-pill')!;
    this.hintEl = this.container.querySelector('#hud-hint')!;
    this.bannerEl = this.container.querySelector('#hud-banner')!;
    this.bannerTitleEl = this.container.querySelector('#hud-banner-title')!;
    this.bannerSubEl = this.container.querySelector('#hud-banner-sub')!;
  }

  public showCheckpointBanner(index: number, name: string, splitTime: number): void {
    this.bannerTitleEl.textContent = `${String(index).padStart(2, '0')} — ${name}`;
    this.bannerSubEl.textContent = `SPLIT ${formatTime(splitTime)}`;
    this.bannerEl.classList.add('visible');
    this.bannerTimer = 2.6;
  }

  public hideBanner(): void {
    this.bannerEl.classList.remove('visible');
    this.bannerTimer = 0;
  }

  public update(data: HudUpdateData, dt: number): void {
    this.container.classList.toggle('hidden', !data.visible);

    if (!data.visible) {
      if (this.speedLinesEl) this.speedLinesEl.style.opacity = '0';
      return;
    }

    this.timerEl.textContent = formatTime(data.elapsedTime);
    this.checkpointEl.textContent = `CP ${data.checkpointIndex} / ${data.totalCheckpoints}`;

    const kmh = Math.round(data.speedMs * 3.6);
    this.speedTextEl.textContent = `${kmh} KM/H`;
    const flowPct = Math.max(0, Math.min(100, (data.speedMs / 13.5) * 100));
    this.speedFillEl.style.width = `${flowPct.toFixed(1)}%`;

    // Crosshair interactive accent when vault or zipline is reachable
    const interactive = data.vaultPrompt || data.ziplinePrompt;
    this.crosshairEl.classList.toggle('interactive', interactive);

    // Dynamic action pill
    let pillText = '';
    if (data.action === 'zipline') {
      pillText = 'ZIPLINE  •  SPACE TO DISMOUNT';
    } else if (data.action === 'wallrun-left' || data.action === 'wallrun-right') {
      pillText = 'WALL RUN  •  SPACE TO KICK OFF';
    } else if (data.vaultPrompt) {
      pillText = '[E] VAULT';
    } else if (data.ziplinePrompt) {
      pillText = 'JUMP / [E] ZIPLINE';
    }

    if (pillText) {
      this.actionPromptEl.textContent = pillText;
      this.actionPromptEl.classList.remove('hidden');
    } else {
      this.actionPromptEl.classList.add('hidden');
    }

    // Contextual route hint
    if (data.contextualHint) {
      this.hintEl.textContent = data.contextualHint;
      this.hintEl.classList.remove('hidden');
    } else {
      this.hintEl.classList.add('hidden');
    }

    // Banner fade timer
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) {
        this.bannerEl.classList.remove('visible');
      }
    }

    // Subtle speed-lines vignette at peak flow or zipline speed
    if (this.speedLinesEl) {
      if (data.reducedMotion) {
        this.speedLinesEl.style.opacity = '0';
      } else {
        const lineAlpha =
          data.action === 'zipline'
            ? 0.55
            : Math.max(0, Math.min(0.45, (data.speedMs - 10.2) / 5.0));
        this.speedLinesEl.style.opacity = lineAlpha.toFixed(2);
      }
    }
  }

  public dispose(): void {
    this.container.remove();
  }
}
