import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const hudRoot = document.getElementById('hud');
const uiRoot = document.getElementById('ui-root');

function showFatalError(message: string): void {
  if (!uiRoot) return;
  uiRoot.innerHTML = `
    <div class="screen screen-dim is-active">
      <div class="pause-panel" role="alert">
        <div class="panel-kicker"><span class="kicker-bar"></span>ROOFTOP FLOW</div>
        <h2 class="panel-title">CAN'T START</h2>
        <p class="panel-sub">${message}</p>
      </div>
    </div>
  `;
}

if (!canvas || !hudRoot || !uiRoot) {
  showFatalError('The game viewport could not be found. Please reload the page.');
} else {
  try {
    new Game(canvas, hudRoot, uiRoot);
    document.documentElement.dataset.gameReady = 'true';
  } catch (error) {
    console.error('[ROOFTOP FLOW] Failed to initialise WebGL renderer:', error);
    showFatalError(
      'This game needs WebGL 2. Please enable hardware acceleration or try a recent version of Chrome, Firefox, or Edge.',
    );
  }
}
