import './styles/main.css';
import { Game } from './game/Game';

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app root element');

// Kick off the game. Everything else is driven from here.
const game = new Game(app);

// Expose for the headless test harness (harmless in production).
(window as unknown as { __game: Game }).__game = game;
