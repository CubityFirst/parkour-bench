import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const hudRoot = document.getElementById('hud-root');
const menuRoot = document.getElementById('menu-root');

if (!canvas || !hudRoot || !menuRoot) {
  throw new Error('CRESTLINE: Missing required mount elements in index.html');
}

const game = new Game(canvas, hudRoot, menuRoot);

window.addEventListener('beforeunload', () => {
  game.dispose();
});
