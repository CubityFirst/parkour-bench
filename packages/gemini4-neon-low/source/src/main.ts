import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud-root') as HTMLElement;
const menuRoot = document.getElementById('menu-root') as HTMLElement;

const game = new Game(canvas, hudRoot, menuRoot);

window.addEventListener('beforeunload', () => {
  game.dispose();
});
