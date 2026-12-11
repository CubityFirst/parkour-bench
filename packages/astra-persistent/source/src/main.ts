import './styles/main.css'
import { Game } from './game/Game'

async function start() {
  const ui = document.querySelector<HTMLElement>('#ui')!
  const canvas = document.querySelector<HTMLCanvasElement>('#view')!
  await document.fonts.load('italic 800 24px "Barlow Condensed"').catch(() => [])
  try {
    const game = new Game(canvas, ui)
    window.addEventListener('pagehide', e => {
      if (!e.persisted) game.dispose()
    })
    if (import.meta.hot) import.meta.hot.dispose(() => game.dispose())
  } catch (error) {
    console.error(error)
    ui.innerHTML = '<div class="unavailable"><h1>SkyRush</h1><p>Unable to start 3D rendering. Enable WebGL 2 and hardware acceleration in your desktop browser, then reload.</p></div>'
  }
}

void start()
