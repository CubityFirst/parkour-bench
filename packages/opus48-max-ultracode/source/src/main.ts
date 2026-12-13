import './styles/main.css';
import { Game } from './game/Game';

const mount = document.getElementById('app');

function fail(message: string): void {
  if (!mount) return;
  mount.innerHTML = `<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;
    font-family:system-ui,sans-serif;color:#15181c;text-align:center;padding:24px;">
    <div><h1 style="color:#de1e1e;margin-bottom:12px;">ROOFTOP FLOW</h1>
    <p>${message}</p></div></div>`;
}

if (!mount) {
  throw new Error('#app mount not found');
} else {
  // Keep a reference so the instance isn't garbage-collected.
  let game: Game | null = null;
  try {
    game = new Game(mount);
    (window as unknown as { __game?: Game }).__game = game;
  } catch (err) {
    console.error(err);
    fail('This game needs a browser with WebGL2 enabled. Try the latest Chrome, Firefox or Edge.');
  }
}
