import './styles/main.css';
import { Game } from './game/Game';

const view = document.getElementById('view')!;
const ui = document.getElementById('ui')!;

function showFatalError(message: string): void {
  const box = document.createElement('div');
  box.className = 'fatal';
  box.textContent = message;
  ui.appendChild(box);
}

function hasWebGL2(): boolean {
  return document.createElement('canvas').getContext('webgl2') !== null;
}

try {
  if (hasWebGL2()) {
    const game = new Game(view, ui);
    game.start();
    // Handle for hot reload and for experiments in the console; stripped from the build.
    if (import.meta.env.DEV) {
      Object.assign(window, { __game: game });
      import.meta.hot?.accept();
      import.meta.hot?.dispose(() => game.dispose());
    }
  } else {
    showFatalError('This game needs WebGL 2. Please enable hardware acceleration or try another browser.');
  }
} catch (error) {
  console.error(error);
  showFatalError('The game could not start. Please reload the page.');
}
