import * as THREE from 'three'

export class CityGenerator {
  private scene: THREE.Scene
  private buildings: THREE.Group

  constructor(scene: THREE.Scene) {
    this.scene = scene
    this.buildings = new THREE.Group()
    this.buildings.name = 'background-city'
    this.scene.add(this.buildings)
  }

  generate(): void {
    const buildingMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5f5f5,
      roughness: 0.9,
      metalness: 0.1
    })

    const glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x87ceeb,
      roughness: 0.1,
      metalness: 0.8,
      transparent: true,
      opacity: 0.7
    })

    const darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x2a2a3a,
      roughness: 0.5,
      metalness: 0.3
    })

    const gridSize = 12
    const spacing = 50
    const minDist = 80

    for (let x = -gridSize; x <= gridSize; x++) {
      for (let z = -gridSize; z <= gridSize; z++) {
        const wx = x * spacing + (Math.random() - 0.5) * 20
        const wz = z * spacing + (Math.random() - 0.5) * 20

        const dist = Math.sqrt(wx * wx + wz * wz)
        if (dist < minDist) continue

        const height = 30 + Math.random() * 100
        const width = 15 + Math.random() * 25
        const depth = 15 + Math.random() * 25

        const isGlass = Math.random() > 0.5
        const material = isGlass ? glassMaterial : (Math.random() > 0.3 ? buildingMaterial : darkMaterial)

        const geometry = new THREE.BoxGeometry(width, height, depth)
        const building = new THREE.Mesh(geometry, material)
        building.position.set(wx, height / 2 - 50, wz)
        building.castShadow = true
        building.receiveShadow = true
        this.buildings.add(building)

        if (!isGlass && Math.random() > 0.6) {
          const antennaHeight = 5 + Math.random() * 10
          const antennaGeo = new THREE.CylinderGeometry(0.2, 0.2, antennaHeight)
          const antenna = new THREE.Mesh(antennaGeo, darkMaterial)
          antenna.position.set(wx, height / 2 - 50 + height / 2 + antennaHeight / 2, wz)
          this.buildings.add(antenna)
        }
      }
    }
  }

  clear(): void {
    while (this.buildings.children.length > 0) {
      const child = this.buildings.children[0]
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
      }
      this.buildings.remove(child)
    }
  }
}
