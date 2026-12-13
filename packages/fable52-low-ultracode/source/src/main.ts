import './styles/main.css';
import { Game } from './game/Game';

const app = document.getElementById('app');
const ui = document.getElementById('ui');
if (!app || !ui) throw new Error('Missing #app or #ui element');

let game: Game | null = null;

try {
  game = new Game(app, ui);
  game.start();
} catch (error) {
  console.error(error);
  const box = document.createElement('div');
  box.className = 'fatal';
  box.textContent =
    'ROOFTOP FLOW could not start. WebGL may be disabled or unsupported in this browser.';
  ui.appendChild(box);
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    game?.dispose();
    game = null;
  });
  import.meta.hot.accept();
}
