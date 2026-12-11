import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const app = document.getElementById('app') as HTMLDivElement;

const game = new Game(canvas, app);
game.start();
