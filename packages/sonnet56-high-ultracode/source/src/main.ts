import { Game } from './game/Game';
import './styles/main.css';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

try {
  const game = new Game(canvas, ui);
  if (new URLSearchParams(location.search).has('debug')) {
    (window as unknown as { game: unknown }).game = game.debugApi();
  }
} catch (error) {
  console.error(error);
  const message = document.createElement('p');
  message.className = 'fatal';
  message.textContent = 'This game needs WebGL 2. Enable hardware acceleration or try a current desktop browser.';
  document.body.appendChild(message);
}
