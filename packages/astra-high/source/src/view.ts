import * as T from 'three'
import { Runner, clamp } from './runner'
import { scenery } from './scenery'

export class View {
  private renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  private scene = new T.Scene()
  private camera = new T.PerspectiveCamera(75, 1, 0.045, 870)
  private sun = new T.DirectionalLight(0xfff9ef, 3.16)
  private wave = scenery(this.scene)
  private arms = [-1, 1].map((side) => arm(side))
  private eye = 1.62
  private roll = 0
  private speed = 0
  constructor() {
    const { renderer, scene, camera, sun } = this
    document.body.prepend(renderer.domElement)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.toneMapping = T.LinearToneMapping
    scene.background = new T.Color(0xc9e9ff)
    scene.fog = new T.FogExp2(0xc9e9ff, 0.00565)
    scene.add(new T.HemisphereLight(0xadd7ff, 0x869ec8, 1.52), sun, sun.target, camera)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 165 })
    sun.shadow.normalBias = 0.025
    sun.shadow.bias = -0.00023
    sun.shadow.radius = 2.5
    camera.rotation.order = 'YXZ'
    camera.add(...this.arms)
    const resize = () => {
      camera.aspect = innerWidth / innerHeight
      renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, Math.sqrt(3100000 / (innerWidth * innerHeight))))
      renderer.setSize(innerWidth, innerHeight)
      camera.updateProjectionMatrix()
    }
    resize()
    window.addEventListener('resize', resize)
  }
  reset() {
    this.eye = 1.62
    this.speed = this.roll = 0
  }
  render(p: Runner, t: number, dt: number, menu: boolean, reduced: boolean) {
    const { camera, sun, scene, renderer } = this
    if (menu) {
      camera.position.set(-4.65, 4.56, -24.05)
      camera.rotation.set(-0.067, -0.316, 0)
      camera.fov = clamp(59 / Math.min(1, camera.aspect / 1.62), 59, 78)
    } else {
      const f = 1 - Math.exp(-dt * 13),
        motion = reduced ? 0.18 : 1
      this.eye += (p.height - 0.18 - this.eye) * (1 - Math.exp(-dt * 19))
      this.speed += (p.speed - this.speed) * f
      const lean = (p.vx * Math.cos(p.yaw) - p.vd * Math.sin(p.yaw)) * 0.0026
      this.roll += ((-p.wallSide * 0.142 - lean + (p.slide ? 0.043 : 0)) * motion - this.roll) * f
      const bob =
        p.grounded && p.height > 1.5 ? Math.sin(p.stride * 2) * Math.min(1, this.speed * 0.1) * 0.031 : 0
      const vault = p.climb ? Math.sin(Math.PI * p.climb.t) : 0
      camera.position.set(
        p.x,
        p.y + Math.min(this.eye, p.height + 0.106) + (bob - p.impact - 0.32 * vault) * motion,
        -p.d,
      )
      camera.rotation.set(p.pitch + motion * (p.impact * 0.18 - vault * 0.055), -p.yaw, this.roll)
      camera.fov = 74 + motion * (clamp((this.speed - 5) * 1.14, 0, 8) + vault * 1.35)
      this.arms.forEach((arm, i) => {
        const side = i ? 1 : -1
        const pump = Math.sin(p.stride) * side * clamp((this.speed - 6) / 4, 0, 1) * motion
        const raise = Math.max(vault, p.wallSide === side ? 1 : 0, p.slide ? 0.73 : 0)
        arm.position.set(
          side * (0.31 + 0.08 * raise),
          -0.506 + pump * 0.095 + 0.22 * raise,
          -0.44 - pump * 0.064 - 0.12 * raise,
        )
        arm.rotation.set(0.16 - 0.48 * raise, side * 0.06, side * (0.1 + raise * 0.33))
      })
    }
    for (const arm of this.arms) arm.visible = !menu
    camera.updateProjectionMatrix()
    const z = Math.round(camera.position.z / 2) * 2 - 10
    sun.target.position.set(0, 0, z)
    sun.position.set(46, 70, z - 51)
    this.wave(t, camera)
    renderer.render(scene, camera)
  }
}

function arm(side: number) {
  const group = new T.Group()
  const cloth = new T.MeshLambertMaterial({ color: 0x1a2533 })
  const glove = new T.MeshLambertMaterial({ color: 0xf51629 })
  function piece(x: number, y: number, z: number, w: number, h: number, l: number, material: T.Material) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, l), material)
    m.position.set(x, y, z)
    group.add(m)
    return m
  }
  piece(0, -0.09, 0.14, 0.1, 0.105, 0.34, cloth).rotation.x = 0.49
  piece(0, -0.025, 0.026, 0.112, 0.119, 0.075, glove).rotation.x = 0.49
  piece(0, 0.016, -0.04, 0.108, 0.095, 0.118, glove)
  for (let j = 0; j < 4; j++)
    piece(
      (j - 1.5) * 0.026,
      0.021,
      -0.122,
      0.024,
      0.049,
      0.09 - j * 0.007,
      j === 3 ? cloth : glove,
    ).rotation.x = -0.35
  piece(-side * 0.061, 0.005, -0.061, 0.045, 0.05, 0.084, cloth).rotation.y = side * 0.52
  return group
}
