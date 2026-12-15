import './styles/main.css';
import { DebugState, Game } from './game/Game';

interface RooftopFlowDebugApi {
  game: Game;
  teleport: (x: number, y: number, z: number, yaw?: number, pitch?: number) => void;
  setCheckpoint: (index: number) => void;
  state: () => DebugState;
  simulate: (seconds: number, keys?: string[], pressKeys?: string[]) => DebugState;
  setManual: (manual: boolean) => void;
}

declare global {
  interface Window {
    __rooftopFlow?: RooftopFlowDebugApi;
  }
}

function showFatalError(message: string): void {
  const errorBox = document.getElementById('webgl-error');
  const boot = document.getElementById('boot-screen');
  if (boot) boot.classList.add('is-hidden');
  if (errorBox) {
    errorBox.classList.remove('is-hidden');
    const text = errorBox.querySelector('p');
    if (text) text.textContent = message;
  }
}

function boot(): void {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    showFatalError('The game canvas could not be created.');
    return;
  }

  try {
    const game = new Game(canvas);
    window.__rooftopFlow = {
      game,
      teleport: (x, y, z, yaw = 0, pitch = 0) => game.debugTeleport(x, y, z, yaw, pitch),
      setCheckpoint: (index) => game.debugSetCheckpoint(index),
      state: () => game.debugState(),
      simulate: (seconds, keys = [], pressKeys = []) => game.debugSimulate(seconds, keys, pressKeys),
      setManual: (manual) => game.debugSetManual(manual),
    };
    // Handy for console tinkering during development.
    if (import.meta.env.DEV) {
      (window as unknown as { rooftopFlow?: Game }).rooftopFlow = game;
    }
  } catch (err) {
    console.error('[ROOFTOP FLOW] Failed to start', err);
    showFatalError(
      'ROOFTOP FLOW needs WebGL 2. Try a current desktop version of Chrome, Edge or Firefox with hardware acceleration enabled.',
    );
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
