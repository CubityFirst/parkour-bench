import './ui/style.css'
import { AudioManager } from './audio.ts'
import { Game } from './game.ts'
import { Menu, get, prefs, read, store } from './ui/menu.ts'
import { Stage } from './world/stage.ts'

function init() {
  const canvas = get<HTMLCanvasElement>('view')
  const audio = new AudioManager()
  audio.enabled = prefs.sound
  const menu = new Menu((action) => {
    if (action === 'sound') {
      audio.toggle()
      prefs.sound = audio.enabled
      store('sound', String(prefs.sound))
      menu.updateSound()
    } else if (action === 'fullscreen') {
      if (document.fullscreenElement) void document.exitFullscreen()
      else
        document.documentElement
          .requestFullscreen?.()
          .catch(() => menu.message('Fullscreen is unavailable in this window.'))
    } else game.action(action)
  })
  const best = Number(read('best')) || 0
  menu.show('menu', best)
  let stage: Stage
  try {
    stage = new Stage(canvas)
  } catch (error) {
    console.error(error)
    menu.message('WebGL 2 is required. Enable hardware acceleration and reload.')
    get('go').setAttribute('disabled', '')
    return
  }
  const game = new Game(canvas, stage, menu, audio, best)
  game.run()
}

// Preload the display face before painting the physical course signs.
document.fonts.load('italic 900 90px "Barlow Condensed"').then(init, init)
