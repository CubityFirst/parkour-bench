import * as T from 'three'
import { blend, clamp, Player, SPRINT } from './Player'
import { finish } from '../world/Course'

/** A small view model in camera space, rendered after the world. */
class Runner {
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(70, 1, .015, 10)
  private hands: T.Group[] = []
  private legs: T.Group[] = []
  private fingers: T.Group[] = []
  private materials = new Map<number, T.MeshLambertMaterial>()
  private round = new T.SphereGeometry(1, 10, 8)
  private cuff = new T.CylinderGeometry(1, 1, 1, 16)
  private slide = 0
  private pace = 0
  private reach = 0

  constructor() {
    this.scene.add(new T.HemisphereLight(0xe6f2ff, 0x95abc8, 1.85))
    const light = new T.DirectionalLight(0xfff6ec, 2.8)
    light.position.set(-4, 6, 1)
    this.scene.add(light)
    const ink = 0x131e2e, red = 0xff1226, rubber = 0x253141, white = 0xf2f5fa, skin = 0xce8967
    for (const s of [-1, 1]) {
      const arm = new T.Group()
      this.scene.add(arm)
      this.hands.push(arm)
      this.part(arm, white, 0, -.194, 0, .078, .203, .079)
      this.part(arm, ink, 0, -.013, 0, .06, .083, .06, true)
      this.part(arm, red, 0, -.038, 0, .061, .009, .061, true)
      this.part(arm, ink, 0, .056, 0, .067, .088, .043)
      this.part(arm, red, 0, .076, .019, .068, .066, .031)
      this.part(arm, rubber, 0, .056, .045, .028, .016, .006)
      this.part(arm, white, 0, .056, .051, .017, .004, .002)
      this.part(arm, rubber, -s * .053, .058, -.018, .028, .045, .027).rotation.z = s * .36
      this.part(arm, skin, -s * .063, .097, -.035, .018, .031, .019).rotation.x = -.75
      for (let i = 0; i < 4; i++) {
        const finger = new T.Group()
        arm.add(finger)
        this.fingers.push(finger)
        const len = [.044, .049, .045, .038][i]
        finger.position.set(s * (.032 * i - .048), .117 - (i === 3 ? .009 : 0), .002)
        this.part(finger, i < 3 ? red : rubber, 0, .013, 0, .018, .029, .02)
        this.part(finger, rubber, 0, .032, -.004, .0165, .014, .016)
        this.part(finger, skin, 0, len + .006, -.012, .014, len * .64, .015).rotation.x = -.37
        this.part(finger, skin, 0, len * 1.63, -.026, .013, len * .46, .013).rotation.x = -.82
      }
      const leg = new T.Group()
      this.legs.push(leg)
      this.scene.add(leg)
      this.part(leg, 0xe8edf8, 0, -.032, .32, .119, .132, .465).rotation.x = .19
      this.part(leg, 0xa9bdd8, 0, 0, .11, .096, .094, .13)
      this.part(leg, ink, 0, .012, 0, .092, .113, .136)
      this.part(leg, ink, 0, .136, -.046, .1, .156, .099).rotation.x = -.28
      this.part(leg, red, 0, .136, .001, .103, .141, .069).rotation.x = -.26
      this.part(leg, rubber, 0, .041, .086, .088, .031, .034)
      for (let i = 0; i < 4; i++) this.part(leg, rubber, 0, .096 + i * .027, .079 - i * .006, .058, .007, .01)
    }
  }

  private part(parent: T.Group, color: number, x: number, y: number, z: number,
    w: number, h: number, d: number, band = false) {
    if (!this.materials.has(color)) this.materials.set(color, new T.MeshLambertMaterial({ color }))
    const mesh = new T.Mesh(band ? this.cuff : this.round, this.materials.get(color))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }

