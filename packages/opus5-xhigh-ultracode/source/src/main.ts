import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLElement;

function fail(message: string): void {
  uiRoot.innerHTML = `
    <div class="screen open">
      <div class="inner">
        <h2 class="panel-title">Cannot start</h2>
        <p class="panel-sub">${message}</p>
        <p class="footnote">ROOFTOP FLOW needs a desktop browser with WebGL 2.</p>
      </div>
    </div>`;
}

try {
  const game = new Game(canvas, uiRoot);
  game.start();
  // Handy for the automated smoke test and for poking at the sim in devtools.
  (window as unknown as { game: Game }).game = game;
} catch (error) {
  console.error(error);
  fail(error instanceof Error ? error.message : 'Unknown error');
}
