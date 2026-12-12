import * as THREE from 'three';

export enum GamePhase {
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  FINISHED = 'finished',
}

export interface CheckpointData {
  position: THREE.Vector3;
  yaw: number;
}

export class GameState {
  phase = GamePhase.MENU;
  time = 0;
  bestTime: number | null = null;
  currentCheckpoint = 0;

  checkpoints: CheckpointData[] = [];

  constructor() {
    const saved = localStorage.getItem('rooftopflow_best');
    if (saved) this.bestTime = parseFloat(saved);
  }

  reset() {
    this.time = 0;
    this.currentCheckpoint = 0;
    this.phase = GamePhase.PLAYING;
  }

  finish() {
    this.phase = GamePhase.FINISHED;
    if (this.bestTime === null || this.time < this.bestTime) {
      this.bestTime = this.time;
      localStorage.setItem('rooftopflow_best', this.time.toFixed(3));
    }
  }

  getCurrentSpawn(): CheckpointData {
    return this.checkpoints[this.currentCheckpoint] ?? this.checkpoints[0];
  }

  formatTime(t: number): string {
    const mins = Math.floor(t / 60);
    const secs = t % 60;
    return `${mins}:${secs.toFixed(2).padStart(5, '0')}`;
  }
}
