import './styles/main.css';
import { Game } from './game/Game';

function showFatal(message: string): void {
  const status = document.getElementById('boot-status');
  if (status) status.textContent = message;
  const boot = document.getElementById('boot');
  if (boot) {
    boot.classList.remove('done');
    boot.style.pointerEvents = 'auto';
  }
}

async function main(): Promise<void> {
  const canvas = document.getElementById('game-canvas');
  const hudRoot = document.getElementById('hud-root');
  const menuRoot = document.getElementById('menu-root');
  if (!(canvas instanceof HTMLCanvasElement) || !hudRoot || !menuRoot) {
    showFatal('The page is missing its game elements.');
    return;
  }
  const game = new Game({
    canvas,
    hudRoot,
    menuRoot,
    bootEl: document.getElementById('boot'),
    bootStatus: document.getElementById('boot-status'),
  });
  try {
    await game.load();
  } catch (err) {
    console.error(err);
    const msg = err instanceof Error ? err.message : String(err);
    showFatal(/webgl/i.test(msg) ? 'WebGL is not available in this browser. Try a current desktop Chrome, Edge or Firefox.' : `Could not start the game: ${msg}`);
    return;
  }
  window.game = game.debugApi();
}

void main();
