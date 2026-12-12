export enum GamePhase {
  MENU = 'MENU',
  CONTROLS = 'CONTROLS',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  FINISHED = 'FINISHED',
}

export interface Settings {
  mouseSensitivity: number;   // 0.1 – 2.0
  reducedCameraMotion: boolean;
}

export interface GameState {
  phase: GamePhase;
  startTime: number;
  elapsedTime: number;
  currentCheckpoint: number;
  bestTime: number | null;
  settings: Settings;
}

export function createInitialState(): GameState {
  const saved = localStorage.getItem('rooftopflow_best');
  return {
    phase: GamePhase.MENU,
    startTime: 0,
    elapsedTime: 0,
    currentCheckpoint: 0,
    bestTime: saved ? parseFloat(saved) : null,
    settings: {
      mouseSensitivity: 0.8,
      reducedCameraMotion: false,
    },
  };
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}
