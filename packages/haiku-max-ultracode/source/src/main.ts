import './styles/main.css';
import { Game } from './game/Game.js';

const container = document.getElementById('app');
if (!container) throw new Error('ROOFTOP FLOW needs a #app element in index.html');

new Game(container).start();
