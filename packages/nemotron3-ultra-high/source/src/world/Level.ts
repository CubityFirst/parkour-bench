import * as THREE from 'three';
import { CollisionWorld, Collider } from './CollisionWorld';
import { CityGenerator } from './CityGenerator';
import { CheckpointSystem } from './Checkpoints';

export interface LevelSection {
  start: THREE.Vector3;
  end: THREE.Vector3;
  name: string;
}

export class Level {
  private scene: THREE.Scene;
  private collisionWorld: CollisionWorld;
  private cityGenerator: CityGenerator;
  private checkpointSystem: CheckpointSystem;

  private sections: LevelSection[] = [];
  private currentSectionIndex: number = 0;
  private spawnPoint: THREE.Vector3 = new THREE.Vector3(0, 1.9, 0);
  private finishPosition: THREE.Vector3 = new THREE.Vector3(0, 2, 400);
  private finishTrigger: THREE.Mesh | null = null;

  private rooftopMeshes: THREE.Mesh[] = [];
  private redElements: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene, collisionWorld: CollisionWorld) {
    this.scene = scene;
    this.collisionWorld = collisionWorld;
    this.cityGenerator = new CityGenerator(scene, collisionWorld);
    this.checkpointSystem = new CheckpointSystem(this);
  }

  public build(): void {
    this.createRooftops();
    this.createBackgroundCity();
    this.createCheckpoints();
    this.createFinishTrigger();
    this.defineSections();
  }

  private createRooftops(): void {
    const whiteMaterial = this.createWhiteMaterial();
    const redMaterial = this.createRedMaterial();
    const glassMaterial = this.createGlassMaterial();
    const grayMaterial = this.createGrayMaterial();

    // Section 1: Tutorial Rooftop (large starting area)
    this.createRooftop(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(30, 1, 40),
      whiteMaterial,
      0
    );
    
    // Tutorial obstacles
    this.createBox(new THREE.Vector3(-8, 1.5, 5), new THREE.Vector3(3, 3, 3), redMaterial, true); // Vault obstacle
    this.createBox(new THREE.Vector3(8, 1, 5), new THREE.Vector3(4, 2, 4), whiteMaterial); // Jump over
    this.createCylinder(new THREE.Vector3(0, 1.5, 15), 1.5, 3, redMaterial, true); // Red pipe
    
    // Gap after tutorial
    this.createRooftop(
      new THREE.Vector3(0, 0, 50),
      new THREE.Vector3(25, 1, 20),
      whiteMaterial,
      0
    );
    this.createRedPlatform(new THREE.Vector3(0, 0.5, 55), new THREE.Vector3(8, 1, 8), redMaterial); // Red landing indicator

    // Section 2: Rooftop Jumps
    this.createRooftop(
      new THREE.Vector3(-15, 0, 80),
      new THREE.Vector3(20, 1, 25),
      whiteMaterial,
      0
    );
    this.createRedPlatform(new THREE.Vector3(-15, 0.5, 85), new THREE.Vector3(6, 1, 6), redMaterial);

    this.createRooftop(
      new THREE.Vector3(20, 0, 95),
      new THREE.Vector3(18, 1, 22),
      whiteMaterial,
      0
    );
    this.createRedPlatform(new THREE.Vector3(20, 0.5, 100), new THREE.Vector3(6, 1, 6), redMaterial);

    this.createRooftop(
      new THREE.Vector3(-10, 0, 125),
      new THREE.Vector3(22, 1, 20),
      whiteMaterial,
      0
    );
    this.createRedPlatform(new THREE.Vector3(-10, 0.5, 130), new THREE.Vector3(6, 1, 6), redMaterial);

    this.createRooftop(
      new THREE.Vector3(15, 2, 150),
      new THREE.Vector3(20, 1, 25),
      whiteMaterial,
      0
    );
    this.createRedPlatform(new THREE.Vector3(15, 2.5, 155), new THREE.Vector3(6, 1, 6), redMaterial);

    // Section 3: Sliding Challenge
    this.createRooftop(
      new THREE.Vector3(-5, 2, 185),
      new THREE.Vector3(35, 1, 50),
      whiteMaterial,
      0
    );

    // Low ventilation ducts to slide under
    for (let i = 0; i < 5; i++) {
      const z = 195 + i * 9;
      this.createCylinder(new THREE.Vector3(-10, 1.25, z), 2.5, 1.25, redMaterial, true);
      this.createCylinder(new THREE.Vector3(10, 1.25, z + 3), 2, 1.25, redMaterial, true);
      this.createBox(new THREE.Vector3(0, 1, z + 1.5), new THREE.Vector3(4, 2, 4), grayMaterial);
    }
    this.createRedPlatform(new THREE.Vector3(-5, 2.5, 230), new THREE.Vector3(8, 1, 8), redMaterial);

    // Section 4: Wall Run
    this.createRooftop(
      new THREE.Vector3(-20, 2, 245),
      new THREE.Vector3(15, 1, 20),
      whiteMaterial,
      0
    );
    this.createRedPlatform(new THREE.Vector3(-20, 2.5, 250), new THREE.Vector3(6, 1, 6), redMaterial);

    // Wall run wall - long vertical surface
    this.createWallRunWall(
      new THREE.Vector3(-28, 5, 270),
      new THREE.Vector3(2, 10, 35),
      redMaterial
    );

    // Landing platform after wall run
    this.createRooftop(
      new THREE.Vector3(-35, 4, 280),
      new THREE.Vector3(18, 1, 25),
      whiteMaterial,
      0
    );
    this.createRedPlatform(new THREE.Vector3(-35, 4.5, 285), new THREE.Vector3(8, 1, 8), redMaterial);

    // Section 5: Parkour Combination
    this.createRooftop(
      new THREE.Vector3(-50, 4, 315),
      new THREE.Vector3(20, 1, 20),
      whiteMaterial,
      0
    );
    
    // Vault obstacle
    this.createBox(new THREE.Vector3(-50, 1.5, 320), new THREE.Vector3(3, 3, 3), redMaterial, true);
    
    // Small gap with ledge grab
    this.createRooftop(
      new THREE.Vector3(-35, 3, 340),
      new THREE.Vector3(12, 1, 15),
      whiteMaterial,
      0
    );
    this.createRedPlatform(new THREE.Vector3(-35, 3.5, 342), new THREE.Vector3(5, 1, 5), redMaterial);

    // Wall run section
    this.createWallRunWall(
      new THREE.Vector3(-42, 5, 355),
      new THREE.Vector3(2, 8, 25),
      redMaterial
    );

    this.createRooftop(
      new THREE.Vector3(-50, 3, 370),
      new THREE.Vector3(18, 1, 20),
      whiteMaterial,
      0
    );
    this.createRedPlatform(new THREE.Vector3(-50, 3.5, 375), new THREE.Vector3(6, 1, 6), redMaterial);

    // Slide under pipe
    this.createCylinder(new THREE.Vector3(-50, 1.25, 385), 2.5, 1.25, redMaterial, true);

    // Section 6: Final Sprint
    this.createRooftop(
      new THREE.Vector3(-30, 3, 400),
      new THREE.Vector3(30, 1, 40),
      whiteMaterial,
      0
    );
    
    // Final jumps
    this.createBox(new THREE.Vector3(-20, 1, 410), new THREE.Vector3(3, 2, 3), whiteMaterial);
    this.createBox(new THREE.Vector3(-10, 1, 420), new THREE.Vector3(3, 2, 3), whiteMaterial);
    this.createBox(new THREE.Vector3(0, 1, 430), new THREE.Vector3(3, 2, 3), whiteMaterial);

    // Finish platform
    this.createRooftop(
      new THREE.Vector3(-15, 2, 450),
      new THREE.Vector3(30, 1, 30),
      whiteMaterial,
      0
    );

    // AC units and details
    this.addRooftopDetails();
  }

  private createRooftop(center: THREE.Vector3, size: THREE.Vector3, material: THREE.Material, rotation: number): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(center);
    mesh.position.y += size.y * 0.5;
    mesh.rotation.y = rotation;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.rooftopMeshes.push(mesh);
    
    this.collisionWorld.addBoxCollider(
      center.clone().add(new THREE.Vector3(0, size.y * 0.5, 0)),
      size.clone().multiplyScalar(0.5),
      new THREE.Euler(0, rotation, 0)
    );
    
    return mesh;
  }

  private createBox(position: THREE.Vector3, size: THREE.Vector3, material: THREE.Material, isRed: boolean = false): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.position.y += size.y * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    
    this.collisionWorld.addBoxCollider(
      position.clone().add(new THREE.Vector3(0, size.y * 0.5, 0)),
      size.clone().multiplyScalar(0.5)
    );
    
    if (isRed) this.redElements.push(mesh);
    return mesh;
  }

  private createCylinder(position: THREE.Vector3, radius: number, height: number, material: THREE.Material, isRed: boolean = false): THREE.Mesh {
    const geometry = new THREE.CylinderGeometry(radius, radius, height, 16);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.position.y += height * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    
    this.collisionWorld.addCylinderCollider(
      position.clone().add(new THREE.Vector3(0, height * 0.5, 0)),
      radius,
      height * 0.5
    );
    
    if (isRed) this.redElements.push(mesh);
    return mesh;
  }

  private createRedPlatform(position: THREE.Vector3, size: THREE.Vector3, material: THREE.Material): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.position.y += size.y * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.redElements.push(mesh);
    
    // Thin collider for visual platform
    this.collisionWorld.addBoxCollider(
      position.clone().add(new THREE.Vector3(0, size.y * 0.5, 0)),
      new THREE.Vector3(size.x * 0.5, size.y * 0.5, size.z * 0.5)
    );
    
    return mesh;
  }

  private createWallRunWall(position: THREE.Vector3, size: THREE.Vector3, material: THREE.Material): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.position.y += size.y * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.redElements.push(mesh);
    
    this.collisionWorld.addBoxCollider(
      position.clone().add(new THREE.Vector3(0, size.y * 0.5, 0)),
      size.clone().multiplyScalar(0.5)
    );
    
    return mesh;
  }

  private addRooftopDetails(): void {
    const grayMaterial = this.createGrayMaterial();
    const glassMaterial = this.createGlassMaterial();
    const redMaterial = this.createRedMaterial();

    // Add AC units, vents, pipes on rooftops
    const detailPositions = [
      { pos: new THREE.Vector3(-10, 0, 5), size: new THREE.Vector3(2, 1.5, 2) },
      { pos: new THREE.Vector3(10, 0, 10), size: new THREE.Vector3(1.5, 1, 1.5) },
      { pos: new THREE.Vector3(-12, 0, 85), size: new THREE.Vector3(2, 2, 2) },
      { pos: new THREE.Vector3(18, 0, 100), size: new THREE.Vector3(1.5, 1.5, 1.5) },
      { pos: new THREE.Vector3(-8, 0, 130), size: new THREE.Vector3(2, 1.5, 2) },
      { pos: new THREE.Vector3(12, 0, 155), size: new THREE.Vector3(1.5, 2, 1.5) },
      { pos: new THREE.Vector3(-15, 0, 250), size: new THREE.Vector3(2, 1.5, 2) },
      { pos: new THREE.Vector3(-30, 0, 285), size: new THREE.Vector3(1.5, 1, 1.5) },
      { pos: new THREE.Vector3(-45, 0, 320), size: new THREE.Vector3(2, 2, 2) },
      { pos: new THREE.Vector3(-40, 0, 375), size: new THREE.Vector3(1.5, 1.5, 1.5) },
    ];

    for (const detail of detailPositions) {
      this.createBox(detail.pos, detail.size, grayMaterial);
    }

    // Red pipes on walls
    this.createCylinder(new THREE.Vector3(-28, 5, 270), 0.3, 35, redMaterial, true);
    this.createCylinder(new THREE.Vector3(-42, 5, 355), 0.3, 25, redMaterial, true);

    // Glass buildings nearby
    this.createGlassBuilding(new THREE.Vector3(60, 15, 20), new THREE.Vector3(20, 30, 20), glassMaterial);
    this.createGlassBuilding(new THREE.Vector3(-60, 20, 100), new THREE.Vector3(25, 40, 25), glassMaterial);
    this.createGlassBuilding(new THREE.Vector3(80, 15, 200), new THREE.Vector3(18, 30, 18), glassMaterial);
    this.createGlassBuilding(new THREE.Vector3(-80, 25, 300), new THREE.Vector3(22, 50, 22), glassMaterial);
    this.createGlassBuilding(new THREE.Vector3(50, 20, 400), new THREE.Vector3(20, 40, 20), glassMaterial);
  }

  private createGlassBuilding(center: THREE.Vector3, size: THREE.Vector3, material: THREE.Material): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(center);
    mesh.position.y += size.y * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    
    this.collisionWorld.addBoxCollider(
      center.clone().add(new THREE.Vector3(0, size.y * 0.5, 0)),
      size.clone().multiplyScalar(0.5)
    );
    
    return mesh;
  }

  private createBackgroundCity(): void {
    this.cityGenerator.generate();
  }

  private createCheckpoints(): void {
    this.checkpointSystem.addCheckpoint(
      new THREE.Vector3(0, 2, 0),
      new THREE.Euler(0, 0, 0),
      0
    );
    
    this.checkpointSystem.addCheckpoint(
      new THREE.Vector3(0, 2, 55),
      new THREE.Euler(0, 0, 0),
      1
    );
    
    this.checkpointSystem.addCheckpoint(
      new THREE.Vector3(-15, 2, 85),
      new THREE.Euler(0, 0, 0),
      2
    );
    
    this.checkpointSystem.addCheckpoint(
      new THREE.Vector3(-5, 4, 235),
      new THREE.Euler(0, 0, 0),
      3
    );
    
    this.checkpointSystem.addCheckpoint(
      new THREE.Vector3(-35, 6, 290),
      new THREE.Euler(0, Math.PI * 0.5, 0),
      4
    );
    
    this.checkpointSystem.addCheckpoint(
      new THREE.Vector3(-50, 5, 380),
      new THREE.Euler(0, 0, 0),
      5
    );
  }

  private createFinishTrigger(): void {
    const geometry = new THREE.BoxGeometry(20, 5, 2);
    const material = new THREE.MeshBasicMaterial({
      color: 0xFF0000,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.finishTrigger = new THREE.Mesh(geometry, material);
    this.finishTrigger.position.copy(this.finishPosition);
    this.finishTrigger.position.y += 2.5;
    this.scene.add(this.finishTrigger);
    
    // Finish text marker
    const finishGeometry = new THREE.BoxGeometry(15, 8, 0.5);
    const finishMaterial = this.createRedMaterial();
    const finishMesh = new THREE.Mesh(finishGeometry, finishMaterial);
    finishMesh.position.set(this.finishPosition.x, this.finishPosition.y + 6, this.finishPosition.z);
    finishMesh.rotation.x = -Math.PI * 0.1;
    this.scene.add(finishMesh);
    this.redElements.push(finishMesh);

    // Animated arrows
    for (let i = 0; i < 3; i++) {
      const arrowGeo = new THREE.ConeGeometry(1.5, 4, 4);
      const arrowMat = this.createRedMaterial();
      const arrow = new THREE.Mesh(arrowGeo, arrowMat);
      arrow.position.set(
        this.finishPosition.x + (i - 1) * 5,
        this.finishPosition.y + 4,
        this.finishPosition.z - 3
      );
      arrow.rotation.x = -Math.PI * 0.5;
      this.scene.add(arrow);
      this.redElements.push(arrow);
      
      // Store animation data
      (arrow as any).userData = { baseY: arrow.position.y, offset: i * 0.5 };
    }
  }

  public checkFinishTrigger(playerPos: THREE.Vector3): boolean {
    if (!this.finishTrigger) return false;
    const box = new THREE.Box3().setFromObject(this.finishTrigger);
    return box.containsPoint(playerPos);
  }

  private defineSections(): void {
    this.sections = [
      { start: new THREE.Vector3(0, 0, 0), end: new THREE.Vector3(0, 0, 50), name: 'Tutorial' },
      { start: new THREE.Vector3(0, 0, 50), end: new THREE.Vector3(15, 2, 170), name: 'Rooftop Jumps' },
      { start: new THREE.Vector3(15, 2, 170), end: new THREE.Vector3(-5, 2, 235), name: 'Sliding Challenge' },
      { start: new THREE.Vector3(-5, 2, 235), end: new THREE.Vector3(-35, 4, 290), name: 'Wall Run' },
      { start: new THREE.Vector3(-35, 4, 290), end: new THREE.Vector3(-50, 3, 390), name: 'Parkour Combo' },
      { start: new THREE.Vector3(-50, 3, 390), end: new THREE.Vector3(-15, 2, 480), name: 'Final Sprint' }
    ];
  }

  public getCurrentSection(playerPos: THREE.Vector3): number {
    for (let i = 0; i < this.sections.length; i++) {
      const section = this.sections[i];
      if (playerPos.z >= section.start.z - 10 && playerPos.z <= section.end.z + 10) {
        return i;
      }
    }
    return this.currentSectionIndex;
  }

  public getSectionName(index: number): string {
    return this.sections[index]?.name || 'Unknown';
  }

  public getSpawnPoint(): THREE.Vector3 {
    return this.spawnPoint.clone();
  }

  public getCheckpointSystem(): CheckpointSystem {
    return this.checkpointSystem;
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public respawnAtCheckpoint(): void {
    this.checkpointSystem.respawnAtLatest();
  }

  public fixedUpdate(dt: number): void {
    this.checkpointSystem.update(dt);
    this.animateFinishElements(dt);
  }

  public update(dt: number): void {
    // Non-physics updates
  }

  private animateFinishElements(dt: number): void {
    if (!this.finishTrigger) return;
    const time = performance.now() * 0.001;
    
    this.redElements.forEach((mesh, i) => {
      const userData = mesh.userData;
      if (userData && userData.baseY !== undefined) {
        mesh.position.y = userData.baseY + Math.sin(time * 2 + userData.offset) * 0.3;
      }
    });
  }

  public reset(): void {
    this.currentSectionIndex = 0;
    this.checkpointSystem.reset();
  }

  private createWhiteMaterial(): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color: 0xF5F5F5,
      roughness: 0.7,
      metalness: 0.05,
      envMapIntensity: 0.3
    });
  }

  private createRedMaterial(): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color: 0xE83E3E,
      roughness: 0.4,
      metalness: 0.1,
      emissive: 0xE83E3E,
      emissiveIntensity: 0.15,
      envMapIntensity: 0.5
    });
  }

  private createGlassMaterial(): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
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
  }

  private createGrayMaterial(): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color: 0xA0A0A0,
      roughness: 0.8,
      metalness: 0.1,
      envMapIntensity: 0.3
    });
  }

  public dispose(): void {
    this.rooftopMeshes.forEach(m => {
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach(mat => mat.dispose()); else m.material.dispose();
    });
    this.redElements.forEach(m => {
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach(mat => mat.dispose()); else m.material.dispose();
    });
  }
}