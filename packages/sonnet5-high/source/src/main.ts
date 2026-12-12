import { Game } from './game/Game';

const root = document.getElementById('app');
if (!root) throw new Error('#app root element missing');

new Game(root);
