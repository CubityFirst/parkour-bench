import './styles/main.css';
import { Game } from './game/Game.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view');
const ui = document.querySelector<HTMLElement>('#ui');

function fail(message: string): void {
  if (!ui) return;
  const note = document.createElement('p');
  note.textContent = message;
  note.style.cssText = 'position:fixed;inset:auto 24px 24px;font:600 18px sans-serif';
  ui.append(note);
}

if (canvas && ui) {
  try {
    const game = new Game(canvas, ui);
    game.load().catch((error: unknown) => {
      console.error(error);
      fail('Parapet could not finish loading. Reload the page to try again.');
    });
    // For poking at the game from the console. Not part of production builds.
    if (import.meta.env.DEV) (window as unknown as { parapet: Game }).parapet = game;
  } catch (error) {
    console.error(error);
    fail('Parapet needs WebGL 2. Check that hardware acceleration is on, or try another browser.');
  }
}
