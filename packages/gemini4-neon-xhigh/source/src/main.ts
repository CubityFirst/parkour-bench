import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const uiRoot = document.getElementById('ui-root') as HTMLElement | null;

if (!canvas || !uiRoot) {
  throw new Error('Failed to locate #game-canvas or #ui-root mount elements.');
}

const game = new Game(canvas, uiRoot);

window.addEventListener('beforeunload', () => {
  game.dispose();
});
