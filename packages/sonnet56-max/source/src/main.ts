import './styles/main.css';
import { Game } from './game/Game.ts';
import { installHaze } from './render/haze.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const root = document.querySelector<HTMLElement>('#ui')!;

/** Let the loading text paint before the city is built. */
requestAnimationFrame(() => {
  setTimeout(() => {
    try {
      installHaze();
      new Game(canvas, root).start();
    } catch (error) {
      console.error(error);
      root.textContent = 'VERMILION needs WebGL 2. Please try a current version of Chrome, Edge or Firefox.';
      root.classList.add('fatal');
    }
  });
});
