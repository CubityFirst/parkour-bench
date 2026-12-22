import * as THREE from 'three'
import { CollisionWorld } from './CollisionWorld'
import { CheckpointSystem } from './Checkpoints'

export class Level {
  scene: THREE.Scene
  collisionWorld: CollisionWorld
  checkpoints: CheckpointSystem

  private whiteMat: THREE.MeshStandardMaterial
  private redMat: THREE.MeshStandardMaterial
  private grayMat: THREE.MeshStandardMaterial
  private glassMat: THREE.MeshStandardMaterial

  constructor(scene: THREE.Scene, collisionWorld: CollisionWorld) {
    this.scene = scene
    this.collisionWorld = collisionWorld
    this.checkpoints = new CheckpointSystem(scene)

    this.whiteMat = new THREE.MeshStandardMaterial({
      color: 0xf5f5f5,
      roughness: 0.6,
      metalness: 0.1
    })

    this.redMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      roughness: 0.4,
      metalness: 0.2
    })

    this.grayMat = new THREE.MeshStandardMaterial({
      color: 0x888888,
      roughness: 0.7,
      metalness: 0.0
    })

    this.glassMat = new THREE.MeshStandardMaterial({
      color: 0x87ceeb,
      roughness: 0.1,
      metalness: 0.8,
      transparent: true,
      opacity: 0.6
    })
  }

  build(): void {
    this.buildSection1_Tutorial()
    this.buildSection2_RooftopJumps()
    this.buildSection3_SlidingChallenge()
    this.buildSection4_WallRun()
    this.buildSection5_Combination()
    this.buildSection6_FinalSprint()
    this.buildBackgroundCity()
  }

  private addRooftop(x: number, y: number, z: number, width: number, depth: number, height = 2): THREE.Mesh {
    const geo = new THREE.BoxGeometry(width, height, depth)
    const mesh = new THREE.Mesh(geo, this.whiteMat)
    mesh.position.set(x, y - height / 2, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.scene.add(mesh)

    this.collisionWorld.addBox(
      new THREE.Vector3(x - width / 2, y - height, z - depth / 2),
      new THREE.Vector3(x + width / 2, y, z + depth / 2)
    )

    return mesh
  }

  private addObstacle(x: number, y: number, z: number, width: number, height: number, depth: number, material: THREE.Material, options?: {
    isVaultable?: boolean
    isWallRun?: boolean
    wallNormal?: THREE.Vector3
    isLedge?: boolean
  }): THREE.Mesh {
    const geo = new THREE.BoxGeometry(width, height, depth)
    const mesh = new THREE.Mesh(geo, material)
    mesh.position.set(x, y + height / 2, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.scene.add(mesh)

    this.collisionWorld.addBox(
      new THREE.Vector3(x - width / 2, y, z - depth / 2),
      new THREE.Vector3(x + width / 2, y + height, z + depth / 2),
      {
        isVaultable: options?.isVaultable,
        isWallRun: options?.isWallRun,
        wallNormal: options?.wallNormal,
        isLedge: options?.isLedge,
        ledgeTop: options?.isLedge ? y + height : undefined
      }
    )

    return mesh
  }

  private addRailing(x: number, y: number, z: number, length: number, rotation = 0): void {
    const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 8)
    const railGeo = new THREE.CylinderGeometry(0.03, 0.03, length, 8)
    const railMat = new THREE.MeshStandardMaterial({ color: 0x666666, metalness: 0.8, roughness: 0.3 })

    const group = new THREE.Group()

    const topRail = new THREE.Mesh(railGeo, railMat)
    topRail.rotation.z = Math.PI / 2
    topRail.position.y = 1
    group.add(topRail)

    for (let i = 0; i <= length; i += 1.5) {
      const pole = new THREE.Mesh(poleGeo, railMat)
      pole.position.x = -length / 2 + i
      pole.position.y = 0.5
      group.add(pole)
    }

    group.position.set(x, y, z)
    group.rotation.y = rotation
    this.scene.add(group)
  }

  private buildSection1_Tutorial(): void {
    this.addRooftop(0, 0, 0, 20, 25, 3)

    this.checkpoints.addCheckpoint(new THREE.Vector3(0, 0.1, 8), 0)

    this.addObstacle(-3, 0, -2, 2, 0.8, 2, this.redMat, { isVaultable: true })

    this.addObstacle(3, 0, -5, 3, 0.4, 6, this.grayMat)

    this.addRailing(-9, 0, 5, 8, Math.PI / 2)
    this.addRailing(9, 0, 5, 8, Math.PI / 2)
  }

  private buildSection2_RooftopJumps(): void {
    this.addRooftop(0, 0, -20, 12, 10, 3)

    this.addRooftop(12, 1, -25, 10, 10, 3)
    this.addObstacle(12, 1, -21, 1, 0.3, 2, this.redMat)

    this.addRooftop(25, 2, -22, 8, 12, 3)

    this.addRooftop(37, 3, -20, 10, 10, 3)
    this.checkpoints.addCheckpoint(new THREE.Vector3(37, 3.1, -20), -Math.PI / 2)

    this.addRailing(0, 0, -25, 10, 0)
    this.addRailing(25, 2, -28, 6, 0)
  }

  private buildSection3_SlidingChallenge(): void {
    this.addRooftop(50, 3, -15, 25, 15, 3)

    this.addObstacle(43, 3, -12, 8, 1.2, 1, this.grayMat)
    this.addObstacle(43, 3, -18, 8, 1.2, 1, this.grayMat)

    this.addObstacle(52, 3, -15, 1, 1.2, 10, this.grayMat)

    this.addObstacle(58, 3, -12, 6, 1.2, 1, this.grayMat)
    this.addObstacle(58, 3, -18, 6, 1.2, 1, this.grayMat)

    this.addObstacle(43, 3, -15, 1, 0.5, 1, this.redMat)
    this.addObstacle(58, 3, -15, 1, 0.5, 1, this.redMat)

    this.addRooftop(70, 3, -12, 10, 10, 3)
    this.checkpoints.addCheckpoint(new THREE.Vector3(70, 3.1, -12), -Math.PI / 2)
  }

  private buildSection4_WallRun(): void {
    this.addRooftop(82, 2, -12, 8, 8, 3)

    this.addObstacle(90, 2, -8, 0.5, 6, 20, this.redMat, {
      isWallRun: true,
      wallNormal: new THREE.Vector3(-1, 0, 0)
    })

    this.addRooftop(100, 2, 2, 10, 10, 3)
    this.checkpoints.addCheckpoint(new THREE.Vector3(100, 2.1, 2), Math.PI)

    this.addObstacle(100, 2, -1, 2, 0.6, 2, this.redMat, { isVaultable: true })
  }

  private buildSection5_Combination(): void {
    this.addRooftop(100, 2, 18, 12, 12, 3)

    this.addObstacle(96, 2, 15, 2, 0.7, 2, this.redMat, { isVaultable: true })

    this.addObstacle(100, 2, 20, 8, 1.2, 1, this.grayMat)

    this.addRooftop(90, 4, 30, 8, 8, 3)

    this.addObstacle(95, 2, 26, 0.5, 8, 10, this.redMat, {
      isWallRun: true,
      wallNormal: new THREE.Vector3(-1, 0, 0)
    })

    this.addRooftop(78, 5, 35, 10, 10, 3)

    this.addObstacle(78, 5, 32, 6, 1.2, 1, this.grayMat)

    this.addRooftop(65, 5, 40, 10, 12, 3)
    this.checkpoints.addCheckpoint(new THREE.Vector3(65, 5.1, 40), Math.PI)
  }

  private buildSection6_FinalSprint(): void {
    this.addRooftop(50, 5, 45, 12, 10, 3)

    this.addRooftop(35, 6, 48, 10, 8, 3)

    this.addObstacle(35, 6, 45, 3, 0.6, 2, this.redMat, { isVaultable: true })

    this.addRooftop(20, 6, 50, 12, 10, 3)

    this.addRooftop(5, 7, 52, 10, 8, 3)

    this.addRooftop(-10, 7, 55, 15, 12, 3)

    this.checkpoints.setFinish(new THREE.Vector3(-10, 7.1, 60))

    this.addRailing(-10, 7, 49, 12, 0)
  }

  private buildBackgroundCity(): void {
    const buildingMat = new THREE.MeshStandardMaterial({
      color: 0xdddddd,
      roughness: 0.5,
      metalness: 0.1
    })

    const positions = [
      { x: -60, z: -40, h: 80 },
      { x: -50, z: 30, h: 100 },
      { x: 50, z: -60, h: 70 },
      { x: 120, z: 20, h: 90 },
      { x: -30, z: -70, h: 60 },
      { x: 80, z: 70, h: 85 },
      { x: -80, z: 10, h: 75 },
      { x: 140, z: -30, h: 110 },
      { x: -70, z: 70, h: 65 },
      { x: 110, z: -50, h: 95 },
      { x: 30, z: -80, h: 55 },
      { x: -40, z: 90, h: 80 }
    ]

    for (const pos of positions) {
      const width = 15 + Math.random() * 20
      const depth = 15 + Math.random() * 20

      const geo = new THREE.BoxGeometry(width, pos.h, depth)
      const mesh = new THREE.Mesh(geo, buildingMat)
      mesh.position.set(pos.x, pos.h / 2 - 30, pos.z)
      mesh.castShadow = true
      mesh.receiveShadow = true
      this.scene.add(mesh)

      const windowRows = Math.floor(pos.h / 4)
      const windowCols = Math.floor(width / 3)

      for (let row = 0; row < windowRows; row++) {
        for (let col = 0; col < windowCols; col++) {
          if (Math.random() > 0.3) {
            const windowGeo = new THREE.PlaneGeometry(1.5, 2)
            const windowMesh = new THREE.Mesh(windowGeo, this.glassMat)
            windowMesh.position.set(
              pos.x - width / 2 + 2 + col * 3,
              pos.h / 2 - 30 - pos.h / 2 + 3 + row * 4,
              pos.z + depth / 2 + 0.1
            )
            this.scene.add(windowMesh)
          }
        }
      }
    }

    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2
      const dist = 200 + Math.random() * 100
      const x = Math.cos(angle) * dist
      const z = Math.sin(angle) * dist
      const height = 40 + Math.random() * 80
      const width = 10 + Math.random() * 15

      const geo = new THREE.BoxGeometry(width, height, width)
      const mesh = new THREE.Mesh(geo, buildingMat)
      mesh.position.set(x, height / 2 - 40, z)
      this.scene.add(mesh)
    }
  }

  reset(): void {
    this.checkpoints.reset()
  }
}
