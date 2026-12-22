import { formatDelta, formatTime } from '../game/GameState';
import type { RunRecord, Settings } from '../game/GameState';

export type MenuScreen = 'main' | 'controls' | 'pause' | 'finish';

export interface MenuCallbacks {
  start(): void;
  resume(): void;
  restartCheckpoint(): void;
  restartRun(): void;
  quit(): void;
  settingsChanged(settings: Settings): void;
  uiSound(): void;
}

export interface FinishSummary {
  time: number;
  previousBest: number | null;
  newBest: boolean;
  respawns: number;
  topSpeed: number;
}

const SETTINGS_HTML = `
  <div class="settings">
    <label>Mouse sensitivity</label>
    <input type="range" data-setting="sensitivity" min="0.2" max="3" step="0.05" aria-label="Mouse sensitivity" />
    <output data-output="sensitivity"></output>

    <span class="settings-name">Camera motion</span>
    <div class="segmented" role="group" aria-label="Camera motion">
      <button type="button" data-motion="full">Full</button>
      <button type="button" data-motion="reduced">Reduced</button>
    </div>

    <label>Field of view</label>
    <input type="range" data-setting="fov" min="65" max="100" step="1" aria-label="Field of view" />
    <output data-output="fov"></output>

    <label>Volume</label>
    <input type="range" data-setting="volume" min="0" max="1" step="0.05" aria-label="Volume" />
    <output data-output="volume"></output>
  </div>`;

const CONTROLS: ReadonlyArray<[string[], string]> = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['MOUSE'], 'Look around'],
  [['SHIFT'], 'Sprint'],
  [['SPACE'], 'Jump. Hold longer to jump higher'],
  [['CTRL', 'C'], 'Slide while running'],
  [['E'], 'Vault low obstacles, climb ledges'],
  [['R'], 'Restart from the last checkpoint'],
  [['ESC'], 'Pause and release the mouse'],
];

/**
 * Title screen, controls, pause and finish screens. Plain HTML over the
 * canvas. The same settings block appears on the title and pause screens and
 * both copies stay in sync.
 */
export class Menu {
  private readonly screens = new Map<MenuScreen, HTMLElement>();
  private current: MenuScreen | null = null;
  private returnTo: MenuScreen = 'main';

