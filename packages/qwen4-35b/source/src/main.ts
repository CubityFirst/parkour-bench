import './styles/main.css';
import { Game } from './game/Game';

const canvas = document.createElement('canvas');
document.getElementById('app')!.insertBefore(canvas, document.getElementById('app')!.firstChild);

const game = new Game(canvas);

// Debug/automation hook (harmless in production).
(window as unknown as Record<string, unknown>).__rooftopFlow = game;