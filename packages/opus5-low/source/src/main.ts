import './styles/main.css'
import { Game } from './game/Game'

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null
if (!canvas) throw new Error('Canvas element #game-canvas not found')

try {
  const game = new Game(canvas)
  game.start()
  // Handy for poking at the game from the console during development.
  ;(window as unknown as { game: Game }).game = game
} catch (error) {
  console.error(error)
  const message = document.createElement('div')
  message.style.cssText =
    'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;' +
    'font-family:Helvetica,Arial,sans-serif;background:#eaf3fb;color:#10141a;' +
    'text-align:center;padding:40px;font-size:14px;letter-spacing:1px;line-height:1.7'
  message.innerHTML =
    '<div><strong style="font-size:22px;letter-spacing:4px">WEBGL UNAVAILABLE</strong><br><br>' +
    'ROOFTOP FLOW needs a browser with WebGL 2 enabled.<br>' +
    `<span style="color:#8e99a6">${String(error)}</span></div>`
  document.body.appendChild(message)
}
