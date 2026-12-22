import { Game } from './game/Game'

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement
const game = new Game(canvas)

// Expose for headless testing
;(window as unknown as { __game__: Game }).__game__ = game

game.init()
