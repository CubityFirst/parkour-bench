import * as THREE from 'three';
import type { CollisionWorld } from './CollisionWorld';
import type { Checkpoint, CollisionBox } from '../types';

/** Shared materials for the level — created once and reused for low draw cost. */
export interface LevelMaterials {
  roof: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  redGlow: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
}

export interface HintZone {
  trigger: CollisionBox;
  text: string;
  id: string;
}

export interface PlatformInfo {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  topY: number;
}

/**
 * Builds the single hand-designed rooftop level: six sections (tutorial,
 * rooftop jumps, sliding, wall-run, parkour combination, final sprint),
 * checkpoints, runner-vision red accents and a finish line.
 *
 * Geometry and collision are added together via helpers so the collision boxes
 * always match the visible meshes (no invisible walls, no phantom floors).
 */
export class Level {
  readonly group = new THREE.Group();
  readonly checkpoints: Checkpoint[] = [];
  readonly hintZones: HintZone[] = [];
  readonly mat: LevelMaterials;

  spawn = { position: new THREE.Vector3(5, 40, 0), yaw: -Math.PI / 2 };
  finishTrigger!: CollisionBox;
  finishMarkerPos = new THREE.Vector3();

  private readonly baseY = 2;
  private disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

  constructor(private readonly collision: CollisionWorld) {
    this.mat = this.createMaterials();
    this.build();
  }

