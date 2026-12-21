export type CameraMotion = 'full' | 'reduced' | 'off';

export interface Settings {
  /** Multiplier around a comfortable default. */
  sensitivity: number;
  cameraMotion: CameraMotion;
  /** 0..1 */
  volume: number;
  /** Run at full speed without holding Shift. */
  autoSprint: boolean;
  /** Fullscreen also lets Chromium browsers hand Ctrl+W to the game. */
  fullscreen: boolean;
}

export interface BestRun {
  time: number;
  /** Time at each checkpoint, for showing deltas. */
  splits: number[];
}

const SETTINGS_KEY = 'tern.settings.v1';
const BEST_KEY = 'tern.best.v1';

const DEFAULTS: Settings = {
  sensitivity: 1,
  cameraMotion: 'full',
  volume: 0.7,
  autoSprint: false,
  fullscreen: true,
};

export function loadSettings(): Settings {
  const saved = read<Partial<Settings>>(SETTINGS_KEY) ?? {};
  const settings = { ...DEFAULTS };
  if (isNumber(saved.sensitivity)) settings.sensitivity = Math.min(3, Math.max(0.2, saved.sensitivity));
  if (isNumber(saved.volume)) settings.volume = Math.min(1, Math.max(0, saved.volume));
  if (saved.cameraMotion === 'full' || saved.cameraMotion === 'reduced' || saved.cameraMotion === 'off') {
    settings.cameraMotion = saved.cameraMotion;
  } else if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    settings.cameraMotion = 'reduced';
  }
  if (typeof saved.autoSprint === 'boolean') settings.autoSprint = saved.autoSprint;
  if (typeof saved.fullscreen === 'boolean') settings.fullscreen = saved.fullscreen;
  return settings;
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings);
}

export function loadBest(): BestRun | null {
  const best = read<BestRun>(BEST_KEY);
  return best && isNumber(best.time) && Array.isArray(best.splits) ? best : null;
}

export function saveBest(best: BestRun): void {
  write(BEST_KEY, best);
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

// Storage can be blocked or full. The game must still run, so failures are quiet.
function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* Not saved; nothing else to do. */ }
}
