import * as T from 'three'
import { Atmosphere } from '../world/Atmosphere'
import { buildCity } from '../world/City'
import { Course } from '../world/Course'
import { Scenery } from '../world/Scenery'
import { RouteArt } from '../world/RouteArt'
import { FirstPerson } from '../player/FirstPerson'
import type { Player } from '../player/Player'

export class Graphics {
  readonly renderer: T.WebGLRenderer
  readonly view = new FirstPerson()
  private scene = new T.Scene()
  private atmosphere: Atmosphere
  private route: RouteArt
  private time = 0

  constructor(canvas: HTMLCanvasElement, course: Course) {
    const renderer = this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.LinearToneMapping
    renderer.toneMappingExposure = 1.025
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.autoClear = false
    const art = new Scenery(this.scene)
    this.atmosphere = new Atmosphere(this.scene)
    buildCity(this.scene, art, course)
    this.route = new RouteArt(art, course, this.scene)
    art.finish()
    window.addEventListener('resize', this.resize)
    this.resize()
  }

  private resize = () => {
    const { innerWidth: w, innerHeight: h } = window
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(3100000 / (w * h))))
    this.renderer.setSize(w, h, false)
    this.view.camera.aspect = w / h
    this.view.camera.updateProjectionMatrix()
  }

  draw(dt: number, player: Player | null, reduced: boolean, alpha = 1, complete = false) {
    this.time += dt
    const { camera, runner } = this.view
    if (player) this.view.update(player, dt, reduced, alpha)
    else if (complete) this.view.podium(reduced ? 0 : this.time)
    else this.view.title(reduced ? 0 : this.time)
    this.atmosphere.update(camera, this.time, this.renderer)
    this.route.update(this.time)
    this.renderer.clear()
    this.renderer.render(this.scene, camera)
    if (player) {
      this.renderer.clearDepth()
      this.renderer.render(runner.scene, runner.camera)
    }
  }

  dispose() {
    window.removeEventListener('resize', this.resize)
    this.atmosphere.dispose()
    const resources = new Set<T.BufferGeometry | T.Material | T.Texture>()
    for (const scene of [this.scene, this.view.runner.scene]) scene.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      if (o instanceof T.InstancedMesh) o.dispose()
      resources.add(o.geometry)
      resources.add(o.material)
      if (o.material.map) resources.add(o.material.map)
      if (o.material.uniforms?.reflection) resources.add(o.material.uniforms.reflection.value)
    })
    resources.forEach(r => r.dispose())
    this.renderer.dispose()
  }
}

