export type Phase = 'menu' | 'playing' | 'paused' | 'finished'

export interface Settings {
  sensitivity: number
  reduceMotion: boolean
  sound: boolean
}

const SETTINGS_KEY = 'rooftop-flow.settings'
const BEST_KEY = 'rooftop-flow.best'

export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) seconds = 0
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  const cs = Math.floor((seconds * 100) % 100)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
}

/** Run timer, phase and persisted settings / best time. */
export class GameState {
  phase: Phase = 'menu'
  runTime = 0
  settings: Settings = { sensitivity: 1, reduceMotion: false, sound: true }
  bestTime: number | null = null
  lastRunTime = 0
  isNewBest = false

  constructor() {
    this.load()
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Settings>
        if (typeof parsed.sensitivity === 'number' && isFinite(parsed.sensitivity)) {
          this.settings.sensitivity = Math.min(3, Math.max(0.3, parsed.sensitivity))
        }
        if (typeof parsed.reduceMotion === 'boolean') this.settings.reduceMotion = parsed.reduceMotion
        if (typeof parsed.sound === 'boolean') this.settings.sound = parsed.sound
      }
      const best = localStorage.getItem(BEST_KEY)
      if (best !== null) {
        const n = Number(best)
        if (isFinite(n) && n > 0) this.bestTime = n
      }
    } catch {
      // Private browsing / disabled storage — defaults are fine.
    }
  }

  saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings))
    } catch { /* ignore */ }
  }

  startRun(): void {
    this.runTime = 0
    this.isNewBest = false
    this.phase = 'playing'
  }

  /** Records a finished run and returns true when it's a new personal best. */
  finishRun(): boolean {
    this.lastRunTime = this.runTime
    this.phase = 'finished'
    if (this.bestTime === null || this.runTime < this.bestTime) {
      this.bestTime = this.runTime
      this.isNewBest = true
      try {
        localStorage.setItem(BEST_KEY, String(this.runTime))
      } catch { /* ignore */ }
      return true
    }
    return false
  }
}
