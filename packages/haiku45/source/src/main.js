import { Game } from './game/Game';
const canvas = document.getElementById('canvas');
const game = new Game(canvas);
game.start();
