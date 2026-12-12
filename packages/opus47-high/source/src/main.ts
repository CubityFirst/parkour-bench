import { Game } from './game/Game';
import { MenuSystem } from './ui/Menu';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud') as HTMLElement;

const menu = new MenuSystem({
  onStart: () => {
    menu.show('none');
    game.startRun();
  },
  onResume: () => {
    menu.show('none');
    game.resume();
  },
  onRestart: () => {
    menu.show('none');
    game.startRun();
  },
  onQuit: () => {
    game.quitToMenu();
    menu.show('menu');
  },
  onSensitivity: (v) => game.setSensitivity(v),
  onReduceMotion: (v) => game.setReduceMotion(v)
});

const game = new Game(canvas, hudRoot, {
  onFinish: (time, best) => {
    menu.showFinish(time, best);
  },
  onPause: () => {
    menu.show('pause');
  },
  onPointerLockLost: () => {
    menu.show('pause');
  }
});

// Expose sensitivity/motion defaults once game exists.
const sens = document.getElementById('sensitivity') as HTMLInputElement;
game.setSensitivity(parseFloat(sens.value));
const reduce = document.getElementById('reduce-motion') as HTMLInputElement;
game.setReduceMotion(reduce.checked);

menu.show('menu');
game.start();
