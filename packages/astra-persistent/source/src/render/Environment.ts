import { InstancedMesh, Material, PerspectiveCamera, Scene, Texture, Vector3 } from 'three'
import { Level } from '../world/Level'
import { CityGenerator } from '../world/CityGenerator'
import { Batches } from './Batches'
import { Materials } from './Materials'
import { Flags } from './Flags'
import { createFacade } from './Facade'
import { CourseView } from './CourseView'
import { Sky } from './Sky'

export class Environment {
  readonly sky = new Sky()
  private flags = new Flags()
  private batches = new Batches()
  private lastCull = new Vector3(Infinity, Infinity, Infinity)

  constructor(readonly scene: Scene, level: Level) {
    const facade = createFacade(this.sky.texture)
    const materials = new Materials()
    scene.add(this.sky.dome)
    new CityGenerator(this.batches, materials, facade, level)
    new CourseView(this.batches, materials, this.flags, facade, level)
    this.batches.build(scene)
  }

  update(time: number, camera: PerspectiveCamera) {
    if (camera.position.distanceToSquared(this.lastCull) > 16) {
      this.batches.cull(camera.position)
      this.lastCull.copy(camera.position)
    }
    this.flags.update(time)
    this.sky.update(time)
  }

  vista(camera: PerspectiveCamera, t: number) {
    camera.position.set(2.1 + 0.06 * Math.sin(t * 0.15), 2.16, -25.5)
    camera.rotation.set(-0.032, 0.565 + 0.004 * Math.sin(t * 0.13), 0, 'YXZ')
    camera.fov = 64
    camera.updateProjectionMatrix()
  }

  finishView(camera: PerspectiveCamera) {
    camera.position.set(137.8, 1.32, -650.1)
    camera.rotation.set(-0.15, 0.56, 0, 'YXZ')
    camera.fov = 62
    camera.updateProjectionMatrix()
  }

  dispose() {
    const materials = new Set<Material>()
    this.scene.traverse(mesh => {
      if (!('isMesh' in mesh)) return
      const object = mesh as InstancedMesh
      object.geometry.dispose()
      if (object.isInstancedMesh) object.dispose()
      const m = object.material
      for (const mat of Array.isArray(m) ? m : [m]) materials.add(mat)
    })
    for (const material of materials) {
      for (const value of Object.values(material)) if (value instanceof Texture) value.dispose()
      material.dispose()
    }
    this.sky.texture.dispose()
    this.scene.clear()
  }
}
