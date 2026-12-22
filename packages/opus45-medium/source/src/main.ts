import { Game } from './game/Game'

const game = new Game()
game.init()

declare global {
  interface Window {
    __GAME__: { player: { position: { x: number; y: number; z: number } } }
  }
}
window.__GAME__ = game as Window['__GAME__']
