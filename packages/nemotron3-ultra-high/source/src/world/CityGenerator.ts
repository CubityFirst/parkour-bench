import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';

export class CityGenerator {
  private scene: THREE.Scene;
  private collisionWorld: CollisionWorld;

  private buildingMeshes: THREE.Mesh[] = [];
  private buildingMaterials: THREE.Material[] = [];

  constructor(scene: THREE.Scene, collisionWorld: CollisionWorld) {
    this.scene = scene;
    this.collisionWorld = collisionWorld;
  }

  public generate(): void {
    this.createDistantSkyline();
    this.createMidgroundBuildings();
    this.createGroundPlane();
  }

  private createDistantSkyline(): void {
    const glassMaterial = this.createGlassMaterial();
    const darkGlassMaterial = this.createDarkGlassMaterial();
    const concreteMaterial = this.createConcreteMaterial();

    // Far background skyscrapers (beyond playable area)
    const farPositions = [
      { pos: new THREE.Vector3(-200, 80, -100), size: new THREE.Vector3(30, 160, 30), rot: 0 },
      { pos: new THREE.Vector3(180, 100, -80), size: new THREE.Vector3(25, 200, 25), rot: 0.2 },
      { pos: new THREE.Vector3(-150, 120, -150), size: new THREE.Vector3(35, 240, 35), rot: -0.1 },
      { pos: new THREE.Vector3(220, 90, -120), size: new THREE.Vector3(20, 180, 20), rot: 0.3 },
      { pos: new THREE.Vector3(-250, 70, -200), size: new THREE.Vector3(40, 140, 40), rot: 0 },
      { pos: new THREE.Vector3(280, 110, -180), size: new THREE.Vector3(30, 220, 30), rot: -0.2 },
      { pos: new THREE.Vector3(-180, 150, -250), size: new THREE.Vector3(25, 300, 25), rot: 0.15 },
      { pos: new THREE.Vector3(300, 60, -220), size: new THREE.Vector3(35, 120, 35), rot: 0 },
      { pos: new THREE.Vector3(-300, 130, -300), size: new THREE.Vector3(28, 260, 28), rot: -0.1 },
      { pos: new THREE.Vector3(350, 90, -280), size: new THREE.Vector3(22, 180, 22), rot: 0.25 },
    ];

    for (const bp of farPositions) {
      const material = Math.random() > 0.5 ? glassMaterial : darkGlassMaterial;
      this.createBuilding(bp.pos, bp.size, material, bp.rot, false);
    }

    // Cluster of buildings on left side
    for (let i = 0; i < 8; i++) {
      const x = -120 + Math.random() * 40 - 20;
      const z = -50 + Math.random() * 100 - 50;
      const h = 60 + Math.random() * 100;
      const w = 15 + Math.random() * 15;
      const d = 15 + Math.random() * 15;
      const material = Math.random() > 0.4 ? glassMaterial : concreteMaterial;
      this.createBuilding(
        new THREE.Vector3(x, h * 0.5, z),
        new THREE.Vector3(w, h, d),
        material,
        (Math.random() - 0.5) * 0.5,
        false
      );
    }

    // Cluster on right side
    for (let i = 0; i < 8; i++) {
      const x = 120 + Math.random() * 40 - 20;
      const z = -50 + Math.random() * 100 - 50;
      const h = 60 + Math.random() * 100;
      const w = 15 + Math.random() * 15;
      const d = 15 + Math.random() * 15;
      const material = Math.random() > 0.4 ? glassMaterial : concreteMaterial;
      this.createBuilding(
        new THREE.Vector3(x, h * 0.5, z),
        new THREE.Vector3(w, h, d),
        material,
        (Math.random() - 0.5) * 0.5,
        false
      );
    }
  }

