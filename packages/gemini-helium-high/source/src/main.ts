import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const hudRoot = document.getElementById('hud-root');
const menuRoot = document.getElementById('menu-root');
const speedLines = document.getElementById('speed-lines');

if (!canvas || !hudRoot || !menuRoot || !speedLines) {
  throw new Error('Missing required DOM elements for ROOFTOP FLOW.');
}

const game = new Game(canvas, hudRoot, menuRoot, speedLines);

// Clean up resources on page unload
window.addEventListener('beforeunload', () => {
  game.dispose();
});
