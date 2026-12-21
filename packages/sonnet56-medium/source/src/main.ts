import { Game } from './game/Game';
import './styles/main.css';

try {
  const game = new Game(document.getElementById('view') as HTMLCanvasElement);
  if (new URLSearchParams(location.search).has('debug')) {
    (window as unknown as { __game: unknown }).__game = game.debug();
  }
} catch (error) {
  console.error(error);
  document.getElementById('fatal')!.classList.remove('hidden');
}