  private createMidgroundBuildings(): void {
    const glassMaterial = this.createGlassMaterial();
    const concreteMaterial = this.createConcreteMaterial();
    const whiteMaterial = this.createWhiteMaterial();

    // Buildings near the playable area (but not collidable for player)
    const midPositions = [
      { pos: new THREE.Vector3(-60, 25, 50), size: new THREE.Vector3(18, 50, 18) },
      { pos: new THREE.Vector3(70, 30, 80), size: new THREE.Vector3(20, 60, 20) },
      { pos: new THREE.Vector3(-80, 20, 150), size: new THREE.Vector3(22, 40, 22) },
      { pos: new THREE.Vector3(90, 35, 180), size: new THREE.Vector3(25, 70, 25) },
      { pos: new THREE.Vector3(-50, 15, 250), size: new THREE.Vector3(16, 30, 16) },
      { pos: new THREE.Vector3(60, 40, 280), size: new THREE.Vector3(20, 80, 20) },
      { pos: new THREE.Vector3(-70, 25, 320), size: new THREE.Vector3(18, 50, 18) },
      { pos: new THREE.Vector3(80, 30, 380), size: new THREE.Vector3(22, 60, 22) },
      { pos: new THREE.Vector3(-40, 20, 450), size: new THREE.Vector3(16, 40, 16) },
      { pos: new THREE.Vector3(50, 35, 500), size: new THREE.Vector3(20, 70, 20) },
    ];

    for (const bp of midPositions) {
      const material = Math.random() > 0.5 ? glassMaterial : concreteMaterial;
      this.createBuilding(bp.pos, bp.size, material, 0, false);
    }

    // White rooftop buildings (same style as playable area but decorative)
    for (let i = 0; i < 6; i++) {
      const x = (Math.random() - 0.5) * 100;
      const z = 100 + Math.random() * 400;
      const h = 5 + Math.random() * 10;
      const w = 20 + Math.random() * 30;
      const d = 20 + Math.random() * 30;
      this.createBuilding(
        new THREE.Vector3(x, h * 0.5, z),
        new THREE.Vector3(w, h, d),
        whiteMaterial,
        (Math.random() - 0.5) * 0.3,
        false
      );
    }
  }

  private createGroundPlane(): void {
    const geometry = new THREE.PlaneGeometry(2000, 2000);
    const material = new THREE.MeshStandardMaterial({
      color: 0x3D5A4A,
      roughness: 0.9,
      metalness: 0,
      envMapIntensity: 0.1
    });
    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -50;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Grid lines for city blocks
    const gridGeometry = new THREE.PlaneGeometry(2000, 2000, 40, 40);
    const gridMaterial = new THREE.MeshBasicMaterial({
      color: 0x2D4A3A,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
      depthWrite: false
    });
    const grid = new THREE.Mesh(gridGeometry, gridMaterial);
    grid.rotation.x = -Math.PI / 2;
    grid.position.y = -49.5;
    this.scene.add(grid);
  }

  private createBuilding(
    position: THREE.Vector3,
    size: THREE.Vector3,
    material: THREE.Material,
    rotation: number,
    addCollider: boolean
  ): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.rotation.y = rotation;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.buildingMeshes.push(mesh);

    if (addCollider) {
      this.collisionWorld.addBoxCollider(
        position.clone(),
        size.clone().multiplyScalar(0.5),
        new THREE.Euler(0, rotation, 0)
      );
    }

    // Add window details for glass buildings
    if (material === this.buildingMaterials.find(m => m.name === 'glass') || 
        (material as THREE.MeshPhysicalMaterial).transmission > 0) {
      this.addWindowDetails(mesh, size);
    }

