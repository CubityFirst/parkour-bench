/**
 * ROOFTOP FLOW - entry point.
 *
 * Finds the roots in index.html, builds the game, hides the loading screen and
 * starts the loop. Everything interesting lives in game/Game.ts.
 */

import { Game } from './game/Game.ts';

function requireElement<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`index.html is missing #${id}`);
  return el as T;
}

function showFatal(message: string): void {
  const loading = document.getElementById('loading');
  if (loading) {
    loading.classList.remove('is-hidden');
    loading.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'rf-loading__inner';
    const title = document.createElement('p');
    title.className = 'rf-loading__title';
    title.textContent = 'ROOFTOP FLOW';
    const status = document.createElement('p');
    status.className = 'rf-loading__status';
    status.textContent = message;
    box.append(title, status);
    loading.append(box);
  }
}

function boot(): void {
  let canvas: HTMLCanvasElement;
  let hudRoot: HTMLElement;
  let menuRoot: HTMLElement;
  try {
    canvas = requireElement<HTMLCanvasElement>('game-canvas');
    hudRoot = requireElement('hud-root');
    menuRoot = requireElement('menu-root');
  } catch (err) {
    showFatal(err instanceof Error ? err.message : String(err));
    return;
  }

  let game: Game;
  try {
    game = new Game({ canvas, hudRoot, menuRoot });
  } catch (err) {
    console.error('[rooftop-flow] failed to start', err);
    showFatal(
      'This game needs WebGL 2. Try a recent desktop Chrome, Edge or Firefox, ' +
      'and make sure hardware acceleration is enabled.'
    );
    return;
  }

  // One frame of grace so the browser paints the first render before the
  // loading panel disappears.
  game.start();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.getElementById('loading')?.classList.add('is-hidden');
    });
  });

  // Only tear down when the page is really going away. A `pagehide` with
  // `persisted` set means the page went into the back/forward cache and can be
  // restored, so disposing there would hand the player a dead canvas on Back.
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) game.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
