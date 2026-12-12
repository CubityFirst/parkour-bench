import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;

if (!canvas) {
  throw new Error('ROOFTOP FLOW: #game-canvas not found');
}

try {
  const game = new Game(canvas);
  // Expose for debugging in the console; harmless in production.
  (window as unknown as { game: Game }).game = game;
} catch (err) {
  console.error(err);
  const loading = document.getElementById('loading');
  if (loading) {
    loading.innerHTML =
      '<div class="menu-inner narrow"><h1 class="title small">WEBGL ERROR</h1>' +
      '<div class="panel"><p class="tip">This game needs a WebGL2-capable desktop browser. ' +
      'Try Chrome, Firefox or Edge with hardware acceleration enabled.</p></div></div>';
    loading.classList.remove('hidden');
  }
}