    return mesh;
  }

  private addWindowDetails(building: THREE.Mesh, size: THREE.Vector3): void {
    const windowGeometry = new THREE.PlaneGeometry(1, 1.5);
    const windowMaterial = new THREE.MeshBasicMaterial({
      color: 0xFFFFFF,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const windowCountX = Math.floor(size.x / 4);
    const windowCountY = Math.floor(size.y / 3);
    const windowCountZ = Math.floor(size.z / 4);

    for (let face = 0; face < 4; face++) {
      const faceX = face % 2 === 0 ? size.x : size.z;
      const faceZ = face % 2 === 0 ? size.z : size.x;
      const countX = face % 2 === 0 ? windowCountX : windowCountZ;
      const countZ = face % 2 === 0 ? windowCountZ : windowCountX;

      for (let y = 0; y < windowCountY; y++) {
        for (let x = 0; x < countX; x++) {
          if (Math.random() > 0.3) continue; // Some windows dark
          
          const windowMesh = new THREE.Mesh(windowGeometry, windowMaterial);
          
          let wx = 0, wy = 0, wz = 0;
          const halfX = faceX * 0.5;
          const halfZ = faceZ * 0.5;
          const startX = -halfX + faceX / (countX + 1);
          
          switch (face) {
            case 0: // +Z
              wx = startX + x * (faceX / (countX + 1));
              wy = -size.y * 0.5 + (y + 1) * (size.y / (windowCountY + 1));
              wz = halfZ + 0.01;
              windowMesh.rotation.y = Math.PI;
              break;
            case 1: // +X
              wx = halfX + 0.01;
              wy = -size.y * 0.5 + (y + 1) * (size.y / (windowCountY + 1));
              wz = -(startX + x * (faceX / (countX + 1)));
              windowMesh.rotation.y = -Math.PI / 2;
              break;
            case 2: // -Z
              wx = -(startX + x * (faceX / (countX + 1)));
              wy = -size.y * 0.5 + (y + 1) * (size.y / (windowCountY + 1));
              wz = -halfZ - 0.01;
              windowMesh.rotation.y = 0;
              break;
            case 3: // -X
              wx = -halfX - 0.01;
              wy = -size.y * 0.5 + (y + 1) * (size.y / (windowCountY + 1));
              wz = startX + x * (faceX / (countX + 1));
              windowMesh.rotation.y = Math.PI / 2;
              break;
          }
          
          windowMesh.position.set(wx, wy, wz);
          building.add(windowMesh);
        }
      }
    }
  }

  private createGlassMaterial(): THREE.MeshPhysicalMaterial {
    const mat = new THREE.MeshPhysicalMaterial({
      name: 'glass',
      color: 0x88C0E8,
      roughness: 0.05,
      metalness: 0.9,
      transmission: 0.85,
      thickness: 0.5,
      ior: 1.5,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1,
      reflectivity: 1,
      transparent: true,
      opacity: 0.9
    });
    this.buildingMaterials.push(mat);
    return mat;
  }

  private createDarkGlassMaterial(): THREE.MeshPhysicalMaterial {
    const mat = new THREE.MeshPhysicalMaterial({
      name: 'darkglass',
      color: 0x1A3A5C,
      roughness: 0.1,
      metalness: 0.8,
      transmission: 0.7,
      thickness: 0.5,
      ior: 1.5,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1,
      reflectivity: 1,
      transparent: true,
      opacity: 0.8
    });
    this.buildingMaterials.push(mat);
    return mat;
  }

  private createConcreteMaterial(): THREE.MeshStandardMaterial {
    const mat = new THREE.MeshStandardMaterial({
      name: 'concrete',
      color: 0xA8B8C8,
      roughness: 0.8,
      metalness: 0.05,
      envMapIntensity: 0.3
    });
    this.buildingMaterials.push(mat);
    return mat;
  }

  private createWhiteMaterial(): THREE.MeshStandardMaterial {
    const mat = new THREE.MeshStandardMaterial({
      name: 'white',
      color: 0xF5F5F5,
      roughness: 0.7,
      metalness: 0.05,
      envMapIntensity: 0.3
    });
    this.buildingMaterials.push(mat);
    return mat;
  }

  public dispose(): void {
    this.buildingMeshes.forEach(m => {
      m.geometry.dispose();
      // Materials are shared, don't dispose here
    });
    this.buildingMaterials.forEach(m => m.dispose());
  }
}