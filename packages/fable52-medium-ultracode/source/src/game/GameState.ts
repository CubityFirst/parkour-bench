/**
 * Run state machine: which screen the game is on, the run timer, the checkpoint the
 * player has reached and the split times. Pure logic (no DOM, no Three.js).
 */
import type { Vec3Tuple } from '../core/types';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export type PhaseListener = (phase: GamePhase, previous: GamePhase) => void;

export class GameState {
  private current: GamePhase = 'menu';
  private seconds = 0;
  private timing = false;
  private checkpoint = -1;
  private splitTimes: number[] = [];
  private readonly listeners: PhaseListener[] = [];

  get phase(): GamePhase {
    return this.current;
  }

  /** Run time in seconds. Frozen while paused, on the finish screen and before the first input. */
  get time(): number {
    return this.seconds;
  }

  /** True once the first movement input of the run has started the clock. */
  get timerStarted(): boolean {
    return this.timing;
  }

  /** Index of the latest activated checkpoint, -1 while still on the spawn. */
  get checkpointIndex(): number {
    return this.checkpoint;
  }

  /** Run time at which each checkpoint was reached (index = checkpoint index, NaN if skipped). */
  get splits(): readonly number[] {
    return this.splitTimes;
  }

  onPhaseChange(listener: PhaseListener): () => void {
    this.listeners.push(listener);
    return () => {
      const i = this.listeners.indexOf(listener);
      if (i >= 0) this.listeners.splice(i, 1);
    };
  }

  /** Fresh run from the spawn: timer at zero (it starts on the first movement input). */
  startRun(): void {
    this.seconds = 0;
    this.timing = false;
    this.checkpoint = -1;
    this.splitTimes = [];
    this.setPhase('playing');
  }

  /** Starts the clock. Ignored unless a run is being played and the clock is still stopped. */
  startTimer(): void {
    if (this.current === 'playing') this.timing = true;
  }

  /** Advances the run timer by one fixed step. Only counts while playing. */
  tick(dt: number): void {
    if (this.current === 'playing' && this.timing) this.seconds += dt;
  }

  /** Records a checkpoint and its split. Returns false if it is not ahead of the current one. */
  reachCheckpoint(index: number): boolean {
    if (index <= this.checkpoint) return false;
    for (let i = this.splitTimes.length; i < index; i++) this.splitTimes.push(Number.NaN);
    this.splitTimes[index] = this.seconds;
    this.checkpoint = index;
    return true;
  }

  pause(): boolean {
    if (this.current !== 'playing') return false;
    this.setPhase('paused');
    return true;
  }

  resume(): boolean {
    if (this.current !== 'paused') return false;
    this.setPhase('playing');
    return true;
  }

  /** Stops the timer and returns the final time, or null if no run was in progress. */
  finish(): number | null {
    if (this.current !== 'playing') return null;
    this.setPhase('finished');
    return this.seconds;
  }

  toMenu(): void {
    this.timing = false;
    this.setPhase('menu');
  }

  private setPhase(next: GamePhase): void {
    const previous = this.current;
    if (previous === next) return;
    this.current = next;
    for (const listener of this.listeners.slice()) listener(next, previous);
  }
}

export interface CameraPose {
  position: Vec3Tuple;
  target: Vec3Tuple;
}

/**
 * Slow drift above the start roof, looking down the route - the backdrop of the main menu.
 * Stays within a small box 6-7.5 m above the spawn, clear of every rooftop structure.
 */
export function menuCameraPose(time: number, spawn: Readonly<Vec3Tuple>, out: CameraPose): CameraPose {
  const sway = Math.sin(time * 0.09);
  out.position[0] = spawn[0] + sway * 4.5;
  out.position[1] = spawn[1] + 6.8 + Math.sin(time * 0.13) * 0.5;
  out.position[2] = spawn[2] - 2 + Math.sin(time * 0.06) * 2;
  out.target[0] = spawn[0] + sway * 1.5;
  out.target[1] = spawn[1] + 1.2;
  out.target[2] = spawn[2] - 34;
  return out;
}
