import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game') as HTMLCanvasElement;

try {
  const game = new Game(canvas);
  // small handle for automated checks and tinkering in the console
  (window as unknown as { __rooftop: Game }).__rooftop = game;
  if (import.meta.hot) import.meta.hot.dispose(() => game.dispose());
} catch (err) {
  console.error(err);
  const note = document.getElementById('menu-note');
  const start = document.getElementById('btn-start');
  if (start) start.setAttribute('disabled', 'true');
  if (note) {
    note.textContent = 'Could not start the game. A WebGL-capable desktop browser (Chrome, Firefox or Edge) is required.';
    note.classList.remove('hidden');
  }
}
