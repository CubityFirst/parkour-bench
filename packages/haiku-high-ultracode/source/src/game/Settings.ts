const STORAGE_KEY = 'rooftop-flow-settings';

/** Player preferences, saved in localStorage. */
export class Settings {
  /** Multiplier on mouse look speed. */
  sensitivity = 1;
  /** Calms bob, roll and kick effects, and narrows the FOV change. */
  reduceMotion = false;

  constructor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as { sensitivity?: unknown; reduceMotion?: unknown };
        const s = Number(data.sensitivity);
        if (Number.isFinite(s)) this.sensitivity = Math.min(3, Math.max(0.2, s));
        this.reduceMotion = data.reduceMotion === true;
      }
    } catch {
      // Storage unavailable or corrupt: keep the defaults.
    }
  }

  /** Scale applied to every camera-motion effect. */
  get motion(): number {
    return this.reduceMotion ? 0.25 : 1;
  }

  save(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ sensitivity: this.sensitivity, reduceMotion: this.reduceMotion }),
      );
    } catch {
      // Ignore storage failures.
    }
  }
}
