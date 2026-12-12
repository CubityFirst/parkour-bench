import { Game } from './game/Game.js';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-overlay') as HTMLDivElement;

const game = new Game(canvas, uiRoot);

// Escape key handling at top level
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    e.preventDefault();
    game.handleEscape();
  }
});
