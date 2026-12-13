import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game') as HTMLCanvasElement | null;
if (!canvas) throw new Error('Canvas #game not found');

const game = new Game(canvas);
game.run();

// Small debug surface used by the automated smoke checks.
declare global {
  interface Window {
    game?: Game;
  }
}
window.game = game;

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    game.dispose();
    delete window.game;
  });
}
