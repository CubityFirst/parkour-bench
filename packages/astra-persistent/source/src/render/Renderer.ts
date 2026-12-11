import {
  Color, DirectionalLight, FogExp2, HemisphereLight, NeutralToneMapping, PCFSoftShadowMap,
  PerspectiveCamera, Quaternion, Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three'

export class Renderer {
  readonly gl: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(76, 1, 0.045, 1200)
  readonly sun = new DirectionalLight(0xfff9f2, 2.97)
  readonly slow: boolean
  private inRun = false
  private pixelScale = 1
  private frameCount = 0
  private windowTime = 0
  private shadowFocus = new Vector3(Infinity, 0, 0)
  private lastPosition = new Vector3()
  private lastRotation = new Quaternion()
  private lastFov = 0
  private stillTime = 0

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    const context = this.gl.getContext()
    const rendererName = context.getParameter(context.RENDERER)
    const debug = rendererName === 'WebKit WebGL' && context.getExtension('WEBGL_debug_renderer_info')
    const device = debug ? context.getParameter(debug.UNMASKED_RENDERER_WEBGL) : rendererName
    this.slow = /swiftshader|llvmpipe|software renderer|microsoft basic render/i.test(device)
    this.gl.outputColorSpace = SRGBColorSpace
    this.gl.toneMapping = NeutralToneMapping
    this.gl.toneMappingExposure = 1.02
    this.gl.shadowMap.enabled = true
    this.gl.shadowMap.type = PCFSoftShadowMap
    this.gl.shadowMap.autoUpdate = false
    this.scene.background = new Color(0x66c6ff)
    this.scene.fog = new FogExp2(0xd1ebff, 0.00385)
    this.scene.add(new HemisphereLight(0xd3e7ff, 0xcaddf1, 2.24), this.sun, this.sun.target)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    Object.assign(this.sun.shadow.camera, { top: 39, right: 39, bottom: -39, left: -39, near: 1, far: 166 })
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.shadow.bias = -0.00015
    this.sun.shadow.normalBias = 0.025
    this.camera.rotation.order = 'YXZ'
    this.scene.add(this.camera)
    this.resize()
  }

  resize() {
    const w = Math.max(1, window.innerWidth)
    const h = Math.max(1, window.innerHeight)
    const pixels = this.inRun && this.slow ? 570000 : 2600000
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(pixels / (w * h)))
    const scale = ratio * (this.inRun ? this.pixelScale : 1)
    this.gl.setSize(Math.round(w * scale), Math.round(h * scale), false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  running(active: boolean) {
    if (this.inRun === active) return
    this.inRun = active
    this.frameCount = this.windowTime = 0
    this.resize()
  }

  /** Software WebGL can spend most of a frame repeating an identical view.
   * Let the camera settle, then keep one sharp frame while input and the HUD run. */
  prepareFrame(dt: number, dirty: boolean) {
    if (this.slow) {
      const { position, quaternion, fov } = this.camera
      const still = position.distanceToSquared(this.lastPosition) < 1e-8 &&
        1 - Math.abs(quaternion.dot(this.lastRotation)) < 1e-9 && Math.abs(fov - this.lastFov) < 0.01
      this.stillTime = still ? this.stillTime + dt : 0
      const moving = this.stillTime < 0.36
      if (!moving && !this.inRun && !dirty) return false
      this.running(moving)
      this.lastPosition.copy(position)
      this.lastRotation.copy(quaternion)
      this.lastFov = fov
    }
    if (this.inRun) this.sampleFrame(dt)
    return true
  }

  private sampleFrame(dt: number) {
    // Change the 3D pixel budget only after a sustained change in frame rate.
    // Text, menus and the HUD are always drawn at native resolution.
    if (dt <= 0) return
    this.windowTime += dt
    this.frameCount++
    if (this.windowTime < 1.1 || this.frameCount < 5) return
    const fps = this.frameCount / this.windowTime
    this.frameCount = this.windowTime = 0
    const next = fps < 46 ? Math.max(this.slow ? 0.59 : 0.68, this.pixelScale - 0.14)
      : fps > 58 ? Math.min(1, this.pixelScale + 0.07) : this.pixelScale
    if (this.pixelScale !== next) {
      this.pixelScale = next
      this.resize()
    }
  }

  render() {
    const p = this.camera.position
    // Static geometry only needs a new shadow map as the player changes neighborhoods.
    if (this.shadowFocus.distanceToSquared(p) > 10 * 10) {
      this.shadowFocus.copy(p)
      this.sun.target.position.copy(p)
      this.sun.position.set(p.x + 52, p.y + 64, p.z - 41)
      this.gl.shadowMap.needsUpdate = true
    }
    this.gl.render(this.scene, this.camera)
  }

  dispose() {
    this.sun.shadow.dispose()
    this.gl.dispose()
  }
}
