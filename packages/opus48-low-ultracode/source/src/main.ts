import './styles/main.css';
import { Game } from './game/Game';
import { GameState } from './game/GameState';

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app root element');

const state = new GameState();
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const game = new Game(app, state);
