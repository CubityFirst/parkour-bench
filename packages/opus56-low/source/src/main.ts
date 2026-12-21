import './styles/main.css';
import { Game } from './game/Game';

try {
  const game = new Game(document.getElementById('view') as HTMLCanvasElement);
  document.body.classList.add('ready');
  if (import.meta.env.DEV) {
    // Used by local test scripts; not part of production builds.
    (window as unknown as { game: Game }).game = game;
    import.meta.hot?.dispose(() => game.dispose());
  }
} catch (error) {
  console.error(error);
  document.body.classList.add('failed');
}
