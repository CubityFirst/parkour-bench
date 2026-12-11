import './styles/main.css'
import { Game } from './game/Game'

try {
  const game = new Game()
  window.addEventListener('pagehide', event => {
    if (!event.persisted) game.dispose()
  })
} catch (error) {
  const status = document.getElementById('loading')!
  status.textContent = 'Unable to load the course. Enable WebGL 2 and reload.'
  console.error(error)
}

