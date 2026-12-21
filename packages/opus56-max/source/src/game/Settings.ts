/** Player preferences, kept in the browser between visits. */
export interface Settings {
  /** Multiplies mouse movement. 1 suits most mice at 800 to 1600 DPI. */
  sensitivity: number;
  /** Reduced motion turns down bob, tilt, view widening and speed streaks. */
  cameraMotion: 'full' | 'reduced';
  /** 0 silent .. 1 full. */
  volume: number;
  /** Fullscreen also lets the game keep Ctrl+W away from the browser. */
  fullscreen: boolean;
}

const KEY = 'parapet.settings';

export const SENSITIVITY_RANGE = { min: 0.2, max: 3, step: 0.05 } as const;

function defaults(): Settings {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  return { sensitivity: 1, cameraMotion: calm ? 'reduced' : 'full', volume: 0.7, fullscreen: true };
}

const inRange = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && value >= min && value <= max ? value : fallback;

export function loadSettings(): Settings {
  const base = defaults();
  const stored = readJson(KEY) as Partial<Settings> | null;
  if (!stored || typeof stored !== 'object') return base;
  return {
    sensitivity: inRange(stored.sensitivity, SENSITIVITY_RANGE.min, SENSITIVITY_RANGE.max, base.sensitivity),
    cameraMotion:
      stored.cameraMotion === 'full' || stored.cameraMotion === 'reduced' ? stored.cameraMotion : base.cameraMotion,
    volume: inRange(stored.volume, 0, 1, base.volume),
    fullscreen: typeof stored.fullscreen === 'boolean' ? stored.fullscreen : base.fullscreen,
  };
}

export function saveSettings(settings: Settings): void {
  writeJson(KEY, settings);
}

/** Storage can be blocked or full; the game simply plays on without it. */
export function readJson(key: string): unknown {
  try {
    const text = window.localStorage.getItem(key);
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Nothing to do: the value just will not outlive this visit.
  }
}
