/**
 * ROOFTOP FLOW — entry point.
 */

import './styles/main.css'
import { Game } from './game/Game'

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement

function fail(message: string): void {
  const loading = document.getElementById('loading')
  if (loading) {
    loading.classList.remove('hidden')
    loading.innerHTML = `<div class="loader" style="max-width:520px;text-align:center;line-height:1.8">${message}</div>`
  }
}

try {
  const game = new Game(canvas)
  // Exposed for debugging and for the headless smoke test.
  ;(window as unknown as Record<string, unknown>).__ROOFTOP_FLOW__ = game
} catch (err) {
  console.error(err)
  fail(
    'WEBGL INITIALISATION FAILED<br><br>' +
    'This game needs a desktop browser with hardware-accelerated WebGL 2.<br>' +
    String(err instanceof Error ? err.message : err),
  )
}
