export enum GameState {
  Menu = 'menu',
  Playing = 'playing',
  Paused = 'paused',
  Complete = 'complete',
}

export interface RunStats {
  time: number;
  falls: number;
  vaults: number;
  wallRuns: number;
  topSpeed: number;
}
