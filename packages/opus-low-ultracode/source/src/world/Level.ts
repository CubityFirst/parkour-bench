import * as THREE from 'three';
import { CollisionWorld, AABB, Solid } from './CollisionWorld';
import { Checkpoint } from './Checkpoints';
import { MAT } from './Materials';

export interface HintZone { box: AABB; text: string; }

/** Build a box geometry whose UVs are in world metres / `tile` so textures never stretch. */
function worldBox(w: number, h: number, d: number, tile = 4): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Face order: +x, -x, +y, -y, +z, -z (4 verts each)
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile);
    }
  }
  return g;
}

/**
 * The hand-designed rooftop route. The route runs from z≈0 toward -Z.
 * Six sections: tutorial → rooftop jumps → slide ducts → wall run → combo → final sprint.
 */
export class Level {
  readonly group = new THREE.Group();
  readonly checkpoints: Checkpoint[] = [];
  readonly hints: HintZone[] = [];
  finish!: AABB;
  readonly killY = -28;
  readonly animated: THREE.Object3D[] = [];

  constructor(private world: CollisionWorld) {
    this.build();
  }

  // ---------------------------------------------------------------- helpers
  private mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, shadow = true): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow; m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  /** Solid box from min/max corners, with optional collision flags. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: THREE.Material | THREE.Material[], flags: Partial<Solid> = {}, collide = true, shadow = true): THREE.Mesh {
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    const minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
    if (collide) this.world.add({ minX, minY, minZ, maxX, maxY, maxZ, ...flags });
    return this.mesh(worldBox(maxX - minX, maxY - minY, maxZ - minZ), mat, (minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2, shadow);
  }

  /** A building whose roof is at `top`. Style: facade or glass sides. */
  building(x0: number, x1: number, z0: number, z1: number, top: number, style: 'facade' | 'glass' = 'facade'): void {
    const side = style === 'glass' ? MAT.glass : MAT.facade;
    const mats = [side, side, MAT.roof, MAT.concrete, side, side];
    this.box(x0, top - 90, z0, x1, top, z1, mats);
    // Concrete cornice band just below the roof line.
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1), minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
    this.box(minX - 0.15, top - 0.9, minZ - 0.15, maxX + 0.15, top - 0.35, maxZ + 0.15, MAT.white, {}, false, false);
  }

  /** Rooftop railing along an edge (collidable, 1.05 m). */
  railing(x0: number, z0: number, x1: number, z1: number, y: number): void {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const t = 0.06;
    const ax0 = alongX ? x0 : x0 - t, ax1 = alongX ? x1 : x0 + t;
    const az0 = alongX ? z0 - t : z0, az1 = alongX ? z0 + t : z1;
    // Collision as one thin wall, visuals as posts + rails.
    this.world.add({ minX: Math.min(ax0, ax1), maxX: Math.max(ax0, ax1), minY: y, maxY: y + 1.05, minZ: Math.min(az0, az1), maxZ: Math.max(az0, az1) });
    this.box(ax0, y + 0.98, az0, ax1, y + 1.05, az1, MAT.gray, {}, false);
    this.box(ax0, y + 0.5, az0, ax1, y + 0.54, az1, MAT.gray, {}, false, false);
    const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
    const n = Math.max(1, Math.round(len / 2));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const px = alongX ? x0 + (x1 - x0) * k : x0;
      const pz = alongX ? z0 : z0 + (z1 - z0) * k;
      this.box(px - 0.04, y, pz - 0.04, px + 0.04, y + 1.0, pz + 0.04, MAT.gray, {}, false, false);
    }
  }

  /** Low parapet lip along an edge (visual + collidable, 0.3 m, step-over-able). */
  lip(x0: number, z0: number, x1: number, z1: number, y: number, mat: THREE.Material = MAT.white): void {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    if (alongX) this.box(x0, y, z0 - 0.2, x1, y + 0.3, z0 + 0.2, mat);
    else this.box(x0 - 0.2, y, z0, x0 + 0.2, y + 0.3, z1, mat);
  }

  /** Red stripe painted on the roof near a jump edge. */
  edgeMark(x0: number, x1: number, z: number, y: number): void {
    this.box(x0, y, z - 0.25, x1, y + 0.02, z + 0.25, MAT.red, {}, false, false);
    // chevrons pointing forward (-z)
    for (let i = 0; i < 3; i++) {
      const cz = z + 2 + i * 1.4;
      for (const s of [-1, 1]) {
        const m = this.box(-0.6, y, cz - 0.1, 0.6, y + 0.015, cz + 0.1, MAT.red, {}, false, false);
        m.position.x = s * 0.45 + (x0 + x1) / 2;
        m.rotation.y = -s * 0.6;
      }
    }
  }

  ac(x: number, z: number, y: number, w = 1.6, d = 1.2, h = 1.1): void {
    this.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, MAT.concrete);
    this.box(x - w / 2 + 0.15, y + h, z - d / 2 + 0.15, x + w / 2 - 0.15, y + h + 0.02, z + d / 2 - 0.15, MAT.grate, {}, false, false);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 16), MAT.dark);
    fan.position.set(x, y + h + 0.03, z);
    this.group.add(fan);
  }

  flag(x: number, z: number, y: number): void {
    this.box(x - 0.03, y, z - 0.03, x + 0.03, y + 3, z + 0.03, MAT.gray, {}, false, false);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(0.9, -0.3); shape.lineTo(0, -0.6);
    const f = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: 0xf06a1c, side: THREE.DoubleSide, roughness: 0.7 }));
    f.position.set(x, y + 3, z);
    f.userData.flag = Math.random() * 6;
    this.group.add(f);
    this.animated.push(f);
  }

  /** Stair housing with a red door facing +z. */
  doorHut(x: number, z: number, y: number): void {
    this.box(x - 1.6, y, z - 1.5, x + 1.6, y + 2.8, z + 1.5, MAT.white);
    this.box(x - 1.75, y + 2.8, z - 1.65, x + 1.75, y + 3.0, z + 1.65, MAT.concrete, {}, false);
    this.box(x - 0.5, y, z + 1.5, x + 0.5, y + 2.1, z + 1.56, MAT.red, {}, false, false);
  }

  pipe(x0: number, z0: number, x1: number, z1: number, y: number, r = 0.12, mat: THREE.Material = MAT.red): void {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
    m.rotation.z = Math.PI / 2;
    const g = new THREE.Group();
    g.add(m);
    g.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    m.castShadow = true;
    this.group.add(g);
  }

  checkpoint(name: string, x: number, z: number, y: number, w = 12): void {
    const spawn = new THREE.Vector3(x, y + 0.01, z);
    const ring = new THREE.Group();
    const post = new THREE.BoxGeometry(0.2, 3, 0.2);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(post, MAT.red);
      p.position.set(s * (w / 2), 1.5, 0); p.castShadow = true;
      ring.add(p);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.12), MAT.red);
    beam.position.y = 3;
    ring.add(beam);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, 3), MAT.checkpoint.clone());
    plane.position.y = 1.5;
    ring.add(plane);
    ring.position.set(0, y, z);
    ring.userData.checkpointPlane = plane;
    this.group.add(ring);
    this.animated.push(ring);
    this.checkpoints.push({
      name, spawn, yaw: 0, marker: ring,
      trigger: { minX: -w / 2 - 2, maxX: w / 2 + 2, minY: y - 2, maxY: y + 6, minZ: z - 1.5, maxZ: z + 1.5 },
    });
  }

  hint(z0: number, z1: number, y: number, text: string): void {
    this.hints.push({ box: { minX: -20, maxX: 20, minY: y - 3, maxY: y + 8, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) }, text });
  }

  // ------------------------------------------------------------------ level
  private build(): void {
    // ===== Section 1 — Movement tutorial (roof A, top 0) =====
    this.building(-9, 9, 4, -40, 0, 'facade');
    this.railing(-9, 4, 9, 4, 0);
    this.railing(-9, 4, -9, -40, 0);
    this.railing(9, 4, 9, -40, 0);
    this.checkpoint('START', 0, 0, 0, 16);
    this.checkpoints[0].trigger = { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 };
    this.doorHut(-5.5, 0.5, 0);
    this.ac(6.5, -6, 0); this.ac(6.5, -9, 0);
    this.ac(-7, -22, 0, 1.2, 2.2, 1.3);
    this.hint(-1, -12, 0, 'W A S D move · hold SHIFT to sprint');
    // Vault block
    this.box(-9, 0, -17, 9, 0.95, -17.9, MAT.red, { vault: true });
    this.hint(-12, -18, 0, 'Press E (or SPACE) at the red block to vault');
    // Slide duct spanning the roof
    this.box(-9, 1.0, -27, 9, 1.9, -28.2, MAT.red);
    this.box(-9, 1.9, -27.2, 9, 2.0, -28.0, MAT.white, {}, false);
    this.hint(-20, -27, 0, 'Sprint, then CTRL / C to slide under the duct');
    this.edgeMark(-4, 4, -39.5, 0);
    this.flag(-6, -39, 0); this.flag(6, -39, 0);
    this.hint(-31, -40, 0, 'Sprint and SPACE to jump the gap · hold longer = higher');

    // ===== Section 2 — Rooftop jumps =====
    this.building(-7, 7, -43, -60, 0, 'glass');
    this.railing(-7, -43, -7, -60, 0); this.railing(7, -43, 7, -60, 0);
    this.doorHut(4.5, -50, 0);
    this.ac(-5, -47, 0); this.ac(-5, -52, 0, 1.4, 1.4, 0.9);
    this.edgeMark(-4, 4, -59.5, 0);
    this.flag(-5.5, -59.4, 0);
    this.hint(-50, -60, 0, 'Keep sprinting — momentum carries your jumps');

    this.building(-6, 6, -64.5, -78, -1, 'facade');
    this.railing(-6, -64.5, -6, -78, -1); this.railing(6, -64.5, 6, -78, -1);
    this.ac(4, -70, -1, 1.6, 1.2, 1.1);
    this.pipe(-5.6, -65, -5.6, -77.5, -0.7);
    this.edgeMark(-4, 4, -77.5, -1);
    this.flag(5.2, -77.4, -1);

    this.building(-7, 7, -83, -95, -1.5, 'glass');
    this.railing(-7, -83, -7, -95, -1.5); this.railing(7, -83, 7, -95, -1.5);
    this.ac(-4.5, -88, -1.5); this.ac(4.5, -88, -1.5);
    // Narrow bridge (steel beam) to the next tower
    this.box(-0.8, -2.1, -95, 0.8, -1.5, -108, MAT.gray);
    this.pipe(-0.7, -95, -0.7, -108, -1.2, 0.06);
    this.pipe(0.7, -95, 0.7, -108, -1.2, 0.06);
    this.hint(-90, -97, -1.5, 'Cross the narrow bridge');

    // ===== Section 3 — Sliding challenge (roof E, top -1.5) =====
    this.building(-6, 6, -108, -150, -1.5, 'facade');
    this.railing(-6, -108, -6, -150, -1.5);
    this.railing(6, -108, 6, -144, -1.5);
    this.checkpoint('SLIDE YARD', 0, -112, -1.5, 12);
    for (const z of [-119, -125.5, -132, -138.5]) {
      this.box(-6, -0.5, z, 6, 0.4, z - 1.3, MAT.red);
      this.box(-6, 0.4, z - 0.2, 6, 0.5, z - 1.1, MAT.white, {}, false);
      // support legs at the railings
      this.box(-6.2, -1.5, z - 0.5, -5.9, -0.5, z - 0.8, MAT.gray, {}, false);
      this.box(5.9, -1.5, z - 0.5, 6.2, -0.5, z - 0.8, MAT.gray, {}, false);
    }
    this.hint(-112, -119, -1.5, 'Slide under the red ducts — chain slides to keep speed');

    // ===== Section 4 — Wall run =====
    this.checkpoint('WALL RUN', 0, -142.5, -1.5, 12);
    this.edgeMark(1, 5.5, -149.5, -1.5);
    // Tall red wall along the right side of the gap.
    this.box(5.6, -16, -145, 6.4, 4.5, -167, MAT.redGlow, { wallRun: true });
    this.box(6.4, -16, -145, 8.5, 4.5, -167, MAT.white, {}, false);
    this.hint(-142, -150, -1.5, 'Gap too wide! Sprint, jump at the red wall and hold W to wall-run');

    this.building(-6, 6, -163, -186, -2, 'facade');
    this.railing(-6, -163, -6, -186, -2);
    this.railing(6, -167, 6, -186, -2);

    // ===== Section 5 — Combination =====
    this.checkpoint('COMBO', 0, -168.5, -2, 12);
    this.box(-6, -2, -174, 6, -1.0, -174.8, MAT.red, { vault: true });
    this.hint(-170, -175, -2, 'Vault, sprint, jump — grab the higher ledge');
    this.ac(-3.5, -180, -2, 1.4, 1.2, 0.9);
    this.edgeMark(-3, 3, -185.5, -2);
    // Higher roof G (needs ledge grab)
    this.building(-7, 7, -191, -206, -0.5, 'glass');
    this.box(-7, -0.6, -190.9, 7, -0.45, -191.2, MAT.red, {}, false, false); // red ledge trim
    this.railing(7, -191, 7, -206, -0.5);
    this.doorHut(4.5, -197, -0.5);
    this.edgeMark(-5.5, -1, -205.5, -0.5);
    // Left wall-run wall
    this.box(-6.4, -16, -201, -5.6, 5, -222, MAT.redGlow, { wallRun: true });
    this.box(-8.5, -16, -201, -6.4, 5, -222, MAT.white, {}, false);
    this.hint(-198, -206, -0.5, 'Wall-run on the LEFT wall');
    // Roof H
    this.building(-7, 7, -218, -240, -1, 'facade');
    this.railing(7, -218, 7, -240, -1);
    this.railing(-7, -222, -7, -240, -1);
    this.box(-7, 0, -227, 7, 0.9, -228.3, MAT.red);
    this.hint(-219, -227, -1, 'Slide!');
    this.ac(4.5, -233, -1);

    // ===== Section 6 — Final sprint =====
    this.checkpoint('FINAL SPRINT', 0, -235, -1, 14);
    this.edgeMark(-4, 4, -239.5, -1);
    this.building(-6, 6, -242, -253, -1.5, 'glass');
    this.edgeMark(-4, 4, -252.5, -1.5);
    this.flag(-5, -252.4, -1.5);
    this.building(-6, 6, -258, -269, -2, 'facade');
    this.box(-6, -2, -262.5, 6, -1.1, -263.3, MAT.red, { vault: true });
    this.edgeMark(-4, 4, -268.5, -2);
    this.flag(5, -268.4, -2);
    this.building(-8, 8, -274, -305, -2.5, 'facade');
    this.railing(-8, -274, -8, -305, -2.5); this.railing(8, -274, 8, -305, -2.5); this.railing(-8, -305, 8, -305, -2.5);
    this.hint(-236, -260, -1.5, 'Final sprint — go go go!');

    // Finish arch
    const fy = -2.5, fz = -293;
    this.box(-6, fy, fz - 0.4, -5.2, fy + 6, fz + 0.4, MAT.redGlow);
    this.box(5.2, fy, fz - 0.4, 6, fy + 6, fz + 0.4, MAT.redGlow);
    this.box(-6, fy + 5.2, fz - 0.4, 6, fy + 6, fz + 0.4, MAT.redGlow, {}, false);
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5.2), MAT.finish);
    fp.position.set(0, fy + 2.6, fz);
    this.group.add(fp);
    for (let i = 0; i < 10; i++) {
      this.box(-5.2 + i * 1.04, fy, fz - 0.3, -5.2 + i * 1.04 + 0.52, fy + 0.02, fz + 0.3, i % 2 ? MAT.white : MAT.red, {}, false, false);
    }
    this.finish = { minX: -8, maxX: 8, minY: fy - 3, maxY: fy + 8, minZ: fz - 3, maxZ: fz };

    // Decorative neighbours flanking the route at lower heights (no gameplay).
    const deco: [number, number, number, number, number, 'facade' | 'glass'][] = [
      [14, 30, -10, -55, -12, 'glass'], [-30, -14, 0, -40, -8, 'facade'],
      [12, 26, -70, -110, -18, 'facade'], [-28, -13, -60, -100, -14, 'glass'],
      [13, 30, -125, -160, -10, 'glass'], [-30, -13, -115, -160, -20, 'facade'],
      [12, 28, -175, -215, -16, 'facade'], [-32, -12, -175, -210, -9, 'glass'],
      [13, 30, -230, -270, -13, 'glass'], [-30, -12, -228, -270, -17, 'facade'],
      [-20, 20, -320, -350, 8, 'glass'],
    ];
    for (const d of deco) this.building(d[0], d[1], d[2], d[3], d[4], d[5]);
    // Red crane tower near the start (landmark, echoes the reference vibe)
    this.box(10.6, -40, -30, 11.0, 18, -30.4, MAT.red, {}, false);
    this.box(12.6, -40, -30, 13.0, 18, -30.4, MAT.red, {}, false);
    for (let h = 2; h < 18; h += 3) this.box(10.6, h, -30.05, 13.0, h + 0.2, -30.35, MAT.red, {}, false, false);
  }
}
