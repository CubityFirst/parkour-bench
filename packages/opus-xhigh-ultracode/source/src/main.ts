import './styles/main.css';
import { Game } from './game/Game';

/**
 * Entry point. Creates the game once the DOM is ready and exposes a small
 * debug API on window.__redline (used by automated headless tests).
 */
function boot(): void {
  const gameRoot = document.getElementById('game-root');
  const uiRoot = document.getElementById('ui-root');
  if (!gameRoot || !uiRoot) throw new Error('Missing #game-root or #ui-root');
  try {
    const game = new Game(gameRoot, uiRoot);
    (window as unknown as { __redline: Game }).__redline = game;
  } catch (err) {
    console.error(err);
    const box = document.createElement('div');
    box.className = 'fatal-error';
    box.setAttribute('role', 'alert');
    box.textContent =
      'REDLINE could not start.\nWebGL 2 may be unavailable or hardware acceleration may be turned off in this browser.\n\n' +
      (err instanceof Error ? err.message : String(err));
    document.body.appendChild(box);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
