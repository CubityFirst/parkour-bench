import { Game, setCanvasRef } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLElement;

setCanvasRef(canvas);
new Game(canvas, uiRoot);
