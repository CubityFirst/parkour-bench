import './styles/main.css';
import { Game } from './game/Game.ts';

try {
  const game = new Game(document.querySelector<HTMLCanvasElement>('#view')!);
  game.start();
  // Handle for automated checks while developing; stripped from production builds.
  if (import.meta.env.DEV) Object.assign(window, { __game: game });
} catch (error) {
  console.error(error);
  document.getElementById('fatal')!.hidden = false;
}
