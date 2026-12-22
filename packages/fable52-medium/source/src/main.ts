import './styles/main.css';
import { Game } from './game/Game.ts';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const game = new Game(canvas);

// Handy for debugging from the browser console.
(window as unknown as { __dawnline: Game }).__dawnline = game;

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.dispose());
}
