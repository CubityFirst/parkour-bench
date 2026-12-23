/** Entry point: find the page elements, create the game and start its loop. */
import { Game } from './game/Game';

function boot(): void {
  const canvas = document.getElementById('game');
  const ui = document.getElementById('ui');
  if (!(canvas instanceof HTMLCanvasElement) || !(ui instanceof HTMLElement)) {
    throw new Error('Page is missing the #game canvas or the #ui container');
  }

  let game: Game;
  try {
    game = new Game(canvas, ui);
  } catch (error) {
    // Most likely WebGL is unavailable; say so instead of leaving a blank page.
    const message = document.createElement('p');
    message.className = 'boot-error';
    message.textContent = 'This game needs WebGL 2. It could not start in this browser.';
    ui.appendChild(message);
    throw error;
  }
  game.start();

  // Development and automated checks: open the page with ?debug to get a console handle.
  if (new URLSearchParams(location.search).has('debug')) {
    void import('./dev/DebugTools').then(({ installDebugTools }) => installDebugTools(game));
  }
}

boot();
