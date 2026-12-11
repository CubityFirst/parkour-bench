import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Runner, clamp, smooth } from './runner.ts'

// Camera-space forearms and shoes render in a separate depth layer so a
// narrow passage cannot hide half a glove inside a wall.
class Body {
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(68, 1, 0.01, 3)
  hands: T.Group[] = []
  shoes: T.Group[] = []
  private ink = new T.MeshLambertMaterial({ color: 0x17202c })
  private graphite = new T.MeshLambertMaterial({ color: 0x384b5c })
  private red = new T.MeshLambertMaterial({ color: 0xf31a30 })
  private cloth = new T.MeshLambertMaterial({ color: 0xf2f6ff })
  private box = new RoundedBoxGeometry(1, 1, 1, 2, 0.17)
  private lift = 0
  private slide = 0
  constructor() {
    this.scene.add(new T.HemisphereLight(0xe2f5ff, 0x7898c0, 1.85))
    const light = new T.DirectionalLight(0xfff7ee, 2.5)
    light.position.set(-3, 6, -2)
    this.scene.add(light)
    const part = (
      group: T.Group,
      m: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) => {
      const piece = new T.Mesh(this.box, m)
      piece.position.set(x, y, z)
      piece.scale.set(w, h, d)
      group.add(piece)
      return piece
    }
    for (const side of [-1, 1]) {
      const hand = new T.Group()
      part(hand, this.cloth, 0, -0.176, 0.12, 0.116, 0.31, 0.123).rotation.x = -0.55
      part(hand, this.ink, 0, -0.047, 0.04, 0.112, 0.081, 0.114).rotation.x = -0.5
      part(hand, this.red, 0, -0.026, 0.026, 0.117, 0.036, 0.118).rotation.x = -0.5
      hand.scale.setScalar(0.87)
      part(hand, this.ink, 0, 0.031, -0.012, 0.084, 0.093, 0.103).rotation.x = -0.39
      const back = part(hand, this.red, side * 0.012, 0.038, 0.012, 0.078, 0.082, 0.063)
      back.rotation.x = -0.42
      for (let j = 0; j < 3; j++) {
        const k = 0.062 - j * 0.012
        const stripe = part(
          hand,
          this.cloth,
          0.012 * side,
          k,
          0.038 + j * 0.005,
          0.039 - j * 0.005,
          0.004,
          0.009,
        )
        stripe.rotation.z = -side * 0.18
        stripe.rotation.x = -0.42
      }
      for (let j = 0; j < 4; j++) {
        const y = 0.083 - j * 0.024,
          z = -0.061 - j * 0.01
        part(
          hand,
          j === 0 ? this.red : this.graphite,
          0.011 * side,
          y,
          z,
          0.062,
          0.023,
          0.077,
        ).rotation.x = -0.34
        part(hand, this.ink, -side * 0.024, y + 0.004, z - 0.005, 0.028, 0.022, 0.062).rotation.x = -0.32
        part(hand, this.ink, -side * 0.034, y - 0.001, z + 0.034, 0.026, 0.02, 0.036).rotation.x = -0.4
      }
      const thumb = part(hand, this.ink, -side * 0.041, 0.069, -0.013, 0.034, 0.083, 0.041)
      thumb.rotation.x = -0.82
      part(hand, this.red, -side * 0.042, 0.095, -0.045, 0.034, 0.038, 0.04).rotation.x = -0.8
      this.scene.add(hand)
      this.hands.push(hand)

      const leg = new T.Group()
      part(leg, this.cloth, 0, -0.051, 0.27, 0.183, 0.177, 0.5).rotation.x = 0.22
      part(leg, this.ink, 0, 0.02, 0.01, 0.133, 0.156, 0.18)
      part(leg, this.red, 0, 0.103, -0.024, 0.137, 0.19, 0.188).rotation.x = -0.28
      part(leg, this.ink, 0, 0.18, -0.064, 0.14, 0.117, 0.15).rotation.x = -0.33
      part(leg, this.cloth, 0, 0.025, 0.09, 0.143, 0.046, 0.052)
      for (let k = 0; k < 4; k++) {
        const lace = part(leg, this.ink, 0, 0.06 + k * 0.021, 0.069 - k * 0.006, 0.085, 0.008, 0.012)
        lace.rotation.z = k % 2 === 0 ? -0.14 : 0.14
      }
      part(leg, this.graphite, side * 0.059, 0.102, -0.015, 0.027, 0.24, 0.192).rotation.x = -0.27
      this.scene.add(leg)
      this.shoes.push(leg)
    }
  }
  draw(r: T.WebGLRenderer, runner: Runner, dt: number, reduced: boolean) {
    const travel = runner.climb
    const reach = travel ? Math.sin((Math.PI * travel.time) / travel.duration) : 0
    const run = clamp((runner.speed - 6) / 4, 0, 1)
    this.lift = smooth(
      this.lift,
      runner.wallSide ? 0.86 : travel ? 1 : runner.grounded ? run : 0.58,
      16,
      dt,
    )
    this.slide = smooth(this.slide, runner.low ? 1 : 0, 15, dt)
    if (this.slide < 0.02 && this.lift < 0.02 && !travel) return
    for (let j = 0; j < 2; j++) {
      const side = j * 2 - 1
      const swing = side * Math.sin(runner.stride * Math.PI) * (reduced ? 0.34 : 1)
      const hand = this.hands[j]
      const brace = runner.wallSide === side ? 1 : 0
      const pump = swing * this.lift * (1 - reach)
      hand.position.set(
        side * (0.36 - pump * 0.059 - reach * 0.13 + brace * 0.063),
        -0.55 + this.lift * 0.159 + pump * 0.075 + reach * 0.149 + brace * 0.15 - this.slide * 0.26,
        -0.44 - pump * 0.071 - reach * 0.17,
      )
      hand.rotation.set(-0.27 + reach * 0.36, side * 0.59, side * (0.52 + reach * 0.24 - 0.2 * pump))
      const shoe = this.shoes[j]
      shoe.position.set(side * 0.142, -0.99 + 0.55 * this.slide, -0.73 + j * 0.09)
      shoe.rotation.set(0.12, side * -0.11, -side * 0.16)
      shoe.visible = this.slide > 0.02
    }
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
    r.autoClear = false
    r.clearDepth()
    r.render(this.scene, this.camera)
    r.autoClear = true
  }
  dispose() {
    for (const item of [this.box, this.ink, this.graphite, this.cloth, this.red]) item.dispose()
  }
}

