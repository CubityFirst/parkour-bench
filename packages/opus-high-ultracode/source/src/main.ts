import './styles/main.css';
import { Game } from './game/Game';

function showFatal(err: unknown): void {
  const el = document.createElement('div');
  el.className = 'fatal-error';
  document.getElementById('ui-root')?.replaceChildren();
  el.textContent = `ROOFTOP FLOW could not start: ${err instanceof Error ? err.message : String(err)}. A WebGL-capable browser is required.`;
  document.body.appendChild(el);
  console.error(err);
}

function boot(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) throw new Error('Missing #game-canvas or #ui-root');
  const game = new Game(canvas, uiRoot);
  // Let the loading text paint before the (synchronous) world build.
  requestAnimationFrame(() =>
    setTimeout(() => {
      try {
        game.init();
        (window as unknown as { __game?: unknown }).__game = game.debugApi();
      } catch (e) {
        showFatal(e);
      }
    }, 0),
  );
}

try {
  boot();
} catch (e) {
  showFatal(e);
}
