import { formatTime } from './HUD';

export interface MenuHandlers {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  onSensitivity: (value: number) => void;
  onReduceMotion: (value: boolean) => void;
}

export class MenuSystem {
  menu = document.getElementById('menu')!;
  controls = document.getElementById('controls-screen')!;
  pause = document.getElementById('pause')!;
  finish = document.getElementById('finish')!;
  pointerLockLost = document.getElementById('pointer-lock-lost')!;

  constructor(handlers: MenuHandlers) {
    document.getElementById('start-btn')!.addEventListener('click', handlers.onStart);
    document.getElementById('controls-btn')!.addEventListener('click', () => this.show('controls'));
    document.getElementById('controls-back')!.addEventListener('click', () => this.show('menu'));
    document.getElementById('resume-btn')!.addEventListener('click', handlers.onResume);
    document.getElementById('restart-btn')!.addEventListener('click', handlers.onRestart);
    document.getElementById('quit-btn')!.addEventListener('click', handlers.onQuit);
    document.getElementById('finish-restart')!.addEventListener('click', handlers.onRestart);
    document.getElementById('finish-quit')!.addEventListener('click', handlers.onQuit);

    const sens = document.getElementById('sensitivity') as HTMLInputElement;
    const sensVal = document.getElementById('sensitivity-value')!;
    const applySens = () => {
      const v = parseFloat(sens.value);
      sensVal.textContent = v.toFixed(2);
      handlers.onSensitivity(v);
    };
    sens.addEventListener('input', applySens);
    // Reflect the initial slider value in the label; the game applies its
    // own initial sensitivity after construction (handlers may close over
    // variables declared later).
    sensVal.textContent = parseFloat(sens.value).toFixed(2);

    const reduce = document.getElementById('reduce-motion') as HTMLInputElement;
    reduce.addEventListener('change', () => handlers.onReduceMotion(reduce.checked));
  }

  show(which: 'menu' | 'controls' | 'pause' | 'finish' | 'none') {
    this.menu.classList.toggle('hidden', which !== 'menu');
    this.controls.classList.toggle('hidden', which !== 'controls');
    this.pause.classList.toggle('hidden', which !== 'pause');
    this.finish.classList.toggle('hidden', which !== 'finish');
  }

  showFinish(time: number, best: number) {
    (document.getElementById('finish-time') as HTMLElement).textContent = formatTime(time);
    (document.getElementById('best-time') as HTMLElement).textContent = formatTime(best);
    this.show('finish');
  }

  showPointerLockLost(show: boolean) {
    this.pointerLockLost.classList.toggle('hidden', !show);
  }
}
