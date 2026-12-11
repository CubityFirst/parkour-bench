import * as T from 'three'
import './style.css'
import { buildWorld } from './world'
import { AudioFX } from './audio'
import { Player } from './player'
import { gaps, hazards, names, end, start } from './level'

const el = (id: string) => document.getElementById(id)!
const view = el('view') as HTMLCanvasElement
const renderer = new T.WebGLRenderer({
  canvas: view,
  antialias: true,
  powerPreference: 'high-performance',
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.toneMapping = T.LinearToneMapping
renderer.toneMappingExposure = 0.98
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(72, 1, 0.04, 500)
scene.add(cam)
const updateWorld = buildWorld(scene)
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.setSize(innerWidth, innerHeight, false)
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)

const audio = new AudioFX()
let noticeTime = 0
function message(text: string) {
  el('notice').textContent = text
  noticeTime = 1.65
}
const p = new Player((id) => {
  audio.play(id)
  if (id === 'checkpoint') message('CHECKPOINT  0' + (p.cp + 1))
})
const arms = [-1, 1].map((side) => {
  const arm = new T.Group()
  for (const [r, h, y, color] of [
    [0.071, 0.39, -0.22, 0x142333],
    [0.075, 0.075, -0.055, 0xee1229],
    [0.069, 0.14, 0.03, 0x222b35],
  ]) {
    const part = new T.Mesh(
      new T.CylinderGeometry(r, r * 0.89, h, 8),
      new T.MeshStandardMaterial({ color }),
    )
    part.position.y = y
    arm.add(part)
  }
  arm.rotation.set(-0.85, 0, side * 0.35)
  cam.add(arm)
  return arm
})
let eye = 1.62,
  roll = 0
const sens = el('sens') as HTMLInputElement,
  motion = el('motion') as HTMLSelectElement
sens.value = localStorage.skySens || 100
motion.value = localStorage.skyMotion || 'Full'
sens.oninput = () => {
  localStorage.skySens = sens.value
  document.querySelector('output')!.value = sens.value + '%'
}
sens.dispatchEvent(new Event('input'))
motion.onchange = () => (localStorage.skyMotion = motion.value)
function camera(dt: number) {
  const smooth = 1 - Math.exp(-dt * 13),
    scale = motion.value === 'Full' ? 1 : 0.17
  const bob = Math.min(1, p.speed / 8) * Number(p.ground && !p.low)
  eye += ((p.low ? 0.73 : 1.62) - eye) * smooth
  const strafe = p.vx * Math.cos(p.yaw) - p.vs * Math.sin(p.yaw)
  roll += ((-p.wall * 0.135 - strafe * 0.003) * scale - roll) * smooth
  cam.rotation.set(p.pitch - p.impact * 0.14 * scale, -p.yaw, roll, 'YXZ')
  cam.position.set(
    p.x,
    p.y +
      (p.low && !p.clear(p.x, p.s, p.y, eye + 0.08) ? 0.73 : eye) +
      scale * (Math.sin(p.stride * 2) * 0.023 * bob - p.impact),
    -p.s,
  )
  cam.fov += (74 + Math.max(0, p.speed - 5) * 1.45 * scale - cam.fov) * smooth
  arms.forEach((a, i) => {
    const side = i ? 1 : -1,
      reach = p.climb ? Math.sin(p.climb.t * Math.PI) : 0
    a.visible = true
    a.position.set(
      side * (0.32 - 0.08 * reach),
      -0.59 +
        reach * 0.36 +
        scale * (p.speed > 7 ? 0.14 + side * Math.sin(p.stride) * 0.094 : 0),
      -0.48,
    )
  })
}
type Mode = 'menu' | 'play' | 'pause' | 'finish'
let mode: Mode = 'menu',
  time = 0,
  acc = 0,
  last = performance.now()
const menu = document.querySelector('main')!,
  play = el('play'),
  keys = new Set<string>()
let press = false
const format = (t: number) =>
  [Math.floor(t / 60), Math.floor(t % 60), Math.floor((t * 100) % 100)]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
function help(open: boolean) {
  el('panel').hidden = open
  el('help').hidden = !open
}
document.querySelector('dl')!.innerHTML = Object.entries({
  Move: 'W A S D',
  Look: 'Mouse',
  Sprint: 'Shift',
  Jump: 'Space',
  Slide: 'Ctrl / C',
  Vault: 'E',
  'Reset checkpoint': 'R',
  Pause: 'Esc',
})
  .map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>')
  .join('')
el('controls').onclick = () => help(true)
el('back').onclick = () => help(false)
function stop(done = false) {
  if (mode !== 'play') return
  mode = done ? 'finish' : 'pause'
  keys.clear()
  press = false
  audio.speed(0)
  if (document.pointerLockElement) document.exitPointerLock()
  menu.hidden = false
  el('hud').hidden = true
  document.querySelector('h1')!.innerHTML = done
    ? 'LEVEL <span>COMPLETE</span>'
    : 'PAUSED'
  play.firstElementChild!.textContent = done ? 'Restart' : 'Resume'
  if (done) {
    const best = Math.min(time, Number(localStorage.skyBest) || Infinity)
    localStorage.skyBest = best
    audio.play('finish')
    el('results').textContent =
      'Time  ' + format(time) + '   /   Best  ' + format(best)
  }
}
function capture() {
  try {
    view.requestPointerLock()?.catch(() => message('DRAG TO LOOK'))
  } catch {
    message('DRAG TO LOOK')
  }
}
play.onclick = () => {
  if (mode !== 'pause') {
    time = 0
    p.reset(0)
    message('FOLLOW THE RED MARKERS')
  }
  audio.init()
  mode = 'play'
  menu.hidden = true
  el('hud').hidden = false
  last = performance.now()
  acc = 0
  capture()
}
view.onclick = () => {
  if (mode === 'play' && !document.pointerLockElement) capture()
}
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement) stop()
})
window.addEventListener('blur', () => stop())
window.addEventListener('mousemove', (e) => {
  if (mode !== 'play' || (!document.pointerLockElement && !(e.buttons & 1)))
    return
  const k = Number(sens.value) * 0.000021
  p.yaw += e.movementX * k
  p.pitch = T.MathUtils.clamp(p.pitch - e.movementY * k, -1.48, 1.48)
})
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    help(false)
    stop()
    return
  }
  if (mode !== 'play') return
  e.preventDefault()
  keys.add(e.code)
  if (!e.repeat && e.code === 'Space') press = true
  if (!e.repeat && e.code === 'KeyR') {
    p.reset()
    message('CHECKPOINT RESET')
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
const held = (code: string) => keys.has(code)
function step(dt: number) {
  p.tick(dt, {
    forward: +held('KeyW') - +held('KeyS'),
    right: +held('KeyD') - +held('KeyA'),
    sprint: held('ShiftLeft') || held('ShiftRight'),
    slide: held('KeyC') || held('ControlLeft') || held('ControlRight'),
    jump: held('Space'),
    press,
    vault: held('KeyE'),
  })
  press = false
  time += dt
  noticeTime -= dt
  if (p.s >= 620 && p.ground && Math.abs(p.x) < 5) stop(true)
}
function hud() {
  if (noticeTime <= 0) el('notice').textContent = ''
  el('clock').textContent = format(time)
  el('section').textContent =
    '0' + (p.cp + 1) + ' / ' + names[p.cp].toUpperCase()
  el('speed').textContent = Math.round(p.speed * 3.6) + ' KM/H'
  el('progress').style.width = Math.max(0, p.s / 6.2) + '%'
  const obj = hazards.find((b) => start(b) - p.s < 13 && end(b) > p.s)
  const bridge =
    p.s > 232 && p.s < 251
      ? 'Move right onto the bridge'
      : p.s > 353 && p.s < 378
        ? 'Move left onto the bridge'
        : ''
  const gap = gaps.find((b) => end(b) > p.s && end(b) - p.s < 11)
  el('hint').textContent =
    obj?.kind === 'wall'
      ? p.wall
        ? 'Keep sprinting along the wall'
        : 'SHIFT + SPACE   Jump alongside the wall'
      : obj?.kind === 'duct'
        ? 'Hold C   Slide under the duct'
        : obj?.kind === 'vault'
          ? 'Hold E   Vault'
          : gap
            ? 'SHIFT + SPACE   Hold jump at the edge'
            : bridge
              ? bridge
              : p.s < 6
                ? 'W A S D   Move     /     SHIFT   Sprint'
                : p.s > 600
                  ? 'Cross the red finish line'
                  : ''
  audio.speed(p.speed)
}
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  if (mode === 'play') {
    acc += dt
    while (acc >= 1 / 120 && mode === 'play') {
      step(1 / 120)
      acc -= 1 / 120
    }
    camera(dt)
    if (!menu.hidden) audio.speed(0)
    else hud()
  } else if (mode === 'menu') {
    cam.position.set(-5.55, 2.22, -12.55)
    cam.rotation.set(-0.1, -0.73, 0, 'YXZ')
    cam.fov = 63
    arms.forEach((a) => (a.visible = false))
  }
  cam.updateProjectionMatrix()
  updateWorld(cam)
  renderer.render(scene, cam)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
