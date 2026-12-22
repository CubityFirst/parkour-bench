import './styles/main.css';
import { Game } from './game/Game.ts';

const app = document.getElementById('app')!;
const ui = document.getElementById('ui')!;

try {
  const game = new Game(app, ui);
  game.start();
  if (new URLSearchParams(window.location.search).has('debug')) {
    (window as Window & { vermilion?: ReturnType<Game['debugApi']> }).vermilion = game.debugApi();
  }
  import.meta.hot?.dispose(() => game.dispose());
} catch (error) {
  console.error(error);
  const message = document.createElement('p');
  message.style.cssText = 'position:fixed;inset:0;display:grid;place-content:center;margin:0;padding:2rem;font:16px system-ui;color:#fff;text-align:center';
  message.textContent = 'VERMILION LINE needs a desktop browser with WebGL 2. ' + (error instanceof Error ? error.message : '');
  document.body.appendChild(message);
}
