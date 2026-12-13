import * as THREE from 'three';
import { type Box, type CollisionWorld, type MaterialKey } from './CollisionWorld';

export interface Checkpoint {
  id: number;
  /** Activates when the player passes this z coordinate (the route runs toward -z). */
  triggerZ: number;
  spawn: { x: number; y: number; z: number };
}

export interface RouteHint {
  /** Shown while the player's z is between `from` (higher) and `to` (lower). */
  from: number;
  to: number;
  text: string;
}

interface BlockOptions {
  /** Draw only; do not add collision. */
  visual?: boolean;
  /** Vertical surface the player can wall-run along. */
  wallRun?: boolean;
}

/**
 * The hand-authored rooftop route. The route runs down the -Z axis in a corridor 10 m wide.
 * Section layout:
 *   1 tutorial  (z 0 .. -33)      2 rooftop jumps (-33 .. -70)
 *   3 slide     (-70 .. -100)    4 wall run      (-100 .. -124)
 *   5 combo     (-124 .. -153)   6 final sprint  (-153 .. -195)
 */
export class Level {
  readonly spawn = { x: 0, y: 0, z: -2 };
  readonly finishZ = -189.5;
  readonly killY = -18;

  readonly checkpoints: Checkpoint[] = [
    { id: 1, triggerZ: -34, spawn: { x: 0, y: 0, z: -34.8 } },
    { id: 2, triggerZ: -71, spawn: { x: 0, y: 0, z: -71.8 } },
    { id: 3, triggerZ: -101, spawn: { x: 0, y: 0, z: -101.8 } },
    { id: 4, triggerZ: -125, spawn: { x: 0, y: 0, z: -125.8 } },
    { id: 5, triggerZ: -147, spawn: { x: 0, y: 0, z: -147.8 } },
  ];

  readonly hints: RouteHint[] = [
    { from: -1, to: -9, text: 'HOLD SHIFT TO SPRINT' },
    { from: -9.5, to: -16, text: 'PRESS E TO VAULT THE RED BLOCK' },
    { from: -17, to: -23, text: 'HOLD CTRL TO SLIDE UNDER THE BEAM' },
    { from: -24, to: -33, text: 'SPRINT AND JUMP THE GAP' },
    { from: -34, to: -55, text: 'CHAIN JUMPS BETWEEN ROOFTOPS' },
    { from: -56, to: -69, text: 'KEEP YOUR MOMENTUM' },
    { from: -71, to: -99, text: 'SLIDE UNDER EVERY RED BEAM' },
    { from: -100, to: -116, text: 'JUMP AT THE RED-STRIPED WALL AND RUN' },
    { from: -117, to: -123, text: 'NEXT: VAULT, LEDGE, SLIDE' },
    { from: -124, to: -133, text: 'PRESS E TO VAULT' },
    { from: -134, to: -136.5, text: 'JUMP INTO THE EDGE TO CLIMB UP' },
    { from: -136.6, to: -140, text: 'SLIDE UNDER THE BEAM' },
    { from: -141, to: -152, text: 'SPRINT ACROSS THE GAP' },
    { from: -153, to: -188, text: 'FINAL SPRINT: FINISH AHEAD' },
  ];

  private readonly group = new THREE.Group();
  private readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  private readonly materials: Record<MaterialKey, THREE.MeshStandardMaterial>;
  private readonly markers: THREE.Mesh[] = [];
  private readonly markerBaseY: number[] = [];

