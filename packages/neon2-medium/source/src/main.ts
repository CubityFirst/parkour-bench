import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const hudRoot = document.getElementById('hud-root');
const menuRoot = document.getElementById('menu-root');

if (!canvas || !hudRoot || !menuRoot) {
  throw new Error('Missing required DOM containers for SKYLINE STRIDE');
}

const game = new Game(canvas, hudRoot, menuRoot);

// Expose read-only state hook for automated diagnostics
(window as unknown as { __SKYLINE_GAME__?: Game }).__SKYLINE_GAME__ = game;
