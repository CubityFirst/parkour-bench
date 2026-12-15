export enum GameStateType {
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  FINISHED = 'finished'
}

export interface CheckpointData {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  time: number;
}

export interface GameStats {
  startTime: number;
  currentTime: number;
  bestTime: number | null;
  currentCheckpoint: number;
  checkpointsActivated: number[];
}

export class GameState {
  private state: GameStateType = GameStateType.MENU;
  private stats: GameStats = {
    startTime: 0,
    currentTime: 0,
    bestTime: null,
    currentCheckpoint: 0,
    checkpointsActivated: []
  };
  private listeners: Map<string, Set<Function>> = new Map();

  getState(): GameStateType {
    return this.state;
  }

  setState(newState: GameStateType): void {
    this.state = newState;
    this.emit('statechange', newState);
  }

  getStats(): GameStats {
    return { ...this.stats };
  }

  startGame(): void {
    this.stats = {
      startTime: performance.now(),
      currentTime: 0,
      bestTime: this.stats.bestTime,
      currentCheckpoint: 0,
      checkpointsActivated: []
    };
    this.setState(GameStateType.PLAYING);
  }

  updateTime(): void {
    if (this.state === GameStateType.PLAYING) {
      this.stats.currentTime = (performance.now() - this.stats.startTime) / 1000;
      this.emit('timeupdate', this.stats.currentTime);
    }
  }

  activateCheckpoint(index: number, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number }): void {
    if (!this.stats.checkpointsActivated.includes(index)) {
      this.stats.checkpointsActivated.push(index);
      this.stats.currentCheckpoint = index;
      this.emit('checkpoint', { index, position, rotation, time: this.stats.currentTime });
    }
  }

  finishGame(): void {
    this.setState(GameStateType.FINISHED);
    if (this.stats.bestTime === null || this.stats.currentTime < this.stats.bestTime) {
      this.stats.bestTime = this.stats.currentTime;
      localStorage.setItem('rooftop-flow-best-time', this.stats.bestTime.toString());
      this.emit('newbest', this.stats.bestTime);
    }
    this.emit('finish', this.stats.currentTime, this.stats.bestTime);
  }

  pause(): void {
    if (this.state === GameStateType.PLAYING) {
      this.setState(GameStateType.PAUSED);
    }
  }

  resume(): void {
    if (this.state === GameStateType.PAUSED) {
      this.stats.startTime = performance.now() - this.stats.currentTime * 1000;
      this.setState(GameStateType.PLAYING);
    }
  }

  loadBestTime(): void {
    const saved = localStorage.getItem('rooftop-flow-best-time');
    if (saved) {
      this.stats.bestTime = parseFloat(saved);
    }
  }

  getCheckpointData(index: number): CheckpointData | null {
    return null; // Will be implemented by level
  }

  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: Function): void {
    this.listeners.get(event)?.delete(callback);
  }

  private emit(event: string, ...args: unknown[]): void {
    this.listeners.get(event)?.forEach(cb => cb(...args));
  }
}

export const gameState = new GameState();