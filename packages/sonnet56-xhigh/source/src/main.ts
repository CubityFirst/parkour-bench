import { Game } from './game/Game.ts';
import './styles/main.css';

declare global {
  interface Window {
    __game?: Game;
  }
}

try {
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const game = new Game(canvas);
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) game.dispose();
  });
  // A handle for automated checks, only in the dev server and only on request.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('debug')) {
    window.__game = game;
  }
} catch (error) {
  console.error(error);
  const message = document.createElement('p');
  message.className = 'fatal';
  message.textContent = 'Vermilion Line could not start. It needs a desktop browser with WebGL 2.';
  document.body.append(message);
}
