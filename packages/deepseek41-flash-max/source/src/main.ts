import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('game');
const loading = document.getElementById('loading');

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Game canvas is missing.');
}

const params = new URLSearchParams(window.location.search);
const testMode = params.has('test') || params.has('headless');

try {
  const game = new Game(canvas, testMode);
  window.addEventListener('beforeunload', () => game.dispose(), { once: true });
} catch (error) {
  console.error('[ROOFTOP FLOW] failed to start', error);
  if (loading) {
    loading.innerHTML = `
      <div style="max-width:480px;padding:24px;text-align:center;letter-spacing:0.04em;line-height:1.7">
        <div style="font-size:11px;letter-spacing:0.3em;color:#e01f19;font-weight:700;margin-bottom:12px">WEBGL UNAVAILABLE</div>
        <div style="font-size:12px;color:#3d444a">ROOFTOP FLOW needs WebGL 2. Try a recent version of Chrome, Edge or Firefox with hardware acceleration enabled.</div>
      </div>`;
  }
}
