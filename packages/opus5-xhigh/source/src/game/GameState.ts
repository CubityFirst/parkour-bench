import { loadBestTime, saveBestTime } from './Settings'

export const enum GameMode {
  Loading = 0,
  Menu = 1,
  Playing = 2,
  Paused = 3,
  Finished = 4,
}

/** Run clock, fall counter and the locally stored best time. */
export class GameState {
  mode: GameMode = GameMode.Loading
  /** Elapsed run time in seconds. */
  time = 0
  falls = 0
  bestTime: number | null = loadBestTime()
  lastRunWasRecord = false

  beginRun(): void {
    this.time = 0
    this.falls = 0
    this.lastRunWasRecord = false
    this.mode = GameMode.Playing
  }

  tick(dt: number): void {
    if (this.mode === GameMode.Playing) this.time += dt
  }

  /** Records the finish, returns true when it beat the stored best. */
  complete(): boolean {
    this.mode = GameMode.Finished
    const record = this.bestTime === null || this.time < this.bestTime
    if (record) {
      this.bestTime = this.time
      saveBestTime(this.time)
    }
    this.lastRunWasRecord = record
    return record
  }
}

/** mm:ss.cc */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  const c = Math.floor((seconds * 100) % 100)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`
}
