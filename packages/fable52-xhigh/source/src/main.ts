import './styles/main.css';
import { Game } from './game/Game';

function need<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id} in index.html`);
  return el as T;
}

function fatal(message: string): void {
  const box = document.createElement('div');
  box.className = 'fatal';
  box.textContent = message;
  document.body.appendChild(box);
}

function boot(): void {
  const canvas = need<HTMLCanvasElement>('scene');
  let game: Game;
  try {
    game = new Game(canvas, need('hud'), need('menu'), need('fade'));
  } catch (error) {
    console.error(error);
    fatal('LOFTLINE could not start. It needs a browser with WebGL 2 enabled (current Chrome, Edge or Firefox).');
    return;
  }
  game.start();

  // Development tools: available from the dev server, or with ?dev on any build.
  if (import.meta.env.DEV || new URLSearchParams(window.location.search).has('dev')) {
    (window as unknown as { __loftline: Game }).__loftline = game;
  }
}

boot();
