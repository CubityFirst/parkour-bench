import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('scene');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Missing #scene canvas in index.html');
}

new Game(canvas).start();
