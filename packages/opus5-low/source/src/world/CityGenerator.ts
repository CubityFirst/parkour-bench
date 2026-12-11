import * as THREE from 'three'
import { Materials } from './Materials'

/** Deterministic PRNG so the skyline is identical every run. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface CityOptions {
  extentX: [number, number]
  /** Half-width of the protected play corridor along Z. */
  corridorZ: number
}

/**
 * Non-interactive background city. Everything here is instanced — three
 * draw calls for several hundred towers — and never casts shadows, so it
 * costs almost nothing while making the level feel like it sits in a city.
 */
export class CityGenerator {
  readonly group = new THREE.Group()
  private disposables: THREE.BufferGeometry[] = []

  constructor(m: Materials, opts: CityOptions) {
    const rand = mulberry32(20260211)
    const [x0, x1] = opts.extentX
    const spanX = x1 - x0

    const white: THREE.Matrix4[] = []
    const glass: THREE.Matrix4[] = []
    const roofs: THREE.Matrix4[] = []

    const mat4 = () => new THREE.Matrix4()

    // --- Mid-ground towers: close enough to read as buildings ---
    for (let i = 0; i < 230; i++) {
      // Keep the playable corridor clear; push towers out to either side.
      const side = rand() < 0.5 ? -1 : 1
      const z = side * (opts.corridorZ + 6 + Math.pow(rand(), 1.7) * 190)
      const x = x0 - 120 + rand() * (spanX + 240)
      const w = 10 + rand() * 24
      const d = 10 + rand() * 24
      const h = 14 + Math.pow(rand(), 1.6) * 58

      const m4 = mat4()
      m4.makeScale(w, h, d)
      m4.setPosition(x, h / 2, z)
      ;(rand() < 0.2 ? glass : white).push(m4)

      // A pale roof cap so tops don't read as the same grey as the sides.
      const cap = mat4()
      cap.makeScale(w * 1.02, 1.0, d * 1.02)
      cap.setPosition(x, h, z)
      roofs.push(cap)
    }

    // --- Distant skyline: a dense ring of tall slabs far out, hazed by fog ---
    for (let i = 0; i < 190; i++) {
      const angle = rand() * Math.PI * 2
      const radius = 420 + rand() * 900
      const x = (x0 + x1) / 2 + Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const w = 20 + rand() * 50
      const d = 20 + rand() * 50
      const h = 40 + Math.pow(rand(), 1.3) * 180

      const m4 = mat4()
      m4.makeScale(w, h, d)
      m4.setPosition(x, h / 2, z)
      ;(rand() < 0.25 ? glass : white).push(m4)
    }

    this.group.add(this.instanced(m.box, m.facade, white))
    this.group.add(this.instanced(m.box, m.glass, glass))
    this.group.add(this.instanced(m.box, m.white, roofs))

    // --- Street haze: a broad pale plane well below the rooftops so the
    //     drop reads as depth rather than a void. ---
    const haze = new THREE.Mesh(
      m.plane,
      new THREE.MeshBasicMaterial({ color: '#c7d8e6', fog: true }),
    )
    haze.rotation.x = -Math.PI / 2
    haze.scale.set(5000, 5000, 1)
    haze.position.set((x0 + x1) / 2, 2, 0)
    this.group.add(haze)

    this.group.matrixAutoUpdate = false
    this.group.updateMatrix()
  }

  private instanced(
    geometry: THREE.BufferGeometry, material: THREE.Material, list: THREE.Matrix4[],
  ): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length)
    for (let i = 0; i < list.length; i++) mesh.setMatrixAt(i, list[i])
    mesh.instanceMatrix.needsUpdate = true
    mesh.castShadow = false
    mesh.receiveShadow = false
    // Instances are spread over kilometres; a manual bounding sphere keeps
    // the whole batch from being culled by the camera.
    mesh.frustumCulled = false
    return mesh
  }

  dispose(): void {
    for (const g of this.disposables) g.dispose()
    this.group.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) o.dispose()
    })
  }
}
