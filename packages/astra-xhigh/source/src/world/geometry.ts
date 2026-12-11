import * as T from 'three'
import { materials } from './materials.ts'

export const red = 0xff112b
export const white = 0xf6f9ff
export const ink = 0x273849
export const steel = 0x9cafbd
type Instance = { transform: T.Matrix4; color: T.Color }
type Surface = { vertices: number[]; uv: number[]; indices: number[] }
const up = new T.Vector3(0, 1, 0)
export type Paint = ReturnType<typeof materials>
export class Builder {
  private boxes: Instance[] = []
  private rods: Instance[] = []
  private faces = new Map<T.Material, Surface>()
  constructor(
    readonly paint: Paint,
    private scene: T.Scene,
  ) {}

  box(
    x: number,
    y: number,
    s: number,
    w: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
    bank = 0,
    tilt = 0,
  ) {
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(tilt, angle, bank, 'YXZ'))
    this.boxes.push({
      transform: new T.Matrix4().compose(new T.Vector3(x, y, -s), rotation, new T.Vector3(w, h, d)),
      color: new T.Color(color),
    })
  }
  pipe(x: number, y: number, s: number, xx: number, yy: number, ss: number, r: number, color: number) {
    const delta = new T.Vector3(xx - x, yy - y, s - ss)
    const scale = new T.Vector3(r, delta.length(), r)
    const q = new T.Quaternion().setFromUnitVectors(up, delta.normalize())
    this.rods.push({
      transform: new T.Matrix4().compose(
        new T.Vector3((x + xx) / 2, (y + yy) / 2, -(s + ss) / 2),
        q,
        scale,
      ),
      color: new T.Color(color),
    })
  }
  // Every textured surface is batched with its neighbours, even at different scales.
  face(mat: T.Material, corners: number[], u = 1, v = 1) {
    if (!this.faces.has(mat)) this.faces.set(mat, { vertices: [], uv: [], indices: [] })
    const f = this.faces.get(mat)!,
      i = f.vertices.length / 3
    for (let k = 0; k < 12; k += 3) f.vertices.push(corners[k], corners[k + 1], -corners[k + 2])
    f.uv.push(0, 0, u, 0, u, v, 0, v)
    f.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  floor(mat: T.Material, x: number, y: number, s: number, w: number, d: number, u = 1, v = 1) {
    const a = s - d / 2,
      b = s + d / 2,
      l = x - w / 2,
      r = x + w / 2
    this.face(mat, [l, y, a, r, y, a, r, y, b, l, y, b], u, v)
  }
  front(mat: T.Material, x: number, y: number, s: number, w: number, h: number) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2
    this.face(mat, [l, b, s, r, b, s, r, t, s, l, t, s])
  }
  shadow(x: number, y: number, s: number, w: number, d: number) {
    this.floor(this.paint.ao, x, y + 0.012, s, w + 0.99, d + 0.84)
  }
  facade(x: number, top: number, s: number, w: number, h: number, d: number, kind: number) {
    const l = x - w / 2,
      r = x + w / 2,
      a = s - d / 2,
      b = s + d / 2,
      t = top,
      o = top - h,
      m = this.paint.glass[kind]
    const u = Math.max(1, Math.round(w / 1.6)) / 16,
      v = Math.max(1, Math.round(d / 1.6)) / 16
    const vertical = Math.round(h / 3.25) / 16
    this.face(m, [l, o, a, r, o, a, r, t, a, l, t, a], u, vertical)
    this.face(m, [r, o, b, l, o, b, l, t, b, r, t, b], u, vertical)
    this.face(m, [r, o, a, r, o, b, r, t, b, r, t, a], v, vertical)
    this.face(m, [l, o, b, l, o, a, l, t, a, l, t, b], v, vertical)
  }
  flush(cast = true) {
    for (const [list, geometry] of [
      [this.boxes, new T.BoxGeometry()],
      [this.rods, new T.CylinderGeometry(1, 1, 1, 10)],
    ] as const) {
      if (!list.length) {
        geometry.dispose()
        continue
      }
      const mesh = new T.InstancedMesh(geometry, this.paint.flat, list.length)
      list.forEach((entry, i) => {
        mesh.setMatrixAt(i, entry.transform)
        mesh.setColorAt(i, entry.color)
      })
      mesh.castShadow = mesh.receiveShadow = cast
      this.scene.add(mesh)
      list.length = 0
    }
    for (const [mat, surface] of this.faces) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(surface.vertices, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(surface.uv, 2))
      geo.setIndex(surface.indices)
      geo.computeVertexNormals()
      const mesh = new T.Mesh(geo, mat)
      mesh.receiveShadow = cast && !mat.transparent
      if (mat.transparent) mesh.renderOrder = 1
      this.scene.add(mesh)
    }
    this.faces.clear()
  }
}
