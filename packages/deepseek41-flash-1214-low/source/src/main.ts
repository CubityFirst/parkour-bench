import './styles/main.css';
import { Game } from './game/Game';

function boot(): void {
  const container = document.getElementById('game-root');
  const hudRoot = document.getElementById('hud-root');
  const menuRoot = document.getElementById('menu-root');
  const fadeEl = document.getElementById('fade');
  const vignetteEl = document.getElementById('vignette');
  const loadingEl = document.getElementById('loading');

  if (!container || !hudRoot || !menuRoot || !fadeEl || !vignetteEl) {
    throw new Error('ROOFTOP FLOW could not find its mount points.');
  }

  try {
    const game = new Game({ container, hudRoot, menuRoot, fadeEl, vignetteEl });

    if (import.meta.env.DEV) {
      (window as unknown as { __game?: Game }).__game = game;
    }

    const hideLoading = (): void => {
      if (!loadingEl) return;
      loadingEl.classList.add('is-hidden');
      window.setTimeout(() => loadingEl.remove(), 650);
    };
    // Wait two frames so the first rendered city frame is already on screen.
    window.requestAnimationFrame(() => window.requestAnimationFrame(hideLoading));
    window.setTimeout(hideLoading, 1800);

    window.addEventListener('beforeunload', () => game.dispose());
  } catch (error) {
    console.error('ROOFTOP FLOW failed to start:', error);
    if (loadingEl) {
      loadingEl.classList.add('is-error');
      loadingEl.innerHTML = `
        <div class="loading-fallback">
          <div class="loading-text">ROOFTOP FLOW</div>
          <p>This game needs WebGL to run. Please enable hardware acceleration or try a current version of Chrome, Edge or Firefox.</p>
        </div>
      `;
    }
  }
}

boot();
