/**
 * Entry point: boots the game, shows a readable error if WebGL is unavailable,
 * and exposes a small automation API on window.__game for headless tests.
 */

import './styles/main.css';
import { Game } from './game/Game.ts';
import type { DebugState } from './game/Game.ts';

export interface DebugApi {
  /** True once the game is constructed and rendering. */
  readonly ready: boolean;
  state(): DebugState;
  teleport(x: number, y: number, z: number, yaw?: number): void;
  /** Holds or releases a key (same code space as KeyboardEvent.code, e.g. "KeyW"). */
  key(code: string, down: boolean): void;
  /** Presses a key for a single physics step (edge-triggered actions like jump/vault). */
  press(code: string): void;
  setBot(enabled: boolean): void;
  start(): void;
  pause(): void;
  resume(): void;
  restartCheckpoint(): void;
  sampleFrame(): { mean: number[]; variance: number; spread: number };
}

declare global {
  interface Window {
    __game?: DebugApi;
  }
}

function showError(message: string): void {
  const box = document.createElement('div');
  box.id = 'error-box';
  box.textContent = message;
  document.getElementById('app')?.append(box);
  document.getElementById('loading')?.classList.add('hidden');
}

function boot(): void {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    showError('ROOFTOP FLOW could not start: the game canvas is missing.');
    return;
  }
  try {
    const game = new Game(canvas);
    game.menu.hideLoading();
    window.__game = {
      ready: true,
      state: () => game.getDebugState(),
      teleport: (x, y, z, yaw = 0) => game.teleport(x, y, z, yaw),
      key: (code, down) => game.input.debugSetKey(code, down),
      press: (code) => game.input.debugPress(code),
      setBot: (enabled) => game.setBot(enabled),
      start: () => game.start(),
      pause: () => game.pause(false),
      resume: () => game.resume(),
      restartCheckpoint: () => game.restartFromCheckpoint(),
      sampleFrame: () => game.sampleFrame(),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    showError(`ROOFTOP FLOW could not start.\n\n${message}\n\nThis game needs a browser with WebGL 2 support (Chrome, Edge or Firefox).`);
  }
}

boot();
