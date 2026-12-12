import './styles/main.css';
import { Game } from './game/Game';

const game = new Game(document.getElementById('app')!);
// Exposed for debugging / automated smoke tests.
(window as unknown as { __game: Game }).__game = game;
