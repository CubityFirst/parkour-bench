/** Title, controls, pause and finish screens. */
import { formatTime, saveSettings, type Settings } from '../game/GameState.ts';

export type MenuAction = 'start' | 'resume' | 'checkpoint' | 'restart' | 'title';

export interface FinishSummary {
  time: number;
  best: number;
  isRecord: boolean;
  falls: number;
  splits: { name: string; time: number }[];
}

type Name = 'title' | 'controls' | 'pause' | 'finish';

const element = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

export class Menu {
  private readonly root = element('menu');
  private current: Name = 'title';
  private returnTo: Name = 'title';
  private readonly settings: Settings;

  constructor(settings: Settings, onAction: (action: MenuAction) => void, onSettings: () => void) {
    this.settings = settings;
    for (const panel of this.root.querySelectorAll<HTMLElement>('.settings-panel')) {
      this.buildSettings(panel, onSettings);
    }
    this.root.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
      if (!button) return;
      const action = button.dataset.action!;
      if (action === 'controls') {
        this.returnTo = this.current;
        this.show('controls');
      } else if (action === 'back') {
        this.show(this.returnTo);
      } else {
        onAction(action as MenuAction);
      }
    });
  }

  get screen(): Name {
    return this.current;
  }

  show(name: Name): void {
    this.current = name;
    this.root.hidden = false;
    for (const screen of this.root.querySelectorAll<HTMLElement>('.screen')) {
      screen.hidden = screen.id !== `screen-${name}`;
    }
    this.sync();
    element(`screen-${name}`).querySelector<HTMLButtonElement>('button.primary')?.focus({ preventScroll: true });
  }

  /** Escape on the controls sheet goes back where it came from. */
  back(): boolean {
    if (this.current !== 'controls') return false;
    this.show(this.returnTo);
    return true;
  }

  hide(): void {
    this.root.hidden = true;
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  setTitleBest(best: number | null): void {
    element('title-best').textContent = best === null ? '' : `Your best: ${formatTime(best)}`;
  }

  setPauseNote(text: string): void {
    element('pause-note').textContent = text;
  }

  showFinish(summary: FinishSummary): void {
    element('finish-time').textContent = formatTime(summary.time);
    element('finish-best').textContent = formatTime(summary.best);
    element('finish-falls').textContent = String(summary.falls);
    element('finish-record').textContent = summary.isRecord ? 'New best time' : `+${formatTime(summary.time - summary.best)} off your best`;
    const table = element<HTMLTableElement>('finish-splits');
    table.innerHTML = '';
    for (const split of summary.splits) {
      const row = table.insertRow();
      row.insertCell().textContent = split.name;
      row.insertCell().textContent = formatTime(split.time);
    }
    this.show('finish');
  }

  private buildSettings(panel: HTMLElement, changed: () => void): void {
    panel.innerHTML = `
      <h3>Settings</h3>
      <label>Mouse sensitivity <output data-out="sensitivity"></output>
        <input type="range" data-set="sensitivity" min="0.2" max="3" step="0.05" />
      </label>
      <label>Volume <output data-out="volume"></output>
        <input type="range" data-set="volume" min="0" max="1" step="0.05" />
      </label>
      <label class="row">Camera motion
        <select data-set="reducedMotion"><option value="false">Full</option><option value="true">Reduced</option></select>
      </label>
      <label class="row">Graphics
        <select data-set="highQuality"><option value="true">High</option><option value="false">Fast</option></select>
      </label>
      <label class="row">Full screen <input type="checkbox" data-fullscreen /></label>
    `;
    panel.addEventListener('input', (event) => {
      const input = event.target as HTMLInputElement | HTMLSelectElement;
      const key = input.dataset.set as keyof Settings | undefined;
      if (!key) return;
      if (key === 'sensitivity' || key === 'volume') this.settings[key] = Number(input.value);
      else this.settings[key] = input.value === 'true';
      saveSettings(this.settings);
      this.sync();
      changed();
    });
    panel.querySelector<HTMLInputElement>('[data-fullscreen]')!.addEventListener('change', (event) => {
      void setFullscreen((event.target as HTMLInputElement).checked).then(() => this.sync());
    });
    document.addEventListener('fullscreenchange', () => this.sync());
  }

  private sync(): void {
    const s = this.settings;
    for (const input of this.root.querySelectorAll<HTMLInputElement>('[data-set]')) {
      input.value = String(s[input.dataset.set as keyof Settings]);
    }
    for (const out of this.root.querySelectorAll('[data-out="sensitivity"]')) out.textContent = `${s.sensitivity.toFixed(2)}×`;
    for (const out of this.root.querySelectorAll('[data-out="volume"]')) out.textContent = `${Math.round(s.volume * 100)}%`;
    for (const box of this.root.querySelectorAll<HTMLInputElement>('[data-fullscreen]')) {
      box.checked = document.fullscreenElement !== null;
    }
  }
}

interface KeyboardLock {
  lock?: (keys: string[]) => Promise<void>;
  unlock?: () => void;
}

/**
 * Full screen also lets supporting browsers hand Ctrl+W and friends to the
 * game. Escape is left alone so it always pauses.
 */
async function setFullscreen(on: boolean): Promise<void> {
  const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
  try {
    if (on) {
      await document.documentElement.requestFullscreen();
      await keyboard?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ControlLeft', 'ControlRight']);
    } else if (document.fullscreenElement) {
      keyboard?.unlock?.();
      await document.exitFullscreen();
    }
  } catch {
    // Refused by the browser; the checkbox simply stays off.
  }
}