  constructor(scene: THREE.Scene, private readonly world: CollisionWorld) {
    this.materials = {
      white: new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.82 }),
      concrete: new THREE.MeshStandardMaterial({ color: 0xaab3be, roughness: 0.95 }),
      red: new THREE.MeshStandardMaterial({
        color: 0xe0161c,
        roughness: 0.42,
        emissive: 0xff1a1a,
        emissiveIntensity: 0.25,
      }),
      dark: new THREE.MeshStandardMaterial({ color: 0x2f353d, roughness: 0.6, metalness: 0.25 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x9fd0ee,
        roughness: 0.15,
        metalness: 0.3,
        transparent: true,
        opacity: 0.9,
      }),
    };
    scene.add(this.group);
    this.buildSections();
    this.buildRouteMarkers();
    this.buildCheckpointStripes();
    this.buildFinishGate();
  }

  /** Per-frame visual animation: route markers bob, red guide surfaces pulse (Runner Vision). */
  update(timeSeconds: number): void {
    this.materials.red.emissiveIntensity = 0.2 + 0.18 * (0.5 + 0.5 * Math.sin(timeSeconds * 2.4));
    this.markers.forEach((m, i) => {
      m.position.y = this.markerBaseY[i] + Math.sin(timeSeconds * 2 + i) * 0.14;
      m.rotation.y = timeSeconds * 1.4;
    });
  }

  private buildSections(): void {
    // ---- Section 1: movement tutorial ------------------------------------------
    this.roof(0, -28, 0);
    this.block(-2, 0, -13.2, 2, 1.0, -12, 'red'); // small vault block
    this.block(-5, 1.2, -20, 5, 2.4, -19.2, 'red'); // slide beam
    this.block(-5, 0, -20, -4.5, 2.4, -19.2, 'dark'); // beam posts
    this.block(4.5, 0, -20, 5, 2.4, -19.2, 'dark');

    // ---- Section 2: rooftop jumps -----------------------------------------------
    this.roof(-33, -41, 0);
    this.roof(-46.5, -54, 0.8);
    this.block(2.5, 0.8, -50, 4.5, 1.8, -48.5, 'red'); // red ventilation duct
    this.roof(-59.5, -70, 0);

    // ---- Section 3: sliding challenge -------------------------------------------
    this.roof(-70, -100, 0);
    this.block(-5.5, 0, -100, -5, 3, -70, 'concrete'); // side walls
    this.block(5, 0, -100, 5.5, 3, -70, 'concrete');
    for (const z of [-76, -84, -92]) {
      this.block(-5, 1.2, z - 0.5, 5, 2.6, z + 0.5, 'red'); // low ventilation beams
    }
    this.block(-4.5, 0, -80.5, -2.5, 1.0, -79, 'dark');
    this.block(1.5, 0, -88, 4.5, 1.2, -86.5, 'dark');
    this.block(-4.5, 0, -96, -1.5, 0.9, -94.5, 'dark');

    // ---- Section 4: wall run across a gap --------------------------------------
    this.roof(-100, -104, 0);
    // Pit from z -104 to -116 is too wide to jump. The tall wall beside it is the way across.
    this.roof(-116, -124, 0);
    this.block(5, 0, -116, 5.5, 7, -100, 'white', { wallRun: true });
    this.block(5.5, 4.2, -115.6, 5.56, 4.8, -100.4, 'red', { visual: true });

    // ---- Section 5: parkour combination ----------------------------------------
    this.roof(-124, -134, 0);
    this.block(-2, 0, -129.2, 2, 1.1, -128, 'red'); // vault block
    this.roof(-134, -141, 1.4); // raised ledge roof: mantle it
    this.block(-5, 1.4, -138.2, -4.5, 3.4, -137, 'dark'); // beam supports
    this.block(4.5, 1.4, -138.2, 5, 3.4, -137, 'dark');
    this.block(-5, 2.5, -138.2, 5, 3.4, -137, 'red'); // beam: slide underneath
    this.roof(-146.5, -153, 0);

    // ---- Section 6: final sprint -----------------------------------------------
    this.roof(-158.5, -165, 1.0);
    this.roof(-170.5, -178, 0);
    this.roof(-183.5, -195, 0);
  }

  private roof(zNear: number, zFar: number, top: number): void {
    this.block(-5, top - 6, zFar, 5, top, zNear, 'white');
  }

  private block(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    material: MaterialKey,
    options: BlockOptions = {},
  ): void {
    if (!options.visual) {
      const box: Box = { minX, minY, minZ, maxX, maxY, maxZ, material, wallRun: options.wallRun };
      this.world.add(box);
    }
    const mesh = new THREE.Mesh(this.unitBox, this.materials[material]);
    mesh.scale.set(maxX - minX, maxY - minY, maxZ - minZ);
    mesh.position.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  private buildRouteMarkers(): void {
    const geometry = new THREE.OctahedronGeometry(0.34);
    const material = new THREE.MeshStandardMaterial({
      color: 0xff2020,
      emissive: 0xff2020,
      emissiveIntensity: 0.8,
      roughness: 0.3,
    });
    // Floating red markers above the important gaps, so the intended route reads at a glance.
    const points: [number, number][] = [
      [-30.5, 2.4],
      [-43.75, 2.4],
      [-56.75, 2.4],
      [-110, 3.4],
      [-143.75, 2.4],
      [-155.75, 2.6],
      [-167.75, 2.4],
      [-180.75, 2.4],
    ];
    for (const [z, y] of points) {
      const marker = new THREE.Mesh(geometry, material);
      marker.position.set(0, y, z);
      this.group.add(marker);
      this.markers.push(marker);
      this.markerBaseY.push(y);
    }
  }

  private buildCheckpointStripes(): void {
    const material = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    for (const cp of this.checkpoints) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.5), material);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.015, cp.triggerZ - 0.25);
      this.group.add(stripe);
    }
  }

  private buildFinishGate(): void {
    const z = this.finishZ;
    this.block(-5.4, 0, z - 0.5, -5, 4.6, z + 0.5, 'red', { visual: true });
    this.block(5, 0, z - 0.5, 5.4, 4.6, z + 0.5, 'red', { visual: true });
    this.block(-5.4, 4.2, z - 0.5, 5.4, 4.6, z + 0.5, 'red', { visual: true });
  }
}
