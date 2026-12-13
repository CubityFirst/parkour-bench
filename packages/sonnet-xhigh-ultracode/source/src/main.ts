import './styles/main.css';
import { Game } from './game/Game';

declare global {
  interface Window {
    /** Debug / test handle (debugStart, debugTeleport, debugSimulate, debugState). */
    game?: Game;
  }
}

function showFatal(root: HTMLElement, message: string): void {
  const box = document.createElement('div');
  box.className = 'rf-fatal';
  box.textContent = message;
  root.appendChild(box);
}

function boot(): void {
  const canvas = document.getElementById('game') as HTMLCanvasElement | null;
  const ui = document.getElementById('ui');
  if (!canvas || !ui) throw new Error('Missing #game canvas or #ui overlay in index.html');

  try {
    window.game = new Game(canvas, ui);
  } catch (err) {
    console.error('ROOFTOP FLOW failed to start', err);
    ui.style.pointerEvents = 'auto';
    showFatal(ui, 'ROOFTOP FLOW needs WebGL 2 in a modern desktop browser. Enable hardware acceleration and reload the page.');
  }
}

boot();

// Vite HMR: tear the old game down so a hot update never leaves two render loops running.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window.game?.dispose();
    window.game = undefined;
  });
}
