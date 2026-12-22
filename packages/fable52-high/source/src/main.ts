import './styles/main.css';
import { Game } from './game/Game';

function showFatal(message: string): void {
  const el = document.createElement('div');
  el.className = 'fatal';
  el.innerHTML = `<h1>FLEETFOOT</h1><p>${message}</p>`;
  document.body.appendChild(el);
}

function boot(): void {
  const canvas = document.getElementById('game') as HTMLCanvasElement | null;
  const ui = document.getElementById('ui');
  if (!canvas || !ui) return;

  let game: Game;
  try {
    game = new Game(canvas, ui);
  } catch (err) {
    console.error(err);
    showFatal('This game needs WebGL. Enable hardware acceleration or try a current desktop browser.');
    return;
  }
  game.start();

  // Deterministic hooks for automated checks; off unless asked for.
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
    (window as unknown as { __fleetfoot: Game }).__fleetfoot = game;
  }
}

boot();
