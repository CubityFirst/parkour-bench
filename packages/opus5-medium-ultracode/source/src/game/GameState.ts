/**
 * GameState
 * ---------
 * The run timer, best-time persistence and the top-level screen state.
 * Deliberately tiny and free of any rendering concerns.
 */

export type Screen = 'menu' | 'playing' | 'paused' | 'finished'

const BEST_KEY = 'rooftop-flow.best'
const SETTINGS_KEY = 'rooftop-flow.settings'

export interface Settings {
  sensitivity: number
  reduceMotion: boolean
  invertY: boolean
  showHands: boolean
  volume: number
  shadows: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reduceMotion: false,
  invertY: false,
  showHands: true,
  volume: 0.6,
  shadows: true,
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  const cs = Math.floor((seconds * 100) % 100)
  return `${m}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`
}

export class GameState {
  screen: Screen = 'menu'
  /** Elapsed run time in seconds. */
  time = 0
  running = false
  falls = 0
  checkpointsHit = 1
  bestTime: number | null = null
  settings: Settings = { ...DEFAULT_SETTINGS }

  constructor() {
    this.bestTime = readNumber(BEST_KEY)
    this.settings = { ...DEFAULT_SETTINGS, ...readJson<Partial<Settings>>(SETTINGS_KEY) }
  }

  startRun(): void {
    this.time = 0
    this.running = true
    this.falls = 0
    this.checkpointsHit = 1
    this.screen = 'playing'
  }

  tick(dt: number): void {
    if (this.running && this.screen === 'playing') this.time += dt
  }

  /** Returns true if this run set a new record. */
  finishRun(): boolean {
    this.running = false
    this.screen = 'finished'
    const isBest = this.bestTime === null || this.time < this.bestTime
    if (isBest) {
      this.bestTime = this.time
      writeValue(BEST_KEY, String(this.time))
    }
    return isBest
  }

  saveSettings(): void {
    writeValue(SETTINGS_KEY, JSON.stringify(this.settings))
  }
}

function readNumber(key: string): number | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return null
    const n = Number.parseFloat(raw)
    return Number.isFinite(n) ? n : null
  } catch { return null }
}

function readJson<T>(key: string): T | Record<string, never> {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : {}
  } catch { return {} }
}

function writeValue(key: string, value: string): void {
  try { window.localStorage.setItem(key, value) } catch { /* private mode */ }
}
