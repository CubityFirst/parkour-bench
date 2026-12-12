const KEY = 'rooftopflow.settings.v1'
const BEST_KEY = 'rooftopflow.best.v1'

export interface Settings {
  /** Mouse look multiplier. */
  sensitivity: number
  /** 1 = full camera motion, 0.45 = reduced, 0 = minimal. */
  motion: number
  /** Base vertical FOV in degrees before speed kick. */
  fov: number
  bloom: boolean
  audio: boolean
  showFps: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1.4,
  motion: 1,
  fov: 82,
  bloom: true,
  audio: true,
  showFps: false,
}

export function loadSettings(): Settings {
  const s = { ...DEFAULT_SETTINGS }
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>
      if (typeof parsed.sensitivity === 'number') s.sensitivity = clamp(parsed.sensitivity, 0.4, 4)
      if (typeof parsed.motion === 'number') s.motion = clamp(parsed.motion, 0, 1)
      if (typeof parsed.fov === 'number') s.fov = clamp(parsed.fov, 70, 105)
      if (typeof parsed.bloom === 'boolean') s.bloom = parsed.bloom
      if (typeof parsed.audio === 'boolean') s.audio = parsed.audio
      if (typeof parsed.showFps === 'boolean') s.showFps = parsed.showFps
    }
  } catch {
    /* storage unavailable — defaults are fine */
  }
  return s
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* ignore */
  }
}

/** Best completion time in seconds, or null when the level has never been finished. */
export function loadBestTime(): number | null {
  try {
    const raw = localStorage.getItem(BEST_KEY)
    if (!raw) return null
    const v = Number.parseFloat(raw)
    return Number.isFinite(v) && v > 0 ? v : null
  } catch {
    return null
  }
}

export function saveBestTime(seconds: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(seconds))
  } catch {
    /* ignore */
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}
