import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
if (!canvas) {
  throw new Error('Could not find #game-canvas element.');
}

const game = new Game(canvas);

// Clean up resources on HMR / page unload
window.addEventListener('beforeunload', () => {
  game.dispose();
});
