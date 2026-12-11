import {
  BoxGeometry, BufferGeometry, Color, type ColorRepresentation, CylinderGeometry, Euler, InstancedMesh,
  Material, Matrix4, MeshStandardMaterial, PlaneGeometry, Quaternion, Scene, Vector3,
} from 'three'
import { heading, position, type Place } from '../world/Level'
import type { Point } from '../world/CollisionWorld'

type Tint = ColorRepresentation
type Instance = { matrix: Matrix4, color: Color }
type Batch = { geometry: BufferGeometry, material: Material, items: Instance[], distance: number }
const upAxis = new Vector3(0, 1, 0)
const identity = new Quaternion()
const white = 0xffffff

/** One draw per visible neighborhood, material and geometry, independent of prop count. */
export class Batches {
  private batches = new Map<string, Batch>()
  private visibleGroups: { mesh: InstancedMesh, distance: number }[] = []
  readonly cube = new BoxGeometry()
  readonly tube = new CylinderGeometry(0.5, 0.5, 1, 12, 1)
  readonly plane = new PlaneGeometry()
  readonly paint = new MeshStandardMaterial({ roughness: 0.68, metalness: 0.075 })

  add(geometry: BufferGeometry, material: Material, p: Vector3, size: Vector3, rotation: Quaternion,
      tint: Tint = white, distance = 146) {
    const span = distance > 300 ? 190 : 72
    const key = [geometry.id, material.uuid, Math.floor((p.x + 36) / span), Math.floor(-p.z / span), distance].join(':')
    if (!this.batches.has(key)) this.batches.set(key, { geometry, material, items: [], distance })
    const matrix = new Matrix4().compose(p, rotation, size)
    this.batches.get(key)!.items.push({ matrix, color: new Color(tint) })
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Tint, material: Material = this.paint,
      rotation = identity, distance?: number) {
    this.add(this.cube, material, new Vector3(x, y, z), new Vector3(w, h, d), rotation, color, distance)
  }

  rod(a: Vector3, b: Vector3, thickness: number, color: Tint, material: Material = this.paint, distance?: number) {
    const direction = b.clone().sub(a)
    const length = direction.length()
    const q = new Quaternion().setFromUnitVectors(upAxis, direction.normalize())
    // Thin rails and the crane trusses can share the existing box draw.
    const shape = thickness < 0.08 || (distance ?? 0) > 200 ? this.cube : this.tube
    this.add(shape, material, a.clone().lerp(b, 0.5), new Vector3(thickness, length, thickness), q, color, distance)
  }

  local(p: Place) { return new Local(this, p) }

  build(scene: Scene) {
    for (const { geometry, material, items, distance } of this.batches.values()) {
      const mesh = new InstancedMesh(geometry, material, items.length)
      items.forEach((instance, i) => {
        mesh.setMatrixAt(i, instance.matrix)
        mesh.setColorAt(i, instance.color)
      })
      mesh.castShadow = geometry !== this.plane && !material.userData.noShadow && distance < 300
      mesh.receiveShadow = !material.userData.noShadow
      mesh.computeBoundingSphere()
      // Draw the route first. Its depth rejects much of the more expensive skyline shader.
      if (distance > 300) mesh.renderOrder = 8
      if (geometry === this.plane && !material.transparent) mesh.renderOrder = -1
      scene.add(mesh)
      this.visibleGroups.push({ mesh, distance })
    }
    this.batches.clear()
  }

  cull(p: Point) {
    for (const { mesh, distance } of this.visibleGroups) {
      const { center, radius } = mesh.boundingSphere!
      const dx = p.x - center.x, dz = p.z - center.z
      const squaredDistance = dx * dx + dz * dz
      mesh.visible = squaredDistance < (distance + radius) ** 2
      if (distance > 300) mesh.renderOrder = 8 + Math.min(9, Math.floor(Math.sqrt(squaredDistance) / 50))
    }
  }
}

export type Coordinates = [right: number, up: number, ahead: number]

/** Components use course-local coordinates even on the eastward leg. */
export class Local {
  readonly rotation: Quaternion

  constructor(readonly batches: Batches, readonly origin: Place) {
    this.rotation = new Quaternion().setFromAxisAngle(upAxis, -heading(origin.dir))
  }

  point(...coordinates: Coordinates) {
    const { x, y, z } = position(this.origin, ...coordinates)
    return new Vector3(x, y, z)
  }

  oriented(rx: number, ry: number, rz: number) {
    return this.rotation.clone().multiply(new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')))
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Tint, material?: Material,
      rx = 0, ry = 0, rz = 0, distance?: number) {
    const center = this.point(x, y, z)
    this.batches.box(center.x, center.y, center.z, w, h, d, color, material, this.oriented(rx, ry, rz), distance)
  }

  rod(a: Coordinates, b: Coordinates, thickness: number, color: Tint, material?: Material, distance?: number) {
    this.batches.rod(this.point(...a), this.point(...b), thickness, color, material, distance)
  }

  face(x: number, y: number, z: number, w: number, h: number, material: Material, color: Tint = white,
       ry = 0, rx = 0, rz = 0, distance?: number) {
    this.batches.add(this.batches.plane, material, this.point(x, y, z), new Vector3(w, h, 1),
      this.oriented(rx, ry, rz), color, distance)
  }

  floor(x: number, y: number, z: number, w: number, depth: number, material: Material, color: Tint = white, ry = 0) {
    this.face(x, y, z, w, depth, material, color, ry, -Math.PI / 2)
  }
}
