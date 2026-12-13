import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Missing #game-canvas');
}

const game = new Game(canvas);
game.start();

// handy for debugging / automated smoke tests
(window as unknown as { __game: Game }).__game = game;
