import './styles/main.css';
import { Game } from './game/Game';

/**
 * Entry point. Boots the game once the DOM is ready and surfaces a friendly
 * message if WebGL is unavailable.
 */
function boot(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    console.error('Missing #game-canvas element');
    return;
  }

  try {
    const testCtx =
      canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!testCtx) throw new Error('WebGL not supported');
  } catch {
    showFatal('This game needs WebGL, which your browser or device does not support.');
    return;
  }

  try {
    const game = new Game(canvas);
    // Expose for debugging / headless testing.
    (window as unknown as { __game: Game }).__game = game;
  } catch (err) {
    console.error(err);
    showFatal('Something went wrong starting the game. Check the console for details.');
  }
}

function showFatal(message: string): void {
  const el = document.createElement('div');
  el.className = 'fatal';
  el.textContent = message;
  document.body.appendChild(el);
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
