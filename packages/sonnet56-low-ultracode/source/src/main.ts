import './styles/main.css';
import { Game } from './game/Game.ts';

const app = document.querySelector<HTMLElement>('#app')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

try {
  const game = new Game(app, ui);
  // not on a bfcache navigation: that page can come back and must still work
  window.addEventListener('pagehide', (e) => { if (!e.persisted) game.dispose(); });
  import.meta.hot?.dispose(() => game.dispose());
  // exposed for automated testing only: add ?debug to the URL
  if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __game: game });
} catch (err) {
  console.error(err);
  ui.innerHTML = '<p style="padding:2rem;font:16px sans-serif">This game needs a browser with WebGL enabled.</p>';
}
