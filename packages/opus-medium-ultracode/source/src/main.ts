import './styles/main.css';
import { Game } from './game/Game';

const app = document.getElementById('app')!;
const ui = document.getElementById('ui')!;

function showError(msg: string): void {
  ui.innerHTML = '';
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#f3f5f8;color:#111;font:16px system-ui;pointer-events:auto;padding:24px;text-align:center';
  box.textContent = msg;
  ui.appendChild(box);
}

try {
  const game = new Game(app, ui);
  // Debug / automated-test hook (deterministic stepping, teleport, state readout).
  (window as unknown as { __SF: ReturnType<Game['debugApi']> }).__SF = game.debugApi();
  if (import.meta.hot) import.meta.hot.dispose(() => game.dispose());
} catch (err) {
  console.error(err);
  showError('SKYLINE FLOW could not start. WebGL may be unavailable in this browser.');
}
