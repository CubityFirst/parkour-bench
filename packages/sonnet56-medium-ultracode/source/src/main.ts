import { Game } from './game/Game';
import './styles/main.css';

const app = document.getElementById('app')!;
const ui = document.getElementById('ui')!;

try {
  const game = new Game(app, ui);
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
    (window as unknown as { __game: unknown }).__game = game.debugApi();
  }
  import.meta.hot?.dispose(() => game.dispose());
} catch (error) {
  console.error(error);
  const message = document.createElement('p');
  message.className = 'fatal';
  message.textContent = 'VERMILION needs WebGL. Please try a current desktop version of Chrome, Edge or Firefox.';
  ui.appendChild(message);
}
