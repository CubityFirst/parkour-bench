import './styles/main.css';
import { Game } from './game/Game';

/**
 * Entry point: show a brief loading screen, boot the game, then reveal it.
 * Heavy construction (geometry, city, post-processing) happens in the Game
 * constructor, so we defer it one frame to let the loader paint first.
 */
const app = document.getElementById('app')!;

const loading = document.createElement('div');
loading.id = 'loading';
loading.innerHTML = `<div class="spinner"></div><div class="label">Loading Rooftop Flow</div>`;
document.body.appendChild(loading);

function boot() {
  try {
    // eslint-disable-next-line no-new
    new Game(app);
  } catch (err) {
    console.error('Failed to start Rooftop Flow:', err);
    loading.innerHTML = `<div class="label" style="color:#ff5b50">Failed to start — see console.</div>`;
    return;
  }
  loading.style.opacity = '0';
  setTimeout(() => loading.remove(), 520);
}

// Defer so the loading screen renders before the (synchronous) heavy build.
requestAnimationFrame(() => requestAnimationFrame(boot));
