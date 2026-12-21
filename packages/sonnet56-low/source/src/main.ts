import { Game } from './game/Game.ts';
import './styles/main.css';

const app = document.getElementById('app')!;
const ui = document.getElementById('ui')!;
try {
  const game = new Game(app, ui);
  if (import.meta.env.DEV) Object.assign(window, { __game: game });
} catch (error) {
  console.error(error);
  ui.innerHTML = '<p class="fatal">This game needs WebGL. Try a current desktop Chrome, Edge or Firefox.</p>';
}
