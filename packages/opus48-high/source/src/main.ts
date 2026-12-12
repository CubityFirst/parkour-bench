/**
 * Entry point. Mounts the game into #app and starts it.
 */

import './styles/main.css';
import { Game } from './game/Game';

const container = document.getElementById('app');
if (!container) {
  throw new Error('Missing #app container');
}

// Kick off the game. The Game constructor builds the world, shows the loading
// screen, then reveals the main menu.
new Game(container);