  update(p: Player, dt: number, aspect: number, reduced: boolean) {
    if (this.camera.aspect !== aspect) {
      this.camera.aspect = aspect
      this.camera.updateProjectionMatrix()
    }
    const width = clamp(aspect / 1.64, .6, 1.2)
    this.slide = blend(this.slide, p.low ? 1 : 0, 13, dt)
    this.pace = blend(this.pace, clamp(p.speed / SPRINT, 0, 1), 12, dt)
    this.reach = blend(this.reach, p.climb ? 1 : 0, p.climb ? 22 : 10, dt)
    const fall = !p.grounded && !p.climb ? clamp(-p.v.y / 13, 0, 1) : 0
    const lookDown = clamp((-p.pitch - .8) * 1.9, 0, 1)
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1
      const hand = this.hands[i]
      const leg = this.legs[i]
      const forward = s * Math.cos(p.stride * Math.PI) * this.pace * (reduced ? .33 : 1)
      const brace = p.wallSide === s ? 1 : 0
      const reach = Math.max(this.reach, brace * .72, fall * .56)
      hand.position.set(s * (.269 - forward * .074 + brace * .067) * width,
        -.416 + .058 * this.pace + .055 * forward + .155 * reach + .09 * lookDown - this.slide * .14,
        -.325 - .052 * forward - .105 * reach)
      hand.rotation.set(-.55 - .4 * reach, s * .78, s * (.42 + .11 * forward - .39 * brace), 'ZXY')
      hand.scale.setScalar(.92)
      leg.visible = this.slide > .04 || lookDown > .14
      leg.position.set(s * (.125 + .038 * this.slide), -.98 + .412 * this.slide + .48 * lookDown,
        -.85 - .14 * this.slide + forward * .11)
      leg.rotation.set(-.09 - lookDown * .44, s * -.12, -s * .16)
    }
    this.fingers.forEach(f => { f.rotation.x = -1.51 + Math.max(fall, this.reach, Math.abs(p.wallSide)) * 1.35 })
  }
}

export class FirstPerson {
  readonly camera = new T.PerspectiveCamera(72, 1, .035, 940)
  readonly runner = new Runner()
  private height = 1.62
  private roll = 0
  private bob = 0
  private climb = 0

  reset() {
    this.height = 1.62
    this.roll = this.bob = this.climb = 0
    this.camera.fov = 72
    this.camera.updateProjectionMatrix()
  }

  title(time: number) {
    const c = this.camera
    c.fov = 62 + Math.max(0, 1.6 - c.aspect) * 20
    c.position.set(3.16 + .13 * Math.sin(time * .156), 3.31 + .038 * Math.sin(time * .32), -7.05)
    c.rotation.set(-.106, .679 + .014 * Math.sin(time * .108), -.036, 'YXZ')
    c.updateProjectionMatrix()
  }

  podium(time: number) {
    const c = this.camera
    c.fov = 56 + Math.max(0, 1.6 - c.aspect) * 18
    c.position.set(finish.x + 2.5 + .21 * Math.sin(time * .15), finish.y + 3.32, -finish.z + 14.2)
    c.rotation.set(-.138, .535, .017, 'YXZ')
    c.updateProjectionMatrix()
  }

  update(p: Player, dt: number, reduced: boolean, alpha: number) {
    const speed = Math.min(1, p.speed / SPRINT)
    const effect = reduced ? .14 : 1
    const target = 72 + effect * (Math.max(0, speed - .45) * 10 + (p.wallSide ? 2 : 0))
    const c = this.camera
    c.fov = blend(c.fov, target, 6.7, dt)
    c.updateProjectionMatrix()
    this.bob = blend(this.bob, p.grounded && !p.low ? speed : 0, 12, dt)
    this.height = blend(this.height, p.low ? .69 : 1.62, p.low ? 24 : 14, dt)
    const sideSpeed = p.v.x * Math.cos(p.yaw) - p.v.z * Math.sin(p.yaw)
    const roll = -sideSpeed * .0038 - p.wallSide * .166 - (p.low ? .046 : 0)
    this.roll = blend(this.roll, roll, 9.8, dt)
    this.climb = blend(this.climb, p.climb ? Math.sin(Math.PI * p.climb.time / p.climb.duration) : 0, 17, dt)
    const phase = p.stride * Math.PI
    const sway = .022 * Math.cos(phase) * this.bob * effect
    const lift = (.035 * Math.sin(phase * 2) * this.bob - p.impact * .168) * effect
    const h = p.low && this.height > 1.07 && !p.world.clear(p.p, this.height + .07) ? 1.07 : this.height
    c.position.set(
      T.MathUtils.lerp(p.last.x, p.p.x, alpha) + sway * Math.cos(p.yaw),
      T.MathUtils.lerp(p.last.y, p.p.y, alpha) + h + lift - this.climb * .24,
      -T.MathUtils.lerp(p.last.z, p.p.z, alpha) + sway * Math.sin(p.yaw),
    )
    c.rotation.set(p.pitch - (p.impact * .035 + this.climb * .084) * effect,
      -p.yaw, (this.roll + .009 * this.bob * Math.sin(phase) + this.climb * .068) * effect, 'YXZ')
    this.runner.update(p, dt, c.aspect, reduced)
  }
}

