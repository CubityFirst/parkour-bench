export enum GamePhase {
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  FINISHED = 'finished'
}

export interface GameState {
  phase: GamePhase;
  startTime: number;
  pausedTime: number;
  elapsedTime: number;
  bestTime: number | null;
  currentCheckpoint: number;
}

export function createGameState(): GameState {
  const savedBestTime = localStorage.getItem('skyflow_best_time');
  return {
    phase: GamePhase.MENU,
    startTime: 0,
    pausedTime: 0,
    elapsedTime: 0,
    bestTime: savedBestTime ? parseFloat(savedBestTime) : null,
    currentCheckpoint: 0
  };
}
