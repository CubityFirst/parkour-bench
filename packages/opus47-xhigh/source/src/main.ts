import { Game } from './game/Game';

const app = document.getElementById('app');
if (!app) throw new Error('#app element missing');

// Prevent browser gestures from hijacking game input.
window.addEventListener('wheel', (e) => { if (document.pointerLockElement) e.preventDefault(); }, { passive: false });

try {
  new Game(app);
} catch (err) {
  console.error(err);
  const msg = document.createElement('div');
  msg.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:monospace;color:#c00;background:#fff;padding:24px;text-align:center;';
  msg.textContent = 'Error starting game: ' + (err as Error).message;
  app.appendChild(msg);
}
