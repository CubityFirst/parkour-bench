/**
 * GameState - phase machine, persisted settings, run timer and best time.
 * No rendering or DOM code lives here.
 */

export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

const SETTINGS_KEY = 'rooftop-flow.settings.v1';
const BEST_KEY = 'rooftop-flow.best.v1';

function storageGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function storageSet(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* private mode: ignore */ }
}

export class Settings {
  /** multiplier on the base mouse sensitivity, 0.2 - 3 */
  sensitivity = 1;
  /** reduces head bob, roll, FOV kick and landing impact */
  reduceMotion = false;
  /** master volume 0 - 1 */
  volume = 0.7;

  constructor() {
    const raw = storageGet(SETTINGS_KEY);
    if (!raw) return;
    try {
      const o = JSON.parse(raw) as Partial<Settings>;
      if (typeof o.sensitivity === 'number') this.sensitivity = Math.min(3, Math.max(0.2, o.sensitivity));
      if (typeof o.reduceMotion === 'boolean') this.reduceMotion = o.reduceMotion;
      if (typeof o.volume === 'number') this.volume = Math.min(1, Math.max(0, o.volume));
    } catch { /* corrupt settings: keep defaults */ }
  }

  save(): void {
    storageSet(SETTINGS_KEY, JSON.stringify({ sensitivity: this.sensitivity, reduceMotion: this.reduceMotion, volume: this.volume }));
  }

  /** 1 = full camera effects, 0.25 = reduced */
  get motionScale(): number {
    return this.reduceMotion ? 0.22 : 1;
  }
}

export class RunTimer {
  elapsed = 0;
  running = false;

  reset(): void { this.elapsed = 0; this.running = false; }
  start(): void { this.running = true; }
  stop(): void { this.running = false; }
  update(dt: number): void { if (this.running) this.elapsed += dt; }
}

export class BestTime {
  get(): number | null {
    const raw = storageGet(BEST_KEY);
    if (!raw) return null;
    const v = parseFloat(raw);
    return Number.isFinite(v) && v > 0 ? v : null;
  }

  /** Stores the time if it beats the record. Returns true for a new best. */
  submit(seconds: number): boolean {
    const best = this.get();
    if (best === null || seconds < best) {
      storageSet(BEST_KEY, seconds.toFixed(3));
      return true;
    }
    return false;
  }
}

/** 83.456 -> "01:23.45" */
export function formatTime(seconds: number): string {
  const total = Math.max(0, seconds);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const cs = Math.floor((total * 100) % 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
