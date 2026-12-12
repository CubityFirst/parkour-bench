import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const loading = document.getElementById('loading');

try {
  const game = new Game(canvas);
  // Handy for automated checks and debugging from the console.
  (window as unknown as { __game: Game }).__game = game;
  loading?.classList.add('hidden');
} catch (err) {
  console.error(err);
  if (loading) loading.textContent = 'WebGL is required to play ROOFTOP FLOW. Please use a recent desktop browser.';
}