  constructor(
    private readonly root: HTMLElement,
    private readonly settings: Settings,
    private readonly callbacks: MenuCallbacks,
  ) {
    const rows = CONTROLS.map(
      ([keys, text]) => `<tr><td>${keys.map((k) => `<kbd>${k}</kbd>`).join('')}</td><td>${text}</td></tr>`,
    ).join('');

    root.innerHTML = `
      <section class="screen screen-main" data-screen="main" aria-label="Title">
        <div class="main-column">
          <div class="brand-kicker">ROOFTOP RUN / SECTOR 01</div>
          <h1 class="brand-title">LOFT<span>LINE</span></h1>
          <p class="brand-tag">One clean line across the roofs of a city that stands in the mist. Sprint, slide, vault and run the walls. Stay off the ground: there isn't any.</p>
          <nav class="menu-list">
            <button type="button" class="btn btn-primary" data-action="start">Start run <kbd>ENTER</kbd></button>
            <button type="button" class="btn" data-action="controls">Controls</button>
          </nav>
          ${SETTINGS_HTML}
          <div class="best-line">Best run <b data-best>-:--.--</b></div>
        </div>
      </section>

      <section class="screen screen-card" data-screen="controls" aria-label="Controls">
        <div class="card card-wide">
          <div class="card-kicker">HOW TO RUN</div>
          <h2 class="card-title">Controls</h2>
          <table class="controls-table"><tbody>${rows}</tbody></table>
          <ul class="tips">
            <li>Magenta marks the way: edges to jump from, walls to run, things to vault or slide under.</li>
            <li>Wall run: sprint alongside a wall, jump, and keep holding <b>W</b>. Jump again to leap off it.</li>
            <li>Jump at a ledge that is too high and you grab it and pull yourself up.</li>
            <li>Speed builds while your run is unbroken. Slide out of a long drop to keep it.</li>
          </ul>
          <nav class="menu-list">
            <button type="button" class="btn btn-primary" data-action="back">Back</button>
          </nav>
        </div>
      </section>

      <section class="screen screen-card" data-screen="pause" aria-label="Paused">
        <div class="card">
          <div class="card-kicker">RUN ON HOLD</div>
          <h2 class="card-title">Paused</h2>
          <p class="notice" data-notice></p>
          <nav class="menu-list">
            <button type="button" class="btn btn-primary" data-action="resume">Resume</button>
            <button type="button" class="btn" data-action="restart-checkpoint">Restart from checkpoint</button>
            <button type="button" class="btn" data-action="restart-run">Restart run</button>
            <button type="button" class="btn" data-action="controls">Controls</button>
            <button type="button" class="btn" data-action="quit">Quit to title</button>
          </nav>
          ${SETTINGS_HTML}
        </div>
      </section>

      <section class="screen screen-card" data-screen="finish" aria-label="Level complete">
        <div class="card">
          <div class="card-kicker">SECTOR 01 CLEARED</div>
          <h2 class="card-title">LEVEL COMPLETE</h2>
          <div class="result-time" data-result-time>0:00.00</div>
          <div class="result-tag" data-result-tag hidden>NEW BEST</div>
          <div class="result-grid">
            <div><span>Best</span><b data-result-best>-</b></div>
            <div><span>Difference</span><b data-result-delta>-</b></div>
            <div><span>Respawns</span><b data-result-respawns>0</b></div>
          </div>
          <nav class="menu-list">
            <button type="button" class="btn btn-primary" data-action="restart-run">Restart <kbd>ENTER</kbd></button>
            <button type="button" class="btn" data-action="quit">Back to title</button>
          </nav>
        </div>
      </section>`;

    root.querySelectorAll<HTMLElement>('[data-screen]').forEach((s) => {
      this.screens.set(s.dataset.screen as MenuScreen, s);
    });

    root.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action],[data-motion]');
      if (!target) return;
      this.callbacks.uiSound();
      if (target.dataset.motion) {
        this.settings.reducedMotion = target.dataset.motion === 'reduced';
        this.syncSettings();
        this.callbacks.settingsChanged(this.settings);
        return;
      }
      this.act(target.dataset.action ?? '');
    });

    root.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement;
      const key = input.dataset.setting;
      if (!key) return;
      const value = Number(input.value);
      if (key === 'sensitivity') this.settings.sensitivity = value;
      else if (key === 'fov') this.settings.fov = value;
      else if (key === 'volume') this.settings.volume = value;
      this.syncSettings();
      this.callbacks.settingsChanged(this.settings);
    });

    this.syncSettings();
  }

  get visible(): boolean {
    return this.current !== null;
  }

  get screen(): MenuScreen | null {
    return this.current;
  }

  show(screen: MenuScreen): void {
    if (screen === 'controls' && this.current && this.current !== 'controls') this.returnTo = this.current;
    this.current = screen;
    this.root.classList.add('is-open');
    for (const [name, element] of this.screens) element.classList.toggle('is-active', name === screen);
    const active = this.screens.get(screen);
    active?.scrollTo(0, 0);
    // Put keyboard focus on the main action so Enter does the obvious thing.
    active?.querySelector<HTMLElement>('.btn-primary')?.focus({ preventScroll: true });
  }

  hide(): void {
    this.current = null;
    this.root.classList.remove('is-open');
    for (const element of this.screens.values()) element.classList.remove('is-active');
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  setBest(record: RunRecord | null): void {
    const text = record ? formatTime(record.time) : '-:--.--';
    this.root.querySelectorAll<HTMLElement>('[data-best]').forEach((n) => {
      n.textContent = text;
    });
  }

  /** Short message on the pause screen, e.g. when the browser refuses mouse capture. */
  setNotice(text: string): void {
    this.root.querySelectorAll<HTMLElement>('[data-notice]').forEach((n) => {
      n.textContent = text;
    });
  }

  setFinish(summary: FinishSummary): void {
    const q = <T extends HTMLElement>(s: string): T => this.root.querySelector<T>(s) as T;
    q('[data-result-time]').textContent = formatTime(summary.time);
    q('[data-result-tag]').hidden = !summary.newBest;
    const best = summary.newBest ? summary.time : (summary.previousBest ?? summary.time);
    q('[data-result-best]').textContent = formatTime(best);
    const delta = q('[data-result-delta]');
    if (summary.previousBest === null) {
      delta.textContent = 'First run';
      delta.className = '';
    } else {
      const d = summary.time - summary.previousBest;
      delta.textContent = `${formatDelta(d)} s`;
      delta.className = d <= 0 ? 'is-ahead' : 'is-behind';
    }
    q('[data-result-respawns]').textContent = String(summary.respawns);
  }

  private act(action: string): void {
    switch (action) {
      case 'start':
        this.callbacks.start();
        break;
      case 'controls':
        this.show('controls');
        break;
      case 'back':
        this.show(this.returnTo);
        break;
      case 'resume':
        this.callbacks.resume();
        break;
      case 'restart-checkpoint':
        this.callbacks.restartCheckpoint();
        break;
      case 'restart-run':
        this.callbacks.restartRun();
        break;
      case 'quit':
        this.callbacks.quit();
        break;
      default:
        break;
    }
  }

  private syncSettings(): void {
    const s = this.settings;
    const values: Record<string, [number, string]> = {
      sensitivity: [s.sensitivity, `${s.sensitivity.toFixed(2)}x`],
      fov: [s.fov, `${Math.round(s.fov)}°`],
      volume: [s.volume, `${Math.round(s.volume * 100)}%`],
    };
    for (const [key, [value, label]] of Object.entries(values)) {
      this.root.querySelectorAll<HTMLInputElement>(`[data-setting="${key}"]`).forEach((input) => {
        if (document.activeElement !== input) input.value = String(value);
      });
      this.root.querySelectorAll<HTMLElement>(`[data-output="${key}"]`).forEach((o) => {
        o.textContent = label;
      });
    }
    this.root.querySelectorAll<HTMLElement>('[data-motion]').forEach((b) => {
      const pressed = (b.dataset.motion === 'reduced') === s.reducedMotion;
      b.setAttribute('aria-pressed', String(pressed));
    });
  }
}
