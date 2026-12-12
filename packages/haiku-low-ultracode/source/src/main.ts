import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.getElementById('scene');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Canvas #scene not found');
}

new Game(canvas).start();
