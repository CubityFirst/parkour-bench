import * as THREE from 'three';
import { Game } from './game/Game';
import { GameStateType, gameState } from './game/GameState';
import { HUD } from './ui/HUD';
import { Menu } from './ui/Menu';
import { AudioManager } from './audio/AudioManager';
import './styles/main.css';

// Global references for event handlers
let game!: Game;
let hud!: HUD;
let menu!: Menu;
let audioManager!: AudioManager;

async function init(): Promise<void> {
  // Show loading
  const container = document.getElementById('game-container');
  if (container) {
    container.classList.remove('loaded');
  }

  // Initialize audio
  audioManager = new AudioManager();
  await audioManager.initialize();

  // Create game
  game = new Game();
  hud = game.getHUD();
  menu = game.getMenu();
  hud.setLevel(game.getLevel());
  
  // Set up game state listeners
  gameState.on('statechange', (state: GameStateType) => {
    handleStateChange(state);
  });

  gameState.on('finish', (time: number, bestTime: number | null) => {
    const isNewBest = bestTime === time;
    menu.showFinish(time, bestTime, isNewBest);
    audioManager.playFinish();
  });

  gameState.on('checkpoint', (data: { index: number; time: number }) => {
    audioManager.playCheckpoint();
  });

  window.addEventListener('checkpoint-activated', (e: Event) => {
    const ce = e as CustomEvent;
    hud.showHint(`Checkpoint ${ce.detail.index + 1} activated`, 2000);
  });

  window.addEventListener('respawn', () => {
    audioManager.playLand(10);
  });

  window.addEventListener('fall-out', () => {
    game.getLevel().getCheckpointSystem().respawnAtLatest();
    audioManager.playLand(10);
  });

  // Start game loop
  game.start();

  // Expose game for testing
  (window as any).game = game;

  // Hide loading
  if (container) {
    container.classList.add('loaded');
  }

  // Show pointer lock prompt initially
  showPointerLockPrompt();

  console.log('Rooftop Flow initialized!');
}

function handleStateChange(state: GameStateType): void {
  switch (state) {
    case GameStateType.MENU:
      menu.showMainMenu();
      break;
    case GameStateType.PLAYING:
      menu.hideAllMenus();
      hud.show();
      break;
    case GameStateType.PAUSED:
      menu.showPauseMenu();
      hud.hide();
      break;
    case GameStateType.FINISHED:
      hud.hide();
      break;
  }
}

function showPointerLockPrompt(): void {
  const prompt = document.createElement('div');
  prompt.className = 'pointer-lock-prompt';
  prompt.textContent = 'Click to lock mouse and play';
  prompt.style.cssText = `
    position: fixed;
    bottom: 30px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(10, 15, 25, 0.9);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 8px;
    padding: 16px 32px;
    color: rgba(255, 255, 255, 0.8);
    font-family: 'Inter', sans-serif;
    font-size: 14px;
    text-align: center;
    z-index: 300;
    backdrop-filter: blur(10px);
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
    animation: fadeIn 0.3s ease;
  `;
  document.body.appendChild(prompt);

  const hidePrompt = () => {
    prompt.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => prompt.remove(), 300);
    document.removeEventListener('click', hidePrompt);
    document.removeEventListener('keydown', hidePrompt);
  };

  document.addEventListener('click', hidePrompt, { once: true });
  document.addEventListener('keydown', hidePrompt, { once: true });
}

// Handle window focus/blur
window.addEventListener('blur', () => {
  const state = gameState.getState();
  if (state === GameStateType.PLAYING) {
    gameState.pause();
  }
});

// Handle resize
window.addEventListener('resize', () => {
  if (hud) hud.onResize();
  if (menu) menu.onResize();
});

// Error handling
window.addEventListener('error', (e) => {
  console.error('Game error:', e.error);
});

window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled promise rejection:', e.reason);
});

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Export for debugging
(window as any).game = game;
(window as any).gameState = gameState;
(window as any).audioManager = audioManager;