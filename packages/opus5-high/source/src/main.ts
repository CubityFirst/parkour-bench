import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('viewport') as HTMLCanvasElement;

async function boot(): Promise<void> {
  try {
    const game = new Game(canvas);
    await game.init();
  } catch (err) {
    console.error(err);
    const loading = document.getElementById('loading');
    if (loading) {
      loading.innerHTML =
        '<div class="loading-inner"><div class="loading-text" style="color:#e8382b">'
        + 'WEBGL UNAVAILABLE — this game needs a desktop browser with hardware acceleration enabled.'
        + '</div></div>';
      loading.classList.remove('hidden');
    }
  }
}

void boot();
