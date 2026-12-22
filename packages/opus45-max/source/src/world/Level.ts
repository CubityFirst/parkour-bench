import * as THREE from 'three'
import { CollisionWorld } from './CollisionWorld'
import { CheckpointSystem } from './Checkpoints'
import { CityGenerator } from './CityGenerator'

export class Level {
  private scene: THREE.Scene
  collision: CollisionWorld
  checkpoints: CheckpointSystem
  private cityGenerator: CityGenerator
  private levelGroup: THREE.Group

  private whiteMaterial: THREE.MeshStandardMaterial
  private redMaterial: THREE.MeshStandardMaterial
  private grayMaterial: THREE.MeshStandardMaterial
  private darkMaterial: THREE.MeshStandardMaterial
  private glassMaterial: THREE.MeshStandardMaterial

  constructor(scene: THREE.Scene) {
    this.scene = scene
    this.collision = new CollisionWorld()
    this.checkpoints = new CheckpointSystem()
    this.cityGenerator = new CityGenerator(scene)
    this.levelGroup = new THREE.Group()
    this.levelGroup.name = 'level'
    this.scene.add(this.levelGroup)

    this.whiteMaterial = new THREE.MeshStandardMaterial({
      color: 0xfafafa,
      roughness: 0.8,
      metalness: 0.0
    })

    this.redMaterial = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      roughness: 0.4,
      metalness: 0.2
    })

    this.grayMaterial = new THREE.MeshStandardMaterial({
      color: 0x888888,
      roughness: 0.6,
      metalness: 0.3
    })

    this.darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.5,
      metalness: 0.4
    })

    this.glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x88ccee,
      roughness: 0.1,
      metalness: 0.8,
      transparent: true,
      opacity: 0.6
    })
  }

  build(): void {
    this.cityGenerator.generate()
    this.buildSection1()
    this.buildSection2()
    this.buildSection3()
    this.buildSection4()
    this.buildSection5()
    this.buildSection6()
  }

  private addRooftop(
    x: number, y: number, z: number,
    width: number, height: number, depth: number,
    material: THREE.Material = this.whiteMaterial
  ): void {
    const geometry = new THREE.BoxGeometry(width, height, depth)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y - height / 2, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.levelGroup.add(mesh)

    this.collision.addBox(
      new THREE.Vector3(x - width / 2, y - height, z - depth / 2),
      new THREE.Vector3(x + width / 2, y, z + depth / 2)
    )
  }

  private addObstacle(
    x: number, y: number, z: number,
    width: number, height: number, depth: number,
    material: THREE.Material,
    options: { vaultable?: boolean; wallRunnable?: boolean; slideUnder?: boolean } = {}
  ): void {
    const geometry = new THREE.BoxGeometry(width, height, depth)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y + height / 2, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.levelGroup.add(mesh)

    this.collision.addBox(
      new THREE.Vector3(x - width / 2, y, z - depth / 2),
      new THREE.Vector3(x + width / 2, y + height, z + depth / 2),
      {
        isVaultable: options.vaultable,
        isWallRunnable: options.wallRunnable,
        isSlideUnder: options.slideUnder
      }
    )
  }

  private addRailing(
    x: number, y: number, z: number,
    length: number, rotation: number = 0
  ): void {
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 1)
    const railGeo = new THREE.CylinderGeometry(0.03, 0.03, length)

    const group = new THREE.Group()

    for (let i = 0; i <= 1; i++) {
      const post = new THREE.Mesh(postGeo, this.grayMaterial)
      post.position.set(i * length - length / 2, 0.5, 0)
      post.castShadow = true
      group.add(post)
    }

    const rail = new THREE.Mesh(railGeo, this.grayMaterial)
    rail.rotation.z = Math.PI / 2
    rail.position.y = 1
    rail.castShadow = true
    group.add(rail)

    group.position.set(x, y, z)
    group.rotation.y = rotation
    this.levelGroup.add(group)
  }

  private buildSection1(): void {
    this.addRooftop(0, 0, 0, 25, 3, 25)

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(0, 1, 5),
      new THREE.Vector3(10, 4, 10)
    )

    this.addObstacle(-5, 0, -5, 2, 0.6, 2, this.redMaterial, { vaultable: true })

    const glassWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 8, 20),
      this.glassMaterial
    )
    glassWall.position.set(13, 4, 0)
    this.levelGroup.add(glassWall)

    const darkVent = new THREE.Mesh(
      new THREE.BoxGeometry(2, 1, 2),
      this.darkMaterial
    )
    darkVent.position.set(8, 0.5, 8)
    darkVent.castShadow = true
    this.levelGroup.add(darkVent)

    this.addRailing(10, 0, 0, 8, 0)
    this.addRailing(-10, 0, 0, 8, 0)

    const hintGeo = new THREE.PlaneGeometry(3, 1)
    const hintMat = new THREE.MeshBasicMaterial({
      color: 0xe63946,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    })
    const hint = new THREE.Mesh(hintGeo, hintMat)
    hint.rotation.x = -Math.PI / 2
    hint.position.set(0, 0.01, -10)
    this.levelGroup.add(hint)
  }

  private buildSection2(): void {
    const startZ = -18

    this.addRooftop(0, -1, startZ, 12, 3, 8)
    this.addRooftop(0, -2.5, startZ - 15, 10, 3, 8)
    this.addRooftop(8, -1.5, startZ - 28, 8, 3, 8)
    this.addRooftop(-5, -0.5, startZ - 40, 10, 3, 10)

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(-5, 0.5, startZ - 40),
      new THREE.Vector3(8, 4, 8)
    )

    this.addObstacle(0, -1, startZ - 2, 1, 0.5, 1, this.redMaterial, { vaultable: true })
    this.addObstacle(8, -1.5, startZ - 25, 1, 0.5, 1, this.redMaterial, { vaultable: true })

    for (let i = 0; i < 3; i++) {
      const pipeGeo = new THREE.CylinderGeometry(0.1, 0.1, 2)
      const pipe = new THREE.Mesh(pipeGeo, this.redMaterial)
      pipe.rotation.z = Math.PI / 2
      pipe.position.set(-3 + i * 3, -0.4, startZ - 42)
      pipe.castShadow = true
      this.levelGroup.add(pipe)
    }
  }

  private buildSection3(): void {
    const startZ = -65

    this.addRooftop(0, 0, startZ, 20, 3, 15)

    for (let i = 0; i < 4; i++) {
      this.addObstacle(-6 + i * 4, 0, startZ + 3, 3, 1.2, 4, this.grayMaterial, { slideUnder: false })
    }

    const lowBarGeo = new THREE.BoxGeometry(18, 0.3, 1)
    const lowBar = new THREE.Mesh(lowBarGeo, this.redMaterial)
    lowBar.position.set(0, 1.3, startZ - 2)
    lowBar.castShadow = true
    this.levelGroup.add(lowBar)

    this.collision.addBox(
      new THREE.Vector3(-9, 0.5, startZ - 2.5),
      new THREE.Vector3(9, 1.6, startZ - 1.5),
      { isSlideUnder: true }
    )

    this.addRooftop(0, 1, startZ - 18, 12, 3, 8)

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(0, 2, startZ - 18),
      new THREE.Vector3(10, 4, 6)
    )
  }

  private buildSection4(): void {
    const startZ = -92

    this.addRooftop(-8, 1, startZ, 8, 3, 8)

    this.addObstacle(-13, 1, startZ, 1, 8, 15, this.whiteMaterial, { wallRunnable: true })

    const wallStripeGeo = new THREE.BoxGeometry(0.1, 6, 12)
    const wallStripe = new THREE.Mesh(wallStripeGeo, this.redMaterial)
    wallStripe.position.set(-12.4, 5, startZ)
    this.levelGroup.add(wallStripe)

    this.addRooftop(10, 1, startZ - 8, 10, 3, 10)

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(10, 2, startZ - 8),
      new THREE.Vector3(8, 4, 8)
    )

    this.addObstacle(5, 1, startZ - 8, 1.5, 0.6, 1.5, this.redMaterial, { vaultable: true })
  }

  private buildSection5(): void {
    const startZ = -115

    this.addRooftop(10, 2, startZ, 12, 3, 10)

    this.addObstacle(6, 2, startZ + 2, 1.5, 0.7, 1.5, this.redMaterial, { vaultable: true })

    this.addRooftop(-5, 3.5, startZ - 10, 8, 3, 6)

    this.addObstacle(-10, 3.5, startZ - 10, 1, 10, 12, this.whiteMaterial, { wallRunnable: true })
    const stripe2Geo = new THREE.BoxGeometry(0.1, 8, 10)
    const stripe2 = new THREE.Mesh(stripe2Geo, this.redMaterial)
    stripe2.position.set(-9.4, 7.5, startZ - 10)
    this.levelGroup.add(stripe2)

    this.addRooftop(8, 4.5, startZ - 22, 10, 3, 8)

    for (let i = 0; i < 2; i++) {
      const ductGeo = new THREE.BoxGeometry(3, 1.5, 2)
      const duct = new THREE.Mesh(ductGeo, this.grayMaterial)
      duct.position.set(5 + i * 4, 5.25, startZ - 20)
      duct.castShadow = true
      duct.receiveShadow = true
      this.levelGroup.add(duct)
    }

    this.addObstacle(10, 4.5, startZ - 24, 2, 0.6, 2, this.redMaterial, { vaultable: true })

    this.addRooftop(0, 5.5, startZ - 35, 10, 3, 8)

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(0, 6.5, startZ - 35),
      new THREE.Vector3(8, 4, 6)
    )
  }

  private buildSection6(): void {
    const startZ = -158

    this.addRooftop(0, 6, startZ, 10, 3, 8)
    this.addRooftop(12, 5.5, startZ - 8, 8, 3, 6)
    this.addRooftop(0, 5, startZ - 18, 10, 3, 8)

    const finishGeo = new THREE.BoxGeometry(8, 4, 1)
    const finishMesh = new THREE.Mesh(finishGeo, this.redMaterial)
    finishMesh.position.set(0, 7, startZ - 21)
    finishMesh.castShadow = true
    this.levelGroup.add(finishMesh)

    const finishFrame1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 5, 0.3),
      this.redMaterial
    )
    finishFrame1.position.set(-4, 7.5, startZ - 21)
    this.levelGroup.add(finishFrame1)

    const finishFrame2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 5, 0.3),
      this.redMaterial
    )
    finishFrame2.position.set(4, 7.5, startZ - 21)
    this.levelGroup.add(finishFrame2)

    const finishTop = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.3, 0.3),
      this.redMaterial
    )
    finishTop.position.set(0, 10, startZ - 21)
    this.levelGroup.add(finishTop)

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(0, 6, startZ - 20),
      new THREE.Vector3(6, 4, 4),
      true
    )

    this.addRailing(5, 5, startZ - 15, 6, Math.PI / 2)
    this.addRailing(-5, 5, startZ - 15, 6, Math.PI / 2)
  }

  getStartPosition(): THREE.Vector3 {
    return new THREE.Vector3(0, 2, 8)
  }

  clear(): void {
    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0]
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
      }
      this.levelGroup.remove(child)
    }
    this.collision.clear()
    this.checkpoints.clear()
    this.cityGenerator.clear()
  }
}
