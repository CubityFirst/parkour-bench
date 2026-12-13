/**
 * Global game states.
 * menu     — main menu visible, no simulation
 * playing  — pointer locked, simulation running
 * paused   — pointer unlocked, simulation frozen, pause overlay
 * finished — run completed, finish overlay visible
 */
export enum GameState {
  Menu = 'menu',
  Playing = 'playing',
  Paused = 'paused',
  Finished = 'finished',
}