  private createMaterials(): LevelMaterials {
    const roof = new THREE.MeshStandardMaterial({ color: 0xeef1f5, roughness: 0.9, metalness: 0.0 });
    const concrete = new THREE.MeshStandardMaterial({ color: 0xd4d9e0, roughness: 0.85, metalness: 0.0 });
    const glass = new THREE.MeshStandardMaterial({
      color: 0x9fc3e3,
      roughness: 0.12,
      metalness: 0.35,
    });
    const red = new THREE.MeshStandardMaterial({ color: 0xe23227, roughness: 0.5, metalness: 0.05 });
    const redGlow = new THREE.MeshStandardMaterial({
      color: 0xe23227,
      roughness: 0.4,
      emissive: 0x4a0a06,
      emissiveIntensity: 0.6,
    });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2c313a, roughness: 0.6, metalness: 0.3 });
    const list = [roof, concrete, glass, red, redGlow, darkMetal];
    this.disposables.push(...list);
    return { roof, concrete, glass, red, redGlow, darkMetal };
  }

  // ------------------------------------------------------------- build helpers

  /** Add a building tower with a white roof slab; returns platform bounds. */
  private addTower(
    xMin: number,
    xMax: number,
    zMin: number,
    zMax: number,
    topY: number,
    facade: THREE.MeshStandardMaterial,
  ): PlatformInfo {
    const sx = xMax - xMin;
    const sz = zMax - zMin;
    const cx = (xMin + xMax) / 2;
    const cz = (zMin + zMax) / 2;
    const h = topY - this.baseY;

    const geo = new THREE.BoxGeometry(sx, h, sz);
    this.disposables.push(geo);
    const body = new THREE.Mesh(geo, facade);
    body.position.set(cx, this.baseY + h / 2, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const slabH = 0.5;
    const sgeo = new THREE.BoxGeometry(sx, slabH, sz);
    this.disposables.push(sgeo);
    const slab = new THREE.Mesh(sgeo, this.mat.roof);
    slab.position.set(cx, topY - slabH / 2, cz);
    slab.castShadow = true;
    slab.receiveShadow = true;
    this.group.add(slab);

    this.collision.addBox({
      min: new THREE.Vector3(xMin, this.baseY, zMin),
      max: new THREE.Vector3(xMax, topY, zMax),
      tag: 'floor',
    });
    return { xMin, xMax, zMin, zMax, topY };
  }

  /** Add a solid box (obstacle / AC unit / wall) with collision. */
  private addBox(
    xMin: number,
    xMax: number,
    zMin: number,
    zMax: number,
    yBottom: number,
    yTop: number,
    material: THREE.MeshStandardMaterial,
    tag: CollisionBox['tag'] = 'solid',
    collide = true,
  ): void {
    const geo = new THREE.BoxGeometry(xMax - xMin, yTop - yBottom, zMax - zMin);
    this.disposables.push(geo);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set((xMin + xMax) / 2, (yBottom + yTop) / 2, (zMin + zMax) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (collide) {
      this.collision.addBox({
        min: new THREE.Vector3(xMin, yBottom, zMin),
        max: new THREE.Vector3(xMax, yTop, zMax),
        tag,
      });
    }
  }

  /** A low red ventilation beam that forces a slide (full-width ceiling). */
  private addSlideBar(cx: number, zMin: number, zMax: number, topY: number): void {
    const underside = topY + 1.2;
    const thick = 0.45;
    this.addBox(cx - 0.6, cx + 0.6, zMin, zMax, underside, underside + thick, this.mat.red, 'solid');
    // Decorative support posts (no collision — they sit under the beam ends).
    for (const z of [zMin + 0.4, zMax - 0.4]) {
      this.addBox(cx - 0.6, cx + 0.6, z - 0.12, z + 0.12, topY, underside, this.mat.darkMetal, 'solid', false);
    }
  }

  /** A red edge strip to signal a jump take-off point (no collision). */
  private addEdgeMarker(xMin: number, xMax: number, zMin: number, zMax: number, topY: number): void {
    this.addBox(xMin, xMax, zMin, zMax, topY, topY + 0.06, this.mat.redGlow, 'solid', false);
  }

  /** A red accent panel on the running face of a wall-run wall (no collision). */
  private addWallRunAccent(x0: number, x1: number, zFace: number, y0: number, y1: number, facingNegZ: boolean): void {
    const z = facingNegZ ? zFace - 0.06 : zFace + 0.06;
    this.addBox(x0, x1, z - 0.04, z + 0.04, y0, y1, this.mat.redGlow, 'solid', false);
  }

  private addCheckpoint(
    index: number,
    x: number,
    topY: number,
    zMin: number,
    zMax: number,
    label: string,
  ): void {
    const cp: Checkpoint = {
      index,
      position: new THREE.Vector3(x, topY + 0.1, (zMin + zMax) / 2),
      yaw: -Math.PI / 2,
      trigger: {
        min: new THREE.Vector3(x - 3, topY - 1, zMin),
        max: new THREE.Vector3(x + 3, topY + 4, zMax),
        tag: 'solid',
      },
      label,
    };
    this.checkpoints.push(cp);
    // A small red checkpoint marker pole.
    this.addBox(x - 0.12, x + 0.12, zMax - 0.6, zMax - 0.3, topY, topY + 1.6, this.mat.redGlow, 'solid', false);
  }

  private addHint(x0: number, x1: number, topY: number, zMin: number, zMax: number, text: string, id: string): void {
    this.hintZones.push({
      id,
      text,
      trigger: {
        min: new THREE.Vector3(x0, topY - 1, zMin),
        max: new THREE.Vector3(x1, topY + 4, zMax),
        tag: 'solid',
      },
    });
  }

  // ------------------------------------------------------------------- the level

  private build(): void {
    const { concrete, glass, red } = this.mat;

    // === Section 1 — Tutorial ===
    const p1 = this.addTower(0, 40, -6, 6, 40, concrete);
    this.spawn.position.set(5, p1.topY + 0.05, 0);
    this.addCheckpoint(0, 6, p1.topY, -6, 6, 'START');
    this.addHint(2, 16, p1.topY, -6, 6, 'WASD move · SHIFT sprint · SPACE jump', 'move');
    // A small red vault duct + a short low obstacle.
    this.addBox(21, 23, -3, 3, p1.topY, p1.topY + 1.0, red, 'solid'); // vaultable (E) or jump
    this.addHint(14, 20, p1.topY, -6, 6, 'Press E to VAULT the red duct (or jump it)', 'vault');
    // AC units as light obstacles.
    this.addBox(30, 31.4, 2.5, 3.9, p1.topY, p1.topY + 0.9, this.mat.darkMetal, 'solid');
    this.addEdgeMarker(39.4, 40, -6, 6, p1.topY);

    // === Section 2 — Rooftop jumps ===
    const p2 = this.addTower(44, 60, -5, 5, 40, glass);
    this.addEdgeMarker(59.4, 60, -5, 5, p2.topY);
    this.addHint(45, 52, p2.topY, -5, 5, 'Sprint and JUMP the gaps', 'jump');
    const p3 = this.addTower(65, 80, -5, 5, 38, concrete);
    this.addEdgeMarker(79.4, 80, -5, 5, p3.topY);
    const p4 = this.addTower(85, 102, -6, 6, 37, glass);
    this.addCheckpoint(1, 90, p4.topY, -6, 6, 'CHECKPOINT 1');

    // === Section 3 — Sliding challenge ===
    const p5 = this.addTower(106, 150, -6, 6, 37, concrete);
    this.addHint(107, 114, p5.topY, -6, 6, 'Hold CTRL / C to SLIDE under the beams', 'slide');
    this.addSlideBar(118, -6, 6, p5.topY);
    this.addSlideBar(130, -6, 6, p5.topY);
    this.addSlideBar(142, -6, 6, p5.topY);
    this.addCheckpoint(2, 147, p5.topY, -6, 6, 'CHECKPOINT 2');
    // Edge marker narrowed to the landing corridor so the obvious centreline
    // route lands on the next ledge rather than the gap.
    this.addEdgeMarker(149.4, 150, -2, 3.5, p5.topY);

    // === Section 4 — Wall run ===
    // Ledge offset toward a tall wall; a jump cannot clear the 16 m gap. Wide
    // enough that a centreline approach still lands, then the player drifts to
    // the wall to run it.
    const p6 = this.addTower(154, 168, -2, 3.5, 37, concrete);
    this.addHint(154, 162, p6.topY, -2, 3.5, 'Sprint off, then run along the RED wall', 'wallrun');
    this.addEdgeMarker(167.4, 168, -2, 3.5, p6.topY);
    // Wall-run wall (right side, face at z=3.5).
    this.addBox(168, 184, 3.5, 5.5, this.baseY, 46, glass, 'wallrun');
    this.addWallRunAccent(168, 184, 3.5, 37.5, 44, true);
    const p7 = this.addTower(184, 202, -2, 5, 37, concrete);
    this.addCheckpoint(3, 188, p7.topY, -2, 5, 'CHECKPOINT 3');

    // === Section 5 — Parkour combination (vault → slide → wall-run) ===
    const p8 = this.addTower(206, 218, -3, 3, 37, glass);
    this.addBox(210, 212, -3, 3, p8.topY, p8.topY + 1.0, red, 'solid'); // vault obstacle
    this.addHint(206, 211, p8.topY, -3, 3, 'Vault (E) · Slide · Wall-run — chain them!', 'combo');
    this.addEdgeMarker(217.4, 218, -3, 3, p8.topY);
    const p9 = this.addTower(222, 234, -3, 3, 37, concrete);
    this.addSlideBar(228, -3, 3, p9.topY);
    this.addEdgeMarker(233.4, 234, -3, 3.5, p9.topY);
    // Continuous ledge (same -z extent as p9 so centreline walkers don't drop)
    // that narrows toward the wall for the right-side wall-run across the gap.
    const p9l = this.addTower(234, 240, -3, 3.5, 37, concrete);
    void p9l;
    this.addBox(240, 256, 3.5, 5.5, this.baseY, 45, glass, 'wallrun');
    this.addWallRunAccent(240, 256, 3.5, 37.5, 43, true);
    const p10 = this.addTower(256, 270, -2, 5, 37, glass);
    this.addCheckpoint(4, 260, p10.topY, -2, 5, 'CHECKPOINT 4');

    // === Section 6 — Final sprint ===
    this.addEdgeMarker(269.4, 270, -2, 5, p10.topY);
    const p11 = this.addTower(274, 286, -4, 4, 36, concrete);
    this.addEdgeMarker(285.4, 286, -4, 4, p11.topY);
    this.addHint(274, 282, p11.topY, -4, 4, 'Final sprint — reach the red finish!', 'final');
    const p12 = this.addTower(290, 302, -4, 4, 35, glass);
    this.addEdgeMarker(301.4, 302, -4, 4, p12.topY);
    const p13 = this.addTower(306, 326, -6, 6, 34, concrete);

    // Finish gate + trigger.
    this.buildFinish(p13);
  }

  private buildFinish(p: PlatformInfo): void {
    const x = 312;
    const topY = p.topY;
    const { redGlow } = this.mat;
    // Two posts + a crossbar forming a gate.
    this.addBox(x - 0.3, x + 0.3, -5, -4.4, topY, topY + 5, redGlow, 'solid', false);
    this.addBox(x - 0.3, x + 0.3, 4.4, 5, topY, topY + 5, redGlow, 'solid', false);
    this.addBox(x - 0.3, x + 0.3, -5, 5, topY + 4.4, topY + 5, redGlow, 'solid', false);
    // A translucent red finish banner plane.
    const planeGeo = new THREE.PlaneGeometry(10, 4.2);
    this.disposables.push(planeGeo);
    const planeMat = new THREE.MeshStandardMaterial({
      color: 0xe23227,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      emissive: 0x3a0806,
      emissiveIntensity: 0.5,
    });
    this.disposables.push(planeMat);
    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.position.set(x, topY + 2.3, 0);
    plane.rotation.y = Math.PI / 2;
    this.group.add(plane);

    this.finishMarkerPos.set(x, topY + 2.5, 0);
    this.finishTrigger = {
      min: new THREE.Vector3(x - 1.2, topY - 1, -5),
      max: new THREE.Vector3(x + 1.2, topY + 5, 5),
      tag: 'solid',
    };
    this.addHint(x - 14, x - 6, topY, -6, 6, 'FINISH LINE ahead', 'finishline');
  }

  /** Is the player inside the finish volume? */
  isAtFinish(pos: THREE.Vector3): boolean {
    const b = this.finishTrigger;
    return (
      pos.x >= b.min.x && pos.x <= b.max.x &&
      pos.y >= b.min.y && pos.y <= b.max.y &&
      pos.z >= b.min.z && pos.z <= b.max.z
    );
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.group.clear();
  }
}
