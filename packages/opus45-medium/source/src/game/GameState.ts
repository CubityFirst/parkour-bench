export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished'

export interface CheckpointData {
  position: { x: number; y: number; z: number }
  rotation: number
}

export class GameState {
  phase: GamePhase = 'menu'
  startTime = 0
  elapsedTime = 0
  currentCheckpoint = 0
  checkpoints: CheckpointData[] = []
  bestTime: number | null = null

  sensitivity = 1
  reduceMotion = false

  constructor() {
    this.loadSettings()
    this.loadBestTime()
  }

  loadSettings() {
    const saved = localStorage.getItem('skyline-settings')
    if (saved) {
      const settings = JSON.parse(saved)
      this.sensitivity = settings.sensitivity ?? 1
      this.reduceMotion = settings.reduceMotion ?? false
    }
  }

  saveSettings() {
    localStorage.setItem('skyline-settings', JSON.stringify({
      sensitivity: this.sensitivity,
      reduceMotion: this.reduceMotion
    }))
  }

  loadBestTime() {
    const saved = localStorage.getItem('skyline-best-time')
    if (saved) {
      this.bestTime = parseFloat(saved)
    }
  }

  saveBestTime(time: number) {
    if (this.bestTime === null || time < this.bestTime) {
      this.bestTime = time
      localStorage.setItem('skyline-best-time', time.toString())
    }
  }

  formatTime(ms: number): string {
    const totalSeconds = ms / 1000
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${minutes}:${seconds.toFixed(2).padStart(5, '0')}`
  }
}
