import './styles/main.css';
import { Game } from './game/Game.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
const ui = document.querySelector<HTMLElement>('#ui');

if (!canvas || !ui) throw new Error('Page markup is missing #game or #ui');

try {
  const game = new Game(canvas, ui);
  game.start();
  // Test hooks for automated, headless checks. Never present in a normal visit.
  if (new URLSearchParams(window.location.search).has('debug')) {
    (window as unknown as { __cinnabar: unknown }).__cinnabar = game.debugHooks();
  }
} catch (error) {
  console.error(error);
  const message = document.createElement('p');
  message.className = 'boot-error';
  message.textContent = 'CINNABAR needs a desktop browser with WebGL enabled. Check hardware acceleration and reload.';
  document.body.append(message);
}
