import './style.css'
import { View } from './view'
import { Runner, clamp, dt, type Action } from './runner'
import { Sound } from './sound'
import { checks, nearby, pads, walls, finish } from './course'

const el = (id: string) => document.getElementById(id)!
const input = (id: string) => el(id) as HTMLInputElement
const load = (key: string, fallback: string) => {
  try {
    return localStorage.getItem('rush.' + key) ?? fallback
  } catch {
    return fallback
  }
}
const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem('rush.' + key, String(value))
  } catch {
    /* Private browsing */
  }
}
const sound = new Sound(),
  view = new View()
const keys = new Set<string>(),
  taps = new Set<string>()
const player = new Runner()
player.sound = handleAction
let state = 'menu',
  parent = 'menu',
  announcedUntil = 0,
  message = '',
  locked = false
let best = Number(load('best', '0'))
const canvas = document.querySelector('canvas')!
const sensitivity = input('sensitivity'),
  motion = input('motion'),
  audio = input('audio')
sensitivity.value = load('sensitivity', '1')
motion.checked = load('motion', 'false') === 'true'
audio.checked = load('sound', 'true') === 'true'
function settings() {
  sound.enabled = audio.checked
  el('value').textContent = Number(sensitivity.value).toFixed(1) + '×'
  el('sound').querySelector('span')!.textContent = audio.checked ? 'Sound on' : 'Sound off'
  el('sound')
    .querySelector('use')!
    .setAttribute('href', audio.checked ? '#speaker' : '#mute')
  save('motion', motion.checked)
  save('sensitivity', sensitivity.value)
  save('sound', audio.checked)
}
settings()
for (const field of [sensitivity, motion, audio]) field.oninput = settings
el('sound').onclick = () => {
  audio.checked = !audio.checked
  settings()
}

function format(seconds: number) {
  const n = Math.floor(seconds * 100)
  const two = (i: number) => String(i).padStart(2, '0')
  return two(Math.floor(n / 6000)) + ':' + two(Math.floor(n / 100) % 60) + '.' + two(n % 100)
}
function handleAction(action: Action) {
  if (action === 'reset') {
    view.reset()
    message = 'Checkpoint restored'
    announcedUntil = player.elapsed + 1
    return
  }
  sound.play(action)
  if (action === 'checkpoint') {
    message = 'Checkpoint   /   0' + (player.checkpoint + 1)
    announcedUntil = player.elapsed + 1.65
  }
  if (action === 'finish') {
    best = best ? Math.min(best, player.elapsed) : player.elapsed
    save('best', best)
    el('total').textContent = format(player.elapsed)
    el('best').textContent = format(best)
    show('finish')
  }
}
function show(next: string) {
  keys.clear()
  taps.clear()
  if (next === 'menu' || next === 'pause') parent = next
  state = next
  el('overlay').classList.toggle('home', next === 'menu')
  el('overlay').hidden = next === 'run'
  el('hud').hidden = next !== 'run'
  document.querySelectorAll('section').forEach((s) => (s.hidden = s.id !== next))
  if (next !== 'run') {
    if (document.pointerLockElement) document.exitPointerLock()
    sound.speed(0)
  }
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}
function lock() {
  try {
    canvas.requestPointerLock()?.catch(() => {
      locked = false
    })
  } catch {
    locked = false
  }
}
function run(restart = true) {
  if (restart) {
    player.respawn(true)
    announcedUntil = 0
  }
  show('run')
  sound.start()
  lock()
}
for (const id of ['start', 'again', 'restart']) el(id).onclick = () => run()
el('resume').onclick = () => run(false)
document
  .querySelectorAll<HTMLButtonElement>('[data-to]')
  .forEach((b) => (b.onclick = () => show(b.dataset.to!)))
document.querySelectorAll<HTMLButtonElement>('.back').forEach((b) => (b.onclick = () => show(parent)))
canvas.onclick = () => {
  if (state === 'run' && !locked) lock()
}
document.addEventListener('pointerlockchange', () => {
  const wasLocked = locked
  locked = document.pointerLockElement === canvas
  if (wasLocked && !locked && state === 'run') show('pause')
  if (locked && state !== 'run') document.exitPointerLock()
})
document.addEventListener('mousemove', (event) => {
  if (state !== 'run' || (!locked && !event.buttons)) return
  const scale = Number(sensitivity.value) * 0.0021
  player.yaw += event.movementX * scale
  player.pitch = clamp(player.pitch - event.movementY * scale, -1.5, 1.5)
})
window.addEventListener('blur', () => {
  if (state === 'run') show('pause')
})
window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && !event.repeat) {
    if (state === 'run') show('pause')
    else if (state === 'controls' || state === 'settings') show(parent)
    return
  }
  if (state !== 'run') return
  if (!event.altKey && !event.metaKey) event.preventDefault()
  if (event.code === 'KeyR' && !event.repeat) {
    player.respawn()
  }
  keys.add(event.code)
  if (!event.repeat) taps.add(event.code)
})
window.addEventListener('keyup', (event) => keys.delete(event.code))

function hint() {
  const p = player
  if (p.wallSide) return 'Space   ·   Jump off wall'
  if (!p.grounded || p.climb || p.slide) return ''
  if (p.d < 3) return 'W A S D   ·   Move     /     Shift   ·   Sprint'
  if (p.d > finish - 22) return 'Cross the red gate'
  if (walls.some((w) => w.d - p.d < 18 && w.d > p.d)) return 'Sprint + Space   ·   Jump from the red plate'
  for (const b of nearby(p.d + 6)) {
    if (b.near < p.d - 0.3 || b.near > p.d + 10) continue
    if (b.kind === 'vault') return 'E   ·   Vault near the barrier'
    if (b.kind === 'duct') return 'C or Ctrl   ·   Slide under'
  }
  if (pads.some((a) => a.d - p.d < 12 && a.d > p.d)) return 'Sprint + hold Space at the edge'
  return ''
}
const down = (key: string) => keys.has(key) || taps.has(key)
let last = performance.now(),
  acc = 0,
  lastMenu = 0
function frame(now: number) {
  const delta = Math.min(0.1, (now - last) / 1000)
  last = now
  if (state === 'run') {
    acc += delta
    const control = {
      forward: Number(down('KeyW')) - Number(down('KeyS')),
      right: Number(down('KeyD')) - Number(down('KeyA')),
      sprint: down('ShiftLeft') || down('ShiftRight'),
      jump: down('Space'),
      vault: down('KeyE'),
      duck: down('KeyC') || down('ControlLeft') || down('ControlRight'),
    }
    if (acc >= dt) taps.clear()
    while (acc >= dt) {
      player.step(control)
      acc -= dt
    }
    if (!player.complete) {
      sound.speed(player.speed)
      el('timer').textContent = format(player.elapsed)
      const stage = '0' + (player.checkpoint + 1) + '   /   ' + checks[player.checkpoint].name
      if (el('stage').textContent !== stage) el('stage').textContent = stage
      const tip = hint()
      if (el('hint').textContent !== tip) el('hint').textContent = tip
      el('notice').style.opacity = player.elapsed < announcedUntil ? '1' : '0'
      if (el('notice').textContent !== message) el('notice').textContent = message
    }
  }
  if (state === 'run' || now - lastMenu > 33) {
    view.render(
      player,
      now * 0.001,
      delta,
      parent === 'menu' && state !== 'run' && state !== 'finish',
      motion.checked,
    )
    lastMenu = now
  }
  requestAnimationFrame(frame)
}
show('menu')
requestAnimationFrame(frame)
