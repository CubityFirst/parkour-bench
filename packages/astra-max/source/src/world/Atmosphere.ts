import * as T from 'three'
import sky from './sky.frag?raw'
import { randomSource } from './Scenery'

export const HAZE = 0xb9e1ff
export const DENSITY = 0.00355

export class Atmosphere {
  private dome: T.Mesh<T.SphereGeometry, T.ShaderMaterial>
  private sun: T.DirectionalLight
  private focus = new T.Vector3(0, 0, 10000)
  private noise: T.DataTexture
  private birds = new T.Group()

  constructor(scene: T.Scene) {
    const random = randomSource(772)
    const data = Uint8Array.from({ length: 256 * 256 }, () => Math.floor(random() * 256))
    const field = this.noise = new T.DataTexture(data, 256, 256, T.RedFormat)
    field.magFilter = field.minFilter = T.LinearFilter
    field.wrapS = field.wrapT = T.RepeatWrapping
    field.needsUpdate = true
    this.dome = new T.Mesh(new T.SphereGeometry(760, 48, 30), new T.ShaderMaterial({
      uniforms: { field: { value: field }, drift: { value: 0 } },
      vertexShader: 'varying vec3 ray; void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: sky,
      side: T.BackSide,
      depthWrite: false,
    }))
    this.dome.renderOrder = 10
    scene.add(this.dome)
    scene.fog = new T.FogExp2(HAZE, DENSITY)
    scene.add(new T.HemisphereLight(0xc0dcff, 0x8aa5cf, 1.89))
    const sun = this.sun = new T.DirectionalLight(0xfff5e7, 2.95)
    sun.castShadow = true
    const box = 42
    Object.assign(sun.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 5, far: 192 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -0.00016
    sun.shadow.normalBias = 0.026
    sun.shadow.radius = 2
    scene.add(sun, sun.target)

    const wings = new T.BufferGeometry()
    wings.setAttribute('position', new T.Float32BufferAttribute([
      -.8,.16,0, -.26,.14,0, 0,-.12,.04, -.26,.14,0, 0,.04,-.15, 0,-.12,.04,
      .8,.16,0, .26,.14,0, 0,-.12,.04, .26,.14,0, 0,.04,-.15, 0,-.12,.04,
    ], 3))
    const birdMaterial = new T.MeshBasicMaterial({ color: 0x34506a, side: T.DoubleSide })
    for (let i = 0; i < 9; i++) {
      const bird = new T.Mesh(wings, birdMaterial)
      bird.position.set(i * 2 - 7, 0.96 * i + random() * 4, random() * 9)
      bird.rotation.z = random() - 0.5
      bird.scale.setScalar(0.65 + random() * 0.4)
      this.birds.add(bird)
    }
    scene.add(this.birds)
  }

  update(camera: T.Camera, time: number, renderer: T.WebGLRenderer) {
    const pos = camera.position
    this.dome.position.copy(pos)
    this.dome.material.uniforms.drift.value = time * 0.022
    this.birds.position.set(pos.x + 6 + 24 * Math.sin(time * 0.066), 16 + Math.sin(time * 0.5), pos.z - 91)
    this.birds.children.forEach((bird, i) => { bird.rotation.x = Math.sin(time * 2 + i) * 0.4 })
    if (this.focus.distanceToSquared(pos) > 14 * 14) {
      this.focus.copy(pos)
      this.sun.target.position.set(pos.x, 0, pos.z - 10)
      this.sun.position.set(-74, 94, -45).add(this.sun.target.position)
      renderer.shadowMap.needsUpdate = true
    }
  }

  dispose() {
    this.sun.shadow.dispose()
    this.noise.dispose()
  }
}

