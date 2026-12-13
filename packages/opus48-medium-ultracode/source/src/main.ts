import './styles/main.css';
import { Game } from './game/Game';

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app container');

const game = new Game(app);

// Expose for headless smoke tests (never takes OS focus; drives Input directly).
(window as unknown as { __game: Game }).__game = game;
