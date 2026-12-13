/* ============================================================================
   main.ts — bootstrap. Create the game into #app and start the loop.
   ========================================================================== */

import './styles/main.css';
import { Game } from './game/Game';

const app = document.getElementById('app') ?? document.body;

try {
  const game = new Game(app);
  game.start();
} catch (err) {
  console.error('Failed to start ROOFTOP FLOW:', err);
  const msg = document.createElement('div');
  msg.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;' +
    'font-family:Helvetica,Arial,sans-serif;color:#141619;background:#e9f1fb;text-align:center;padding:24px;';
  msg.innerHTML = '<div><h2>Unable to start</h2><p>This game needs a WebGL-capable browser.</p></div>';
  document.body.appendChild(msg);
}
