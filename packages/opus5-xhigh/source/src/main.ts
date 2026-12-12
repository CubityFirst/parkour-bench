import './styles/main.css'
import { Game } from './game/Game'

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null
if (!canvas) throw new Error('Missing #game-canvas')

const game = new Game(canvas)
void game.start().catch((err) => {
  console.error('[ROOFTOP FLOW] failed to start', err)
  const loading = document.querySelector('#screen-loading .loading-text')
  if (loading) loading.textContent = 'FAILED TO START — SEE CONSOLE'
})

// Vite HMR: tear the old instance down so we never stack render loops.
if (import.meta.hot) {
  import.meta.hot.dispose(() => game.dispose())
}
