import * as T from 'three'
import { Builder } from './geometry.ts'
import { city } from './city.ts'
import { buildRoute } from './routeArt.ts'
import { materials, sky } from './materials.ts'

export class Stage {
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(76, 1, 0.045, 520)
  readonly renderer: T.WebGLRenderer
  private sun = new T.DirectionalLight(0xfff5e5, 2.87)
  private skybox = sky()
  private animate: (time: number, position: number) => void
  private shadowS = -500
  constructor(canvas: HTMLCanvasElement) {
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    }))
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.NeutralToneMapping
    renderer.toneMappingExposure = 1.14
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate = false
    this.scene.fog = new T.FogExp2(0xc0e4fc, 0.0047)
    const hemi = new T.HemisphereLight(0xb1d5ff, 0x899ec6, 1.65)
    const fill = new T.DirectionalLight(0xfff6f0, 1.12)
    fill.position.set(18, 12, 60)
    const sun = this.sun
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 45, bottom: -45, near: 1, far: 182 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias = -0.00018
    sun.shadow.normalBias = 0.023
    sun.shadow.radius = 2.5
    this.scene.add(this.skybox, hemi, fill, sun, sun.target)
    const b = new Builder(materials(), this.scene)
    city(b)
    this.animate = buildRoute(b, this.scene)
    this.camera.rotation.order = 'YXZ'
    this.resize()
  }
  resize() {
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(2780000 / (innerWidth * innerHeight))),
    )
    this.renderer.setSize(innerWidth, innerHeight, false)
  }
  vista(t: number) {
    const c = this.camera
    c.position.set(3.39, 13.86, 46.38)
    c.rotation.set(-0.092, -(-0.644 + Math.sin(t * 0.12) * 0.005), 0, 'YXZ')
    c.fov = T.MathUtils.clamp(T.MathUtils.radToDeg(2 * Math.atan(1.075 / c.aspect)), 63, 87)
    c.updateProjectionMatrix()
  }
  finishVista() {
    const c = this.camera
    c.position.set(-9, 2.33, -665)
    c.rotation.set(-0.076, 0.62, 0, 'YXZ')
    c.fov = T.MathUtils.clamp(T.MathUtils.radToDeg(2 * Math.atan(0.98 / c.aspect)), 57, 83)
    c.updateProjectionMatrix()
  }
  draw(t: number) {
    const { position: p } = this.camera
    this.animate(t, -p.z)
    this.skybox.position.copy(p)
    if (Math.abs(this.shadowS + p.z) > 6) {
      const sunny = this.sun
      this.shadowS = -p.z
      sunny.target.position.set(p.x, p.y - 1, p.z - 12)
      sunny.position.set(-48, 62, -22).add(sunny.target.position)
      this.renderer.shadowMap.needsUpdate = true
    }
    this.renderer.render(this.scene, this.camera)
  }
  dispose() {
    const materials = new Set<T.Material>()
    this.scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        if (o instanceof T.InstancedMesh) o.dispose()
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m)
      }
    })
    for (const m of materials) {
      if ('map' in m && m.map instanceof T.Texture) m.map.dispose()
      m.dispose()
    }
    this.sun.shadow.dispose()
    this.renderer.dispose()
  }
}
