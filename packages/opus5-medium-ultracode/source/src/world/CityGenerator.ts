/**
 * CityGenerator
 * -------------
 * The skyline around the playable route. Everything here is non-colliding
 * scenery drawn with three InstancedMeshes (concrete towers, glass towers,
 * red rooftop accents) plus a street plane far below, so the whole city costs
 * four draw calls.
 *
 * Placement is deterministic (a small LCG) so the skyline is identical on
 * every run — the level was composed against this exact silhouette.
 */

import * as THREE from 'three'
import type { Materials } from './Materials'

/** Keep scenery out of the play corridor. */
const PLAY = { minX: -40, maxX: 660, minZ: -46, maxZ: 58 }

export class CityGenerator {
  readonly group = new THREE.Group()
  private disposables: Array<{ dispose(): void }> = []

  constructor(mats: Materials) {
    let seed = 20260101
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }

    const towers: THREE.Matrix4[] = []
    const glass: THREE.Matrix4[] = []
    const accents: THREE.Matrix4[] = []
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const pos = new THREE.Vector3()
    const scl = new THREE.Vector3()

    const SPACING = 46
    for (let gx = -11; gx <= 26; gx++) {
      for (let gz = -13; gz <= 13; gz++) {
        const jitterX = (rnd() - 0.5) * 16
        const jitterZ = (rnd() - 0.5) * 16
        const x = gx * SPACING + jitterX
        const z = gz * SPACING + jitterZ
        const w = 14 + rnd() * 20
        const d = 14 + rnd() * 20

        // Skip anything that would intrude on (or sit right under) the route.
        if (
          x + w / 2 > PLAY.minX && x - w / 2 < PLAY.maxX &&
          z + d / 2 > PLAY.minZ && z - d / 2 < PLAY.maxZ
        ) continue

        // Distance from the route drives height: a bowl of towers around it.
        const distToRoute = Math.max(
          0,
          Math.max(PLAY.minZ - z, z - PLAY.maxZ, PLAY.minX - x, x - PLAY.maxX),
        )
        const t = Math.min(1, distToRoute / 320)
        const h = 16 + rnd() * 46 + t * 36 + (rnd() < 0.08 ? 60 : 0)

        pos.set(x, h / 2, z)
        scl.set(w, h, d)
        m.compose(pos, q, scl)
        const isGlass = rnd() < 0.34
        ;(isGlass ? glass : towers).push(m.clone())

        // Rooftop detail: a red billboard or plant box.
        if (rnd() < 0.3) {
          const aw = 2 + rnd() * 7
          const ah = 1.2 + rnd() * 4
          pos.set(x + (rnd() - 0.5) * w * 0.5, h + ah / 2, z + (rnd() - 0.5) * d * 0.5)
          scl.set(aw, ah, 0.6 + rnd() * 1.6)
          m.compose(pos, q, scl)
          accents.push(m.clone())
        }
      }
    }

    this.group.add(this.instanced(mats, 'tower', towers))
    this.group.add(this.instanced(mats, 'towerGlass', glass))
    this.group.add(this.instanced(mats, 'red', accents))

    // The street, far below — just enough to close off the void.
    const groundGeo = new THREE.PlaneGeometry(3000, 3000)
    groundGeo.rotateX(-Math.PI / 2)
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 1 })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.position.y = -2
    ground.receiveShadow = false
    this.group.add(ground)
    this.disposables.push(groundGeo, groundMat)

    this.group.matrixAutoUpdate = false
    this.group.updateMatrix()
  }

  private instanced(mats: Materials, key: 'tower' | 'towerGlass' | 'red', list: THREE.Matrix4[]): THREE.InstancedMesh {
    const geo = new THREE.BoxGeometry(1, 1, 1)
    const mesh = new THREE.InstancedMesh(geo, mats.map[key], Math.max(1, list.length))
    for (let i = 0; i < list.length; i++) mesh.setMatrixAt(i, list[i])
    mesh.count = list.length
    mesh.instanceMatrix.needsUpdate = true
    mesh.castShadow = false
    mesh.receiveShadow = false
    mesh.frustumCulled = true
    mesh.computeBoundingSphere()
    this.disposables.push(geo)
    return mesh
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose()
  }
}
