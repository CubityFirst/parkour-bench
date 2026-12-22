export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished'

export interface GameState {
  phase: GamePhase
  time: number
  bestTime: number | null
  currentCheckpoint: number
  sensitivity: number
  cameraMotion: boolean
}

export function createInitialState(): GameState {
  const savedBestTime = localStorage.getItem('skyline-sprint-best')
  const savedSensitivity = localStorage.getItem('skyline-sprint-sensitivity')
  const savedCameraMotion = localStorage.getItem('skyline-sprint-camera-motion')

  return {
    phase: 'menu',
    time: 0,
    bestTime: savedBestTime ? parseFloat(savedBestTime) : null,
    currentCheckpoint: 0,
    sensitivity: savedSensitivity ? parseFloat(savedSensitivity) : 1,
    cameraMotion: savedCameraMotion !== 'false'
  }
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 100)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`
}
