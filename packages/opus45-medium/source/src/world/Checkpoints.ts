import * as THREE from 'three'
import { CheckpointData } from '../game/GameState'

export interface Checkpoint {
  position: THREE.Vector3
  rotation: number
  trigger: THREE.Box3
  mesh: THREE.Mesh
  activated: boolean
}

export class CheckpointSystem {
  checkpoints: Checkpoint[] = []
  finishTrigger: THREE.Box3 | null = null
  finishMesh: THREE.Mesh | null = null

  private scene: THREE.Scene

  constructor(scene: THREE.Scene) {
    this.scene = scene
  }

  addCheckpoint(position: THREE.Vector3, rotation: number): void {
    const triggerSize = new THREE.Vector3(3, 4, 3)
    const trigger = new THREE.Box3(
      position.clone().sub(triggerSize.clone().multiplyScalar(0.5)),
      position.clone().add(triggerSize.clone().multiplyScalar(0.5))
    )

    const geo = new THREE.BoxGeometry(0.3, 3, 0.3)
    const mat = new THREE.MeshStandardMaterial({
      color: 0x44aa44,
      emissive: 0x224422,
      transparent: true,
      opacity: 0.7
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.copy(position)
    mesh.position.y += 1.5
    mesh.castShadow = true
    this.scene.add(mesh)

    this.checkpoints.push({
      position: position.clone(),
      rotation,
      trigger,
      mesh,
      activated: false
    })
  }

  setFinish(position: THREE.Vector3): void {
    const triggerSize = new THREE.Vector3(6, 5, 2)
    this.finishTrigger = new THREE.Box3(
      position.clone().sub(triggerSize.clone().multiplyScalar(0.5)),
      position.clone().add(triggerSize.clone().multiplyScalar(0.5))
    )

    const archGeo = new THREE.BoxGeometry(6, 0.4, 0.4)
    const archMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0x661111,
      metalness: 0.3,
      roughness: 0.5
    })

    const archTop = new THREE.Mesh(archGeo, archMat)
    archTop.position.copy(position)
    archTop.position.y += 4
    archTop.castShadow = true
    this.scene.add(archTop)

    const poleGeo = new THREE.BoxGeometry(0.3, 4, 0.3)
    const leftPole = new THREE.Mesh(poleGeo, archMat)
    leftPole.position.copy(position)
    leftPole.position.x -= 2.85
    leftPole.position.y += 2
    leftPole.castShadow = true
    this.scene.add(leftPole)

    const rightPole = new THREE.Mesh(poleGeo, archMat)
    rightPole.position.copy(position)
    rightPole.position.x += 2.85
    rightPole.position.y += 2
    rightPole.castShadow = true
    this.scene.add(rightPole)

    this.finishMesh = archTop
  }

  checkPlayer(playerPos: THREE.Vector3): { checkpoint: number; finished: boolean } {
    let result = { checkpoint: -1, finished: false }

    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i]
      if (!cp.activated && cp.trigger.containsPoint(playerPos)) {
        cp.activated = true
        const mat = cp.mesh.material as THREE.MeshStandardMaterial
        mat.color.setHex(0x22cc22)
        mat.emissive.setHex(0x115511)
        result.checkpoint = i
      }
    }

    if (this.finishTrigger && this.finishTrigger.containsPoint(playerPos)) {
      result.finished = true
    }

    return result
  }

  getCheckpointData(index: number): CheckpointData | null {
    if (index < 0 || index >= this.checkpoints.length) return null

    const cp = this.checkpoints[index]
    return {
      position: { x: cp.position.x, y: cp.position.y, z: cp.position.z },
      rotation: cp.rotation
    }
  }

  getStartData(): CheckpointData {
    if (this.checkpoints.length > 0) {
      return this.getCheckpointData(0)!
    }
    return { position: { x: 0, y: 2, z: 0 }, rotation: 0 }
  }

  reset(): void {
    for (const cp of this.checkpoints) {
      cp.activated = false
      const mat = cp.mesh.material as THREE.MeshStandardMaterial
      mat.color.setHex(0x44aa44)
      mat.emissive.setHex(0x224422)
    }
  }

  clear(): void {
    for (const cp of this.checkpoints) {
      this.scene.remove(cp.mesh)
    }
    if (this.finishMesh) {
      this.scene.remove(this.finishMesh)
    }
    this.checkpoints = []
    this.finishTrigger = null
    this.finishMesh = null
  }
}
