import * as T from 'three'
import { RED, WHITE, Scenery, paint } from './Scenery'
import { wing } from './City'

export class Flags {
  private poles: T.Matrix4[] = []
  private clock = { value: 0 }

  constructor(private art: Scenery) {}

  add(x: number, y: number, z: number, height = 3.55, scale = 1) {
    this.art.rod(x, y + height * .5, z, .062, height, WHITE)
    this.art.rod(x, y + .16, z, .14, .32, RED)
    this.art.box(x, y + .055, z, .39, .11, .39, WHITE)
    this.art.rod(x, y + height, z, .082, .11, RED)
    this.poles.push(new T.Matrix4().makeScale(scale, scale, scale).setPosition(x, y + height - .12, -z))
  }

  build(scene: T.Scene) {
    const geom = new T.PlaneGeometry(1.56, .88, 16, 4)
    geom.translate(.78, -.44, 0)
    const map = paint(512, 288, g => {
      g.fillStyle = '#fb1322'
      g.fillRect(0, 0, 512, 288)
      g.translate(136, 74)
      g.scale(240, 240)
      wing(g)
    })
    const mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
    mat.onBeforeCompile = shader => {
      shader.uniforms.clock = this.clock
      shader.vertexShader = 'uniform float clock;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nfloat f = position.x * 5.4 - clock * 4.8 + instanceMatrix[3].x;\n' +
        'transformed.z += position.x * (.22*sin(f)+.16); transformed.y += position.x * (.07*cos(f*1.3)-.057);')
      shader.fragmentShader = 'uniform float clock;\n' + shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb *= .9+.1*sin(vMapUv.x*8.4-clock*4.8);')
    }
    const mesh = new T.InstancedMesh(geom, mat, this.poles.length)
    this.poles.forEach((m, i) => mesh.setMatrixAt(i, m))
    scene.add(mesh)
  }

  update(time: number) { this.clock.value = time }
}