export class FirstPerson {
  private roll = 0
  private eye = 1.62
  private fov = 76
  private bob = 0
  readonly body = new Body()
  reset() {
    this.roll = this.bob = 0
    this.eye = 1.62
    this.fov = 76
  }
  update(c: T.PerspectiveCamera, p: Runner, dt: number, reduced: boolean) {
    const amount = reduced ? 0.1 : 1
    const speed = clamp(p.speed / 10.6, 0, 1)
    const strafe = (p.vx * Math.cos(p.yaw) - p.vs * Math.sin(p.yaw)) / 10.6
    const climb = p.climb
    const reach = climb ? Math.sin((Math.PI * climb.time) / climb.duration) : 0
    this.eye = smooth(this.eye, p.low ? 0.68 : 1.62, p.low ? 21 : 13, dt)
    // Hard cap during crouch entry keeps the lens below a duct even at point blank range.
    this.eye = Math.min(this.eye, p.underDuct ? 1.06 : 1.62)
    this.roll = smooth(this.roll, -p.wallSide * 0.155 - strafe * 0.036 + reach * 0.023, 10, dt)
    this.fov = smooth(this.fov, 76 + amount * (speed * speed * 9 + (p.low ? 3 : 0)), 6, dt)
    this.bob = smooth(this.bob, p.grounded && !p.low ? speed : 0, 12, dt)
    const step = p.stride * Math.PI
    const sway = this.bob * Math.cos(step) * 0.029 * amount
    const offset = amount * (Math.sin(step * 2) * 0.032 * this.bob - p.impact) - reach * 0.32
    c.position.set(p.x + sway * Math.cos(p.yaw), p.y + this.eye + offset, -p.s + sway * Math.sin(p.yaw))
    c.rotation.set(p.pitch - amount * (reach * 0.08 + p.impact * 0.15), -p.yaw, this.roll * amount, 'YXZ')
    c.fov = this.fov
    c.updateProjectionMatrix()
  }
}
