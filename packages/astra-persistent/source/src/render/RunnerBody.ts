import {
  Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh,
  MathUtils, MeshLambertMaterial, Object3D, PerspectiveCamera, Scene, SphereGeometry, Vector3,
  type WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { type PlayerController } from '../player/PlayerController'

const up = new Vector3(0, 1, 0)
const ab = new Vector3()
const a = new Vector3()
const red = 0xff172d, crimson = 0xb0041d, fabric = 0xeff4fa, dark = 0x101a28, rubber = 0x293848
type Shape = 'box' | 'oval' | 'sleeve'

function group(parent: Object3D, x = 0, y = 0, z = 0) {
  const part = new Group()
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

function join(link: Object3D, start: Vector3, end: Vector3) {
  link.position.lerpVectors(start, end, 0.5)
  ab.subVectors(end, start)
  link.scale.y = ab.length()
  link.quaternion.setFromUnitVectors(up, ab.normalize())
}

/** A camera-space rig. Batch the articulated pieces into three draws, then clear only
 * depth so a sleeve never pokes through the far side of a real-world obstacle. */
export class RunnerBody {
  private scene = new Scene()
  private camera = new PerspectiveCamera(74, 1, 0.02, 4)
  private root = new Group()
  private material = new MeshLambertMaterial()
  private shapes = {
    box: new InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.2), this.material, 100),
    oval: new InstancedMesh(new SphereGeometry(0.5, 12, 8), this.material, 42),
    sleeve: new InstancedMesh(new CylinderGeometry(0.43, 0.5, 1, 12), this.material, 44),
  }
  private pieces = Object.values(this.shapes)
  private limbs = [this.build(-1), this.build(1)]
  private sprint = 0
  private slide = 0
  private air = 0
  private sway = 0
  private wall = 0

  constructor() {
    const light = new DirectionalLight(0xfff8ef, 2.45)
    light.position.set(1, 1.7, 0.38)
    this.scene.add(light, new HemisphereLight(0xe4efff, 0xb3cce4, 2.22))
    for (const mesh of this.pieces) {
      mesh.frustumCulled = false
      this.scene.add(mesh)
    }
  }

  private part(parent: Object3D, shape: Shape, tint: number,
               x: number, y: number, z: number, w: number, h: number, d: number) {
    const part = group(parent, x, y, z)
    part.scale.set(w, h, d)
    part.userData = { shape, color: new Color(tint) }
    return part
  }

  private build(side: number) {
    const arm = group(this.root)
    const wrist = group(arm)
    const forearm = group(arm)
    this.part(forearm, 'sleeve', fabric, 0, -0.07, 0, 0.121, 0.96, 0.127)
    this.part(forearm, 'sleeve', dark, 0, 0.398, 0, 0.107, 0.185, 0.11)
    this.part(forearm, 'sleeve', red, 0, 0.25, 0, 0.114, 0.075, 0.117)
    this.part(forearm, 'sleeve', rubber, 0, 0.318, 0, 0.111, 0.031, 0.115)
    this.part(wrist, 'oval', dark, 0, 0.019, 0, 0.101, 0.102, 0.088)
    this.part(wrist, 'box', dark, 0, 0.073, 0, 0.114, 0.106, 0.062)
    this.part(wrist, 'box', red, 0, 0.073, 0.02, 0.112, 0.1, 0.047)
    this.part(wrist, 'box', crimson, side * 0.049, 0.074, 0.003, 0.024, 0.081, 0.049)
    for (let i = 0; i < 3; i++) {
      this.part(wrist, 'box', fabric, (i - 1) * 0.012, 0.062, 0.043, 0.006, 0.026, 0.002).rotation.z = -0.43
    }
    const thumb = group(wrist, -side * 0.043, 0.046, -0.007)
    this.part(thumb, 'oval', crimson, 0, 0.027, 0, 0.049, 0.086, 0.049)
    this.part(thumb, 'oval', dark, side * 0.005, 0.066, -0.011, 0.039, 0.061, 0.037).rotation.x = -0.54

    const fingers = [0.077, 0.085, 0.078, 0.061].map((length, i) => {
      const joint = group(wrist, side * (i - 1.5) * 0.0281, 0.118 - (i === 3 ? 0.009 : 0), 0.001)
      const finger = group(joint)
      this.part(finger, 'box', dark, 0, length * 0.215, 0, 0.027, length * 0.61, 0.031)
      this.part(finger, 'box', red, 0, length * 0.14, 0.01, 0.026, length * 0.55, 0.023)
      const tip = group(finger, 0, length * 0.49, 0)
      this.part(tip, 'box', rubber, 0, length * 0.23, 0, 0.026, length * 0.59, 0.027)
      this.part(tip, 'oval', dark, 0, length * 0.46, -0.003, 0.026, 0.033, 0.027)
      return { finger, tip }
    })

    const leg = group(this.root)
    const thigh = group(leg), knee = group(leg), shin = group(leg), shoe = group(leg)
    this.part(thigh, 'sleeve', fabric, 0, 0, 0, 0.197, 1, 0.19)
    this.part(knee, 'oval', 0xe7eef6, 0, 0, 0, 0.174, 0.179, 0.202)
    this.part(shin, 'sleeve', fabric, 0, -0.028, 0, 0.16, 0.952, 0.173)
    this.part(shin, 'sleeve', dark, 0, 0.425, 0, 0.137, 0.144, 0.15)
    this.part(shin, 'sleeve', red, 0, 0.374, 0, 0.137, 0.042, 0.154)
    this.part(shoe, 'box', dark, 0, -0.016, -0.067, 0.127, 0.119, 0.269)
    this.part(shoe, 'box', red, 0, -0.041, -0.087, 0.131, 0.085, 0.291)
    this.part(shoe, 'box', rubber, 0, -0.091, -0.081, 0.132, 0.043, 0.286)
    this.part(shoe, 'box', dark, 0, -0.013, -0.146, 0.113, 0.062, 0.139)
    for (let i = 0; i < 4; i++) this.part(shoe, 'box', fabric, 0, 0.04 - i * 0.005, -0.055 - i * 0.023,
      0.075, 0.01, 0.011).rotation.z = -0.14 * side

    return { side, arm, wrist, forearm, fingers, thumb, leg, thigh, knee, shin, shoe }
  }

  reset() { this.sprint = this.slide = this.air = this.sway = this.wall = 0 }

  render(gl: WebGLRenderer, source: PerspectiveCamera, runner: PlayerController, dt: number, reduced: boolean) {
    const { parkour, body, stride } = runner
    const path = parkour.traverse
    const reach = path ? Math.sin(Math.PI * path.time / path.duration) : 0
    const motion = reduced ? 0.45 : 1
    this.sprint = MathUtils.damp(this.sprint, MathUtils.smoothstep(body.speed, 4, 10.8), 9, dt)
    this.air = MathUtils.damp(this.air, !body.grounded && !path ? 1 : 0, 9, dt)
    this.slide = MathUtils.damp(this.slide, runner.sliding ? 1 : 0, 14, dt)
    this.wall = MathUtils.damp(this.wall, parkour.run?.side ?? 0, 13, dt)
    this.sway = MathUtils.damp(this.sway, body.grounded && !body.crouched ? 1 : 0, 8, dt)

    const viewWidth = MathUtils.clamp(source.aspect / 1.63, 0.56, 1.17)
    const low = MathUtils.smoothstep(-runner.pitch, 0.5, 1.38)
    const flex = Math.min(1, reach + this.slide)
    if (this.sprint + flex + this.air + low < 0.02) return

    for (const limb of this.limbs) {
      const { side, arm, wrist, forearm, fingers, thumb, thigh, shin, knee, leg, shoe } = limb
      const onWall = Math.max(0, this.wall * side)
      const swing = Math.cos(stride) * this.sway * this.sprint * side * motion
      const open = Math.min(1, reach * 1.4 + this.air * 0.41 + onWall)
      arm.visible = low < 0.95 && this.slide < 0.96 && this.sprint + open > 0.1
      if (arm.visible) {
        wrist.position.set(
          side * viewWidth * (0.445 - swing * 0.086 - reach * 0.16 + onWall * 0.029),
          -0.712 + this.sprint * 0.198 + swing * 0.15 + this.air * 0.107 + reach * 0.415 +
            onWall * 0.25 - this.slide * 0.43 - low * 0.34,
          -0.345 - swing * 0.107 - reach * 0.182 - onWall * 0.135,
        )
        wrist.rotation.set(-0.74 - open * 0.84, side * (0.4 - open * 0.28),
          side * (0.18 + onWall * 1.26), 'ZXY')
        thumb.rotation.set(-1.3 + open * 1.12, -0.27 * side, side * (0.27 + open * 0.45))
        fingers.forEach(({ finger, tip }, i) => {
          finger.rotation.set(-1.27 + open * 1.21, 0, side * (1.5 - i) * open * 0.13)
          tip.rotation.x = -1.65 + 1.54 * open
        })
        a.set(side * 0.41 * viewWidth, -0.66 - low * 0.3, -0.034)
        join(forearm, a, wrist.position)
      }

      leg.visible = this.slide + low > 0.05 && !path
      if (leg.visible) {
        const slide = this.slide
        const height = body.crouched ? 0.82 : 1.62
        const step = Math.sin(stride) * side * this.sprint * this.sway * (1 - slide)
        leg.rotation.x = -runner.pitch * (1 - slide * 0.93)
        // Lean the upper body over the feet when looking down. Keep the hips
        // behind the eye so the tops of the trousers always leave the frame.
        a.set(side * 0.116, MathUtils.lerp(-height * 0.37, -0.58, slide), 0.62 - slide * 0.56)
        knee.position.set(side * 0.145, MathUtils.lerp(-height * 0.66 + step * 0.1, -0.435 + side * 0.046, slide),
          0.16 - step * 0.114 - slide * 0.768)
        shoe.position.set(side * 0.185, MathUtils.lerp(-height + 0.112 + Math.abs(step) * 0.13, -0.598, slide),
          -0.054 - step * 0.23 - slide * (1.05 - side * 0.081))
        shoe.rotation.set(1.09 * slide, -side * 0.13, -side * 0.11)
        join(thigh, a, knee.position)
        join(shin, knee.position, shoe.position)
      }
    }
    this.root.updateMatrixWorld()
    for (const mesh of this.pieces) mesh.count = 0
    this.root.traverseVisible(part => {
      const shape = part.userData.shape as Shape | undefined
      if (!shape) return
      const mesh = this.shapes[shape]
      mesh.setMatrixAt(mesh.count, part.matrixWorld)
      mesh.setColorAt(mesh.count++, part.userData.color)
    })
    for (const mesh of this.pieces) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    this.camera.aspect = source.aspect
    this.camera.fov = source.fov
    this.camera.updateProjectionMatrix()
    gl.autoClear = false
    gl.clearDepth()
    gl.render(this.scene, this.camera)
    gl.autoClear = true
  }

  dispose() {
    this.material.dispose()
    for (const mesh of this.pieces) {
      mesh.geometry.dispose()
      mesh.dispose()
    }
  }
}
