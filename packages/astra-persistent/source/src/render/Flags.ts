import { DoubleSide, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three'
import { type Local } from './Batches'
import { color as C, paintMap } from './Materials'

export class Flags {
  private clock = { value: 0 }
  private cloth = new PlaneGeometry(1, 1, 14, 4)
  private material = new MeshStandardMaterial({
    side: DoubleSide, roughness: 0.78,
    map: paintMap(384, 240, c => {
      c.fillStyle = '#ff1028'
      c.fillRect(0, 0, 384, 240)
      c.fillStyle = '#fff'
      c.translate(100, 26)
      c.scale(2.94, 2.94)
      c.fill(new Path2D('M2 32 40 4h17L39 24h21L22 60H5l24-28z'))
    }),
  })

  constructor() {
    this.material.onBeforeCompile = shader => {
      shader.uniforms.windTime = this.clock
      shader.vertexShader = 'uniform float windTime;\n' + shader.vertexShader
        .replace('#include <beginnormal_vertex>', `
          #include <beginnormal_vertex>
          float phase = windTime * 4.1 + instanceMatrix[3].x * .9 + instanceMatrix[3].z;
          float wave = phase - uv.x * 7. + uv.y * .54;
          objectNormal.x += (cos(wave) * .75 + cos(1.7 * wave) * .25) * uv.x;`)
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          transformed.z += uv.x * (sin(wave) * .148 + sin(1.7*wave) * .048);
          transformed.y += uv.x * (.092*sin(phase * .7) - .12 + .037*sin(2.*wave));`)
    }
    this.material.userData.noShadow = true
  }

  mount(local: Local, x: number, z: number, h: number, scale = 1, angle = 0.24) {
    local.rod([x, 0, z], [x, h + 0.05, z], 0.052 * scale, C.steel)
    local.rod([x, 0, z], [x, 0.25, z], 0.15 * scale, C.iron)
    local.rod([x, h, z], [x, h + 0.092, z], 0.076 * scale, C.ivory)
    const w = 1.18 * scale
    const size = new Vector3(w, w * 0.63, w)
    const offset = local.point(x + Math.cos(angle) * w / 2, h - 0.46 * scale, z + Math.sin(angle) * w / 2)
    local.batches.add(this.cloth, this.material, offset, size, local.oriented(0, angle, 0), 0xffffff, 210)
  }

  update(t: number) { this.clock.value = t }
}
