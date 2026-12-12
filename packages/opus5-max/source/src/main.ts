import './styles/main.css';
import * as THREE from 'three';
import { Game } from './game/Game';
import { Settings } from './core/Settings';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLDivElement;

const settings = new Settings();
const game = new Game(canvas, uiRoot, settings);

game.load().catch((err) => {
  console.error('[rooftop-flow] failed to start', err);
  uiRoot.innerHTML = `
    <div class="screen loading">
      <div class="lbl" style="color:#e81e1e">Could not start the game</div>
      <div style="font:12px/1.5 monospace;color:#4d555f;max-width:460px;text-align:center">${String(err)}</div>
    </div>`;
});

// Expose a small handle for debugging and automated testing in the console.
(window as unknown as { game: Game; THREE: typeof THREE }).game = game;
(window as unknown as { THREE: typeof THREE }).THREE = THREE;
