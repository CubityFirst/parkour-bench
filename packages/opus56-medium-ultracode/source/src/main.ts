import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

try {
  const game = new Game(canvas, ui);
  game.run();
  // A handle for automated checks. Present in dev, or with ?debug in a build.
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
    (window as unknown as { game: Game }).game = game;
  }
  if (import.meta.hot) import.meta.hot.dispose(() => game.dispose());
} catch (error) {
  console.error(error);
  ui.innerHTML = '<div class="fatal"><h1>TERN</h1><p>This game needs WebGL 2. Turn on hardware acceleration, or try a current version of Chrome, Edge or Firefox.</p></div>';
}
