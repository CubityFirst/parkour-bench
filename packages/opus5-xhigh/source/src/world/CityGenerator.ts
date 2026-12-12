import * as THREE from 'three'
import type { MaterialLibrary } from './Materials'
import { applyBoxUV } from './Props'

export interface CityBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

/** Deterministic PRNG so the skyline is identical on every run. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * The city the level sits in. Everything here is scenery: instanced boxes with
 * no collision, laid out around (never inside) the playable corridor so the
 * rooftops read as part of a much larger town.
 */
export class CityGenerator {
  private readonly objects: THREE.Object3D[] = []
  private readonly geometries: THREE.BufferGeometry[] = []

  constructor(
    private readonly scene: THREE.Scene,
    private readonly mats: MaterialLibrary,
  ) {}

  build(playable: CityBounds): void {
    const rng = mulberry32(0x5eed1a)

    // Keep scenery clear of the route itself.
    const pad = 34
    const keepOut = {
      minX: playable.minX - pad,
      maxX: playable.maxX + pad,
      minZ: playable.minZ - pad,
      maxZ: playable.maxZ + pad,
    }

    type Entry = { mat: THREE.Material; list: THREE.Matrix4[]; geo: THREE.BufferGeometry }
    const unit = new THREE.BoxGeometry(1, 1, 1)
    applyBoxUV(unit, 1, 1, 1, 1)
    this.geometries.push(unit)

    // Three building families: pale concrete, blue glass, darker mid-rise.
    const families: Entry[] = [
      { mat: this.mats.facade, list: [], geo: unit },
      { mat: this.mats.glass, list: [], geo: unit },
      { mat: this.mats.facadeDark, list: [], geo: unit },
    ]
    const clutter: THREE.Matrix4[] = []
    const masts: THREE.Matrix4[] = []
    const banners: THREE.Matrix4[] = []

    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const pos = new THREE.Vector3()
    const scale = new THREE.Vector3()

    const spacing = 58
    const rangeX = { min: -760, max: 1140 }
    const rangeZ = { min: -860, max: 760 }

    const centreX = (playable.minX + playable.maxX) / 2
    const centreZ = (playable.minZ + playable.maxZ) / 2

    for (let gx = rangeX.min; gx < rangeX.max; gx += spacing) {
      for (let gz = rangeZ.min; gz < rangeZ.max; gz += spacing) {
        const x = gx + (rng() - 0.5) * spacing * 0.55
        const z = gz + (rng() - 0.5) * spacing * 0.55
        const dist = Math.hypot(x - centreX, z - centreZ)
        if (dist > 1500) continue
        // Thin the city out with distance so the near blocks stay dense.
        if (rng() > 1.05 - dist / 2200) continue

        const w = 20 + rng() * 26
        const d = 20 + rng() * 26
        if (
          x + w / 2 > keepOut.minX &&
          x - w / 2 < keepOut.maxX &&
          z + d / 2 > keepOut.minZ &&
          z - d / 2 < keepOut.maxZ
        ) {
          continue
        }

        // Most roofs sit below the player's; a handful of towers break the line.
        const tower = rng() > 0.9
        const top = tower ? 20 + rng() * 85 : -46 + rng() * 44
        const base = -230
        const height = top - base

        const pick = rng()
        const family = pick > 0.72 ? families[1] : pick > 0.42 ? families[2] : families[0]

        pos.set(x, (top + base) / 2, z)
        scale.set(w, height, d)
        q.identity()
        m.compose(pos, q, scale)
        family.list.push(m.clone())

        // Rooftop clutter on the closer background roofs.
        if (dist < 520 && top > -40) {
          const n = 1 + Math.floor(rng() * 3)
          for (let i = 0; i < n; i++) {
            const cw = 2.5 + rng() * 5
            const ch = 1.5 + rng() * 3
            const cd = 2.5 + rng() * 5
            pos.set(
              x + (rng() - 0.5) * (w - cw - 3),
              top + ch / 2,
              z + (rng() - 0.5) * (d - cd - 3),
            )
            scale.set(cw, ch, cd)
            m.compose(pos, q, scale)
            clutter.push(m.clone())
          }
          if (rng() > 0.82) {
            const mh = 8 + rng() * 22
            pos.set(x + (rng() - 0.5) * w * 0.5, top + mh / 2, z + (rng() - 0.5) * d * 0.5)
            scale.set(0.8, mh, 0.8)
            m.compose(pos, q, scale)
            masts.push(m.clone())
          }
          if (rng() > 0.86) {
            const bw = 7 + rng() * 9
            const bh = 3 + rng() * 3
            const side = rng() > 0.5 ? 1 : -1
            q.setFromAxisAngle(UP, rng() > 0.5 ? 0 : Math.PI / 2)
            pos.set(x + (side * w) / 2 + side * 0.4, top - bh, z)
            scale.set(bw, bh, 1)
            m.compose(pos, q, scale)
            banners.push(m.clone())
            q.identity()
          }
        }
      }
    }

    for (const family of families) {
      if (family.list.length === 0) continue
      this.addInstanced(family.geo, family.mat, family.list, false)
    }
    if (clutter.length) this.addInstanced(unit, this.mats.greyLight, clutter, false)
    if (masts.length) this.addInstanced(unit, this.mats.red, masts, false)
    if (banners.length) {
      const plane = new THREE.PlaneGeometry(1, 1)
      this.geometries.push(plane)
      this.addInstanced(plane, this.mats.flagCloth, banners, false)
    }

    // Street haze far below: a flat plate the fog swallows, so looking down a
    // gap reads as "a very long way to the ground" rather than empty space.
    const groundGeo = new THREE.PlaneGeometry(4200, 4200)
    this.geometries.push(groundGeo)
    const ground = new THREE.Mesh(
      groundGeo,
      new THREE.MeshBasicMaterial({ color: 0xb9ccd9, fog: true }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.set(centreX, -205, centreZ)
    ground.matrixAutoUpdate = false
    ground.updateMatrix()
    this.scene.add(ground)
    this.objects.push(ground)
  }

  private addInstanced(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matrices: THREE.Matrix4[],
    shadows: boolean,
  ): void {
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length)
    for (let i = 0; i < matrices.length; i++) mesh.setMatrixAt(i, matrices[i])
    mesh.instanceMatrix.needsUpdate = true
    mesh.castShadow = shadows
    mesh.receiveShadow = shadows
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    this.scene.add(mesh)
    this.objects.push(mesh)
  }

  dispose(): void {
    for (const o of this.objects) {
      this.scene.remove(o)
      if (o instanceof THREE.InstancedMesh) o.dispose()
      else if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose()
    }
    for (const g of this.geometries) g.dispose()
    this.objects.length = 0
    this.geometries.length = 0
  }
}

const UP = new THREE.Vector3(0, 1, 0)
