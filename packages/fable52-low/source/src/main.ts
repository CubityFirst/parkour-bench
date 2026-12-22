import './styles/main.css';
import { Game } from './game/Game.ts';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ui = document.getElementById('ui') as HTMLElement;

try {
  const game = new Game(canvas, ui);
  // Handy for debugging from the browser console.
  (window as unknown as { loftline: Game }).loftline = game;
} catch (err) {
  console.error(err);
  const box = document.createElement('div');
  box.className = 'fatal';
  box.textContent = 'This game needs WebGL, which could not be started in this browser.';
  ui.appendChild(box);
}
