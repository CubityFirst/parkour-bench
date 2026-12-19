import './styles/main.css';
import { Game } from './game/Game';

const container = document.getElementById('game-container');
const uiRoot = document.getElementById('ui-root');

if (!container || !uiRoot) {
  throw new Error('Missing #game-container or #ui-root mount elements.');
}

const game = new Game(container, uiRoot);

window.addEventListener('beforeunload', () => {
  game.dispose();
});
