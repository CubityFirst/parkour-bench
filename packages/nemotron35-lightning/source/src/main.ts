import { Game } from './game/Game';

window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.init();
  
  // Handle window resize
  window.addEventListener('resize', () => {
    game.renderer.setSize(window.innerWidth, window.innerHeight);
    game.camera.aspect = window.innerWidth / window.innerHeight;
    game.camera.updateProjectionMatrix();
  });

  // Handle escape key to toggle pointer lock/unlock
  window.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.code === 'Escape') {
      if (game.isPaused) {
        game.resume();
      } else {
        game.pause();
      }
    }
  });
});

/**
 * Global game state tracking for keyboard shortcuts
 */
window.gameState = {
  isPaused: false
};