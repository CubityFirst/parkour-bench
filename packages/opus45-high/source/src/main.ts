import { Game } from './game/Game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const game = new Game(canvas);

const mainMenu = document.getElementById('main-menu')!;
const controlsScreen = document.getElementById('controls-screen')!;
const pauseMenu = document.getElementById('pause-menu')!;
const hud = document.getElementById('hud')!;
const finishScreen = document.getElementById('finish-screen')!;
const checkpointNotification = document.getElementById('checkpoint-notification')!;

const startBtn = document.getElementById('start-btn')!;
const controlsBtn = document.getElementById('controls-btn')!;
const backBtn = document.getElementById('back-btn')!;
const resumeBtn = document.getElementById('resume-btn')!;
const restartBtn = document.getElementById('restart-btn')!;
const quitBtn = document.getElementById('quit-btn')!;
const finishRestartBtn = document.getElementById('finish-restart-btn')!;
const finishMenuBtn = document.getElementById('finish-menu-btn')!;

const sensitivitySlider = document.getElementById('sensitivity') as HTMLInputElement;
const reduceMotionCheckbox = document.getElementById('reduce-motion') as HTMLInputElement;

sensitivitySlider.addEventListener('input', () => {
  game.setSensitivity(parseFloat(sensitivitySlider.value));
});

reduceMotionCheckbox.addEventListener('change', () => {
  game.setReduceMotion(reduceMotionCheckbox.checked);
});

startBtn.addEventListener('click', () => {
  mainMenu.classList.add('hidden');
  hud.classList.remove('hidden');
  game.start();
});

controlsBtn.addEventListener('click', () => {
  mainMenu.classList.add('hidden');
  controlsScreen.classList.remove('hidden');
});

backBtn.addEventListener('click', () => {
  controlsScreen.classList.add('hidden');
  mainMenu.classList.remove('hidden');
});

resumeBtn.addEventListener('click', () => {
  pauseMenu.classList.add('hidden');
  hud.classList.remove('hidden');
  game.resume();
});

restartBtn.addEventListener('click', () => {
  pauseMenu.classList.add('hidden');
  hud.classList.remove('hidden');
  game.restart();
});

quitBtn.addEventListener('click', () => {
  pauseMenu.classList.add('hidden');
  mainMenu.classList.remove('hidden');
  game.stop();
});

finishRestartBtn.addEventListener('click', () => {
  finishScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  game.restart();
});

finishMenuBtn.addEventListener('click', () => {
  finishScreen.classList.add('hidden');
  mainMenu.classList.remove('hidden');
  game.stop();
});

game.onPause = () => {
  hud.classList.add('hidden');
  pauseMenu.classList.remove('hidden');
};

game.onCheckpoint = () => {
  checkpointNotification.classList.remove('hidden');
  setTimeout(() => {
    checkpointNotification.classList.add('hidden');
  }, 1500);
};

game.onFinish = (time: number, bestTime: number) => {
  hud.classList.add('hidden');
  finishScreen.classList.remove('hidden');
  document.getElementById('finish-time')!.textContent = formatTime(time);
  document.getElementById('best-time')!.textContent = `BEST: ${formatTime(bestTime)}`;
};

function formatTime(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const centiseconds = Math.floor((ms % 1000) / 10);
  return `${minutes}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
}

const timerElement = document.getElementById('timer')!;
function updateTimer() {
  if (game.isRunning()) {
    timerElement.textContent = formatTime(game.getTime());
  }
  requestAnimationFrame(updateTimer);
}
updateTimer();

game.init();
