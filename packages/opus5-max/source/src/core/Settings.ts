/**
 * Persistent player settings (mouse sensitivity, camera motion, quality).
 * Stored in localStorage so they survive a reload.
 */

const STORAGE_KEY = 'rooftop-flow.settings.v1';

export interface SettingsData {
  /** Mouse look sensitivity multiplier, 0.2 .. 3.0 */
  sensitivity: number;
  /** Scales every procedural camera effect (bob/roll/tilt/kick). 0 = none. */
  cameraMotion: number;
  /** Master volume, 0 .. 1 */
  volume: number;
  /** Bloom + higher pixel ratio */
  highQuality: boolean;
  /** Show an FPS read-out in the HUD */
  showFps: boolean;
}

const DEFAULTS: SettingsData = {
  sensitivity: 1.0,
  cameraMotion: 1.0,
  volume: 0.7,
  highQuality: true,
  showFps: false,
};

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export class Settings {
  private data: SettingsData;

  constructor() {
    this.data = { ...DEFAULTS };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) Object.assign(this.data, JSON.parse(raw) as Partial<SettingsData>);
    } catch {
      /* storage unavailable — fall back to defaults */
    }
    this.data.sensitivity = clamp(Number(this.data.sensitivity) || 1, 0.2, 3);
    this.data.cameraMotion = clamp(Number(this.data.cameraMotion) ?? 1, 0, 1);
    this.data.volume = clamp(Number(this.data.volume) ?? 0.7, 0, 1);
  }

  get sensitivity(): number { return this.data.sensitivity; }
  set sensitivity(v: number) { this.data.sensitivity = clamp(v, 0.2, 3); this.save(); }

  get cameraMotion(): number { return this.data.cameraMotion; }
  set cameraMotion(v: number) { this.data.cameraMotion = clamp(v, 0, 1); this.save(); }

  get volume(): number { return this.data.volume; }
  set volume(v: number) { this.data.volume = clamp(v, 0, 1); this.save(); }

  get highQuality(): boolean { return this.data.highQuality; }
  set highQuality(v: boolean) { this.data.highQuality = v; this.save(); }

  get showFps(): boolean { return this.data.showFps; }
  set showFps(v: boolean) { this.data.showFps = v; this.save(); }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      /* ignore */
    }
  }
}

/** Best-time storage, kept next to the settings. */
const BEST_KEY = 'rooftop-flow.best.v1';

export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const v = Number(raw);
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(seconds));
  } catch {
    /* ignore */
  }
}
