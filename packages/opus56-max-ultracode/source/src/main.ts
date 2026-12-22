import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

/** Building the city keeps the page busy for a moment, so let the loading screen appear first. */
function firstPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => window.setTimeout(resolve));
    // A tab opened in the background does not paint at all.
    window.setTimeout(resolve, 200);
  });
}

async function boot(): Promise<void> {
  await firstPaint();
  try {
    const game = new Game(canvas, ui);
    // Lets automated checks drive the game; stripped from production builds.
    if (import.meta.env.DEV) Object.assign(window, { game });
    window.addEventListener('pagehide', (event) => {
      // A page the browser keeps aside for its back button has to come back whole.
      if (!event.persisted) game.dispose();
    });
    await game.start();
  } catch (error) {
    console.error(error);
    const message = document.createElement('p');
    message.className = 'fatal';
    message.textContent = 'HALYARD needs WebGL 2. Try a recent version of Chrome, Edge or Firefox with hardware acceleration turned on.';
    ui.replaceChildren(message);
  }
  document.body.classList.add('ready');
}

void boot();
