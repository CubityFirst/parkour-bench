import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

const game = new Game(canvas);
game.init().catch((err) => {
  console.error(err);
  const loading = document.getElementById('loading');
  if (loading) {
    loading.innerHTML =
      '<div class="loader"><div class="loader-text">WEBGL FAILED TO START</div></div>';
  }
});

// Expose for quick console debugging during development.
(window as unknown as { game: Game }).game = game;
