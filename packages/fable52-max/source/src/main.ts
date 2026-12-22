/**
 * Entry point: creates the game, and (in development or with `?debug`) exposes a small
 * handle on `window` that the headless browser checks use.
 */
import { Game } from './game/Game.ts';
import type { GameOptions } from './game/Game.ts';

function fail(ui: HTMLElement, message: string): void {
  const box = document.createElement('div');
  box.className = 'boot';
  const title = document.createElement('b');
  title.textContent = 'PARAPET';
  const text = document.createElement('span');
  text.textContent = message;
  box.append(title, text);
  ui.textContent = '';
  ui.appendChild(box);
}

function boot(): void {
  const canvas = document.getElementById('view') as HTMLCanvasElement | null;
  const ui = document.getElementById('ui');
  if (!canvas || !ui) return;

  const params = new URLSearchParams(window.location.search);
  const options: GameOptions = {};
  const quality = params.get('quality');
  if (quality === 'low' || quality === 'medium' || quality === 'high') options.quality = quality;
  if (params.has('manual')) options.manual = true;

  let game: Game;
  try {
    game = new Game(canvas, ui, options);
  } catch (err) {
    console.error(err);
    fail(ui, 'THIS BROWSER COULD NOT START WEBGL 2');
    return;
  }
  document.getElementById('boot')?.remove();

  if (import.meta.env.DEV || params.has('debug')) {
    (window as unknown as { __parapet: Game }).__parapet = game;
  }
  void game.start();
}

boot();
