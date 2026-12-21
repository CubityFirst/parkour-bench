import { Game } from './game/Game.ts';
import './styles/main.css';

const root = document.querySelector<HTMLElement>('#app')!;

try {
  const game = new Game(root);
  // A handle for the headless tests; not present in production builds.
  if (import.meta.env.DEV) (window as unknown as { __game: Game }).__game = game;
} catch (error) {
  console.error(error);
  root.innerHTML = '<p class="fatal">Vermilion Line needs WebGL, and it could not start in this browser.</p>';
}
