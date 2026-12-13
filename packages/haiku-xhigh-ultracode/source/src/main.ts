import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas');
const overlayRoot = document.getElementById('overlay-root');

if (!(canvas instanceof HTMLCanvasElement) || !overlayRoot) {
  throw new Error('ROOFTOP FLOW: #game-canvas or #overlay-root is missing from index.html');
}

if (!('WebGL2RenderingContext' in window)) {
  overlayRoot.innerHTML = '<div class="screen"><div class="panel"><h1 class="title">WebGL 2 required</h1><p class="note">Rooftop Flow needs a browser with WebGL 2 support.</p></div></div>';
} else {
  // The game is created immediately so the main menu is interactive as soon as the page loads.
  const game = new Game(canvas, overlayRoot);
  if (import.meta.env.DEV) {
    Object.assign(window, { __rooftopFlow: game });
  }
}
