import './styles/main.css';
import { Game, type DebugApi } from './game/Game.ts';

declare global {
  interface Window {
    /** Head-less test hook. Present in every build; harmless for players. */
    __ROOFTOP_FLOW__?: DebugApi;
  }
}

function fail(message: string, detail: unknown): void {
  // eslint-disable-next-line no-console
  console.error('[ROOFTOP FLOW]', message, detail);
  const root = document.getElementById('app') ?? document.body;
  const box = document.createElement('div');
  box.className = 'fatal-error';
  box.innerHTML =
    `<h1>UNABLE TO START</h1><p>${message}</p>` +
    `<p class="fatal-detail">${String(detail instanceof Error ? detail.message : detail)}</p>`;
  root.appendChild(box);
  document.getElementById('loading')?.remove();
}

function boot(): void {
  const app = document.getElementById('app');
  const hud = document.getElementById('hud');
  const menu = document.getElementById('menu');

  if (!app || !hud || !menu) {
    fail('The page is missing its mount points.', 'expected #app, #hud and #menu');
    return;
  }

  let game: Game;
  try {
    game = new Game(app, hud, menu);
  } catch (err) {
    fail('WebGL could not be initialised. Try a different browser or enable hardware acceleration.', err);
    return;
  }

  window.__ROOFTOP_FLOW__ = game.debugApi();
  game.start();
  document.getElementById('loading')?.remove();

  // `pagehide` rather than `beforeunload`: a page entering the back/forward
  // cache fires pagehide with persisted = true and will be resumed later, so
  // disposing there would restore a dead shell.
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) game.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
