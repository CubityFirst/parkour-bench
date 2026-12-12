import { GameState } from '../game/GameState';
import type { Game } from '../game/Game';

export class Menu {
  state: GameState;
  game: Game;

  constructor(state: GameState, game: Game) {
    this.state = state;
    this.game = game;

    const menuScreen = document.getElementById('menu-screen')!;
    const controlsScreen = document.getElementById('controls-screen')!;
    const pauseScreen = document.getElementById('pause-screen')!;
    const finishScreen = document.getElementById('finish-screen')!;

    document.getElementById('btn-start')!.addEventListener('click', () => {
      menuScreen.style.display = 'none';
      game.startGame();
    });

    document.getElementById('btn-controls')!.addEventListener('click', () => {
      menuScreen.style.display = 'none';
      controlsScreen.style.display = '';
    });

    document.getElementById('btn-back')!.addEventListener('click', () => {
      controlsScreen.style.display = 'none';
      menuScreen.style.display = '';
    });

    document.getElementById('btn-resume')!.addEventListener('click', () => {
      pauseScreen.style.display = 'none';
      game.resumeGame();
    });

    document.getElementById('btn-quit')!.addEventListener('click', () => {
      pauseScreen.style.display = 'none';
      menuScreen.style.display = '';
      game.quitToMenu();
    });

    document.getElementById('btn-restart-finish')!.addEventListener('click', () => {
      finishScreen.style.display = 'none';
      game.restartGame();
    });

    document.getElementById('btn-menu-finish')!.addEventListener('click', () => {
      finishScreen.style.display = 'none';
      menuScreen.style.display = '';
      game.quitToMenu();
    });

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (state.phase === 'playing') {
          state.phase = 'paused';
          pauseScreen.style.display = '';
          document.exitPointerLock();
        } else if (state.phase === 'paused') {
          pauseScreen.style.display = 'none';
          game.resumeGame();
        }
      }
    });

    const sensSlider = document.getElementById('sensitivity') as HTMLInputElement;
    sensSlider.addEventListener('input', () => {
      state.sensitivity = parseFloat(sensSlider.value) * 0.0004;
      localStorage.setItem('rf-sens', state.sensitivity.toString());
    });

    const camSlider = document.getElementById('cam-motion') as HTMLInputElement;
    camSlider.addEventListener('input', () => {
      state.camMotion = parseFloat(camSlider.value) / 10;
    });
  }
}
