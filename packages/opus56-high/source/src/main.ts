import '@fontsource-variable/archivo/wdth.css';
import { Game } from './game/Game';
import './styles/main.css';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const overlay = document.querySelector<HTMLElement>('#overlay')!;

try {
  const game = new Game(canvas, overlay);
  document.body.classList.add('is-ready');
  if (import.meta.env.DEV) {
    // Lets the browser checks in tests/ drive the game; not present in builds.
    (window as unknown as { game: Game }).game = game;
    import.meta.hot?.dispose(() => game.dispose());
  }
} catch (error) {
  console.error(error);
  document.body.classList.add('is-ready');
  overlay.textContent = 'This game needs WebGL 2. Turn on hardware acceleration in your browser settings, then reload the page.';
  overlay.classList.add('is-error');
}
