import './styles/main.css';
import { Game } from './game/Game.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

try {
  const game = new Game(canvas, ui);
  // Handle for debugging from the console during development only.
  if (import.meta.env.DEV) Object.assign(window, { game });
} catch (error) {
  console.error(error);
  ui.innerHTML = `<div class="menu on"><section><h2>Can't start</h2>
    <p class="lead">PARAPET needs WebGL 2. Turn on hardware acceleration in your browser settings, then reload.</p></section></div>`;
}
