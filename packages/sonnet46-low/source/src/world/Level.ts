import * as THREE from 'three';
import type { CollisionWorld } from './CollisionWorld.js';
import type { Checkpoints } from './Checkpoints.js';

const matConcrete = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.9 });
const matGray    = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.9 });
const matDark    = new THREE.MeshStandardMaterial({ color: 0x787e88, roughness: 0.9 });
const matRed     = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.5, emissive: 0xe63946, emissiveIntensity: 0.15 });
const matOrange  = new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.5, emissive: 0xff6b35, emissiveIntensity: 0.1 });
const matWall    = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.75 });

export class Level {
  constructor(
    private scene: THREE.Scene,
    private world: CollisionWorld,
    private checkpoints: Checkpoints
  ) {}

  build() {
    /*
     * Level runs primarily in +Z.
     * Platform surfaces: yTop = top surface Y coordinate.
     * Player spawns at (0, 16, 5) → feet on yTop=16.
     *
     * Sprint jump max distance (same height): ~6m (9 m/s horizontal, ~0.65s air time)
     * Sprint jump to 1.5m lower: ~8.5m
     * Wall run gap: 12m (definitely requires wall run)
     */

    // ── Section 1: Tutorial  z=[0,78] ──────────────────────────────────────
    // Large starting rooftop
    this.plat(0, 16, 25, 22, 50);          // z=[0, 50]
    // Slide duct: clearance 1.4m above floor → allows slide (0.82m) but blocks standing (1.8m)
    this.slideObstacle(0, 16, 20, 14, 1.4, 3.5);
    // Small vault obstacle (practice)
    this.vaultBox(0, 16, 40, 10, 1.05, 2);
    this.flag(4, 16, 42);

    // Easy 5m gap → z=[50,55]
    this.plat(0, 16, 66, 14, 22);          // z=[55, 77]
    this.flag(-5, 16, 57);
    this.arrow(0, 16, 60);

    // Checkpoint 1 at z=72
    this.checkpoints.add(0, 16, 68, 0, 72, 12, 5, 'CHECKPOINT 1', this.scene);

    // ── Section 2: Rooftop Jumps  z=[80,195] ───────────────────────────────
    // 2a: 8m gap, same height (z=[85,105])
    this.plat(2, 16, 95, 12, 20);
    this.flag(-3, 16, 87);
    this.acUnit(4, 16, 100);

    // 2b: 6m gap, 1.5m lower (z=[111,129])  — extra distance from drop
    this.plat(-2, 14.5, 120, 10, 18);      // 1.5m lower
    this.flag(2, 14.5, 113);
    this.railing(-2, 14.5, 129, 10);

    // 2c: 6m gap, jumps back up (z=[135,157])
    this.plat(3, 16, 146, 12, 22);
    this.flag(0, 16, 137);
    this.acUnit(-2, 16, 152);

    // 2d: 5m gap (z=[162,185])
    this.plat(0, 16, 173, 12, 22);
    this.flag(4, 16, 164);
    this.pipe(5, 16, 173, 16, true);

    // Checkpoint 2 at z=180
    this.checkpoints.add(0, 16, 174, 0, 180, 12, 5, 'CHECKPOINT 2', this.scene);

    // ── Section 3: Slide Challenge  z=[193,255] ────────────────────────────
    this.plat(2, 18, 224, 12, 62);         // z=[193, 255]  elevated by 2m

    this.slideObstacle(2, 18, 206, 10, 1.4, 4);
    this.slideObstacle(2, 18, 222, 10, 1.4, 4);
    this.slideObstacle(2, 18, 238, 10, 1.4, 4);
    this.arrow(2, 18, 213);

    // Checkpoint 3 at z=252
    this.checkpoints.add(2, 18, 248, 2, 252, 12, 5, 'CHECKPOINT 3', this.scene);

    // ── Section 4: Wall Run  z=[263,330] ───────────────────────────────────
    // Approach platform (z=[263,285])
    this.plat(0, 18, 274, 12, 22);
    this.flag(5, 18, 265);

    // 12m gap: z=[285,297]  — only wall run can bridge this
    // Platform B (z=[297,330])
    this.plat(0, 18, 313, 12, 32);
    this.flag(5, 18, 299);

    // Wall-run wall on RIGHT: at x=7 (close to platform right edge x=6)
    // Platform right edge at x=6, wall face at x=6.5 → within 2m range from x=5
    this.wallRun(7, 18, 289, 1, 10, 22);   // cx=7, cz=289, depth=22 → z=[278,300]
    // Red accent strip on the wall face (facing player at x<7)
    const wh = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0xe63946, emissiveIntensity: 0.5 })
    );
    wh.position.set(6.46, 18 + 4, 289);
    this.scene.add(wh);
    // Visual cues: flags near wall
    this.flag(6, 18, 282);
    this.flag(6, 18, 290);

    // Checkpoint 4 at z=325
    this.checkpoints.add(0, 18, 318, 0, 325, 12, 5, 'CHECKPOINT 4', this.scene);

    // ── Section 5: Combination  z=[338,410] ────────────────────────────────
    // 5a (z=[338,362])
    this.plat(0, 18, 350, 12, 24);
    this.vaultBox(0, 18, 355, 10, 1.1, 1.8);  // vault obstacle
    this.flag(0, 18, 340);

    // 8m gap: z=[362,370]
    // 5b (z=[370,392]), slightly higher  wall-run to cross gap
    this.plat(2, 19, 381, 12, 22);
    this.wallRun(8, 19, 374, 1, 8, 20);        // wall-run wall cz=374, depth=20 → z=[364,384]
    const wh2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 6, 18),
      new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0xe63946, emissiveIntensity: 0.5 })
    );
    wh2.position.set(7.46, 19 + 3, 374);
    this.scene.add(wh2);
    this.flag(5, 19, 371);

    // 6m gap: z=[392,398]
    // 5c (z=[398,428])
    this.plat(0, 18, 413, 12, 30);
    this.slideObstacle(0, 18, 404, 10, 1.4, 3);  // slide obstacle
    this.acUnit(-3, 18, 420);
    this.pipe(4, 18, 410, 12, true);

    // Checkpoint 5 at z=426
    this.checkpoints.add(0, 18, 420, 0, 426, 14, 5, 'CHECKPOINT 5', this.scene);

    // ── Section 6: Final Sprint  z=[436,515] ───────────────────────────────
    // 6a (z=[436,468])
    this.plat(0, 20, 452, 14, 32);             // elevated 2m
    this.flag(6, 20, 438);
    this.flag(-6, 20, 438);
    this.flag(6, 20, 456);
    this.flag(-6, 20, 456);

    // 7m gap: z=[468,475]
    // 6b (z=[475,497])
    this.plat(0, 20, 486, 14, 22);

    // Final 8m gap: z=[497,505]
    // Finish platform (z=[505,528])
    this.plat(0, 20, 516, 16, 22);

    // Red carpet to finish line
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(3, 0.06, 18), matRed);
    carpet.position.set(0, 20.03, 516);
    this.scene.add(carpet);

    // Flags lining the finish
    for (let fz = 507; fz <= 526; fz += 5) {
      this.flag(-7, 20, fz);
      this.flag(7, 20, fz);
    }

    // Set the finish trigger at z=525
    this.checkpoints.setFinish(0, 20, 520, 0, 525, this.scene);
  }

  // ── Primitive helpers ──────────────────────────────────────────────────

  // cx, yTop, cz = top surface center; w,d = footprint dimensions
  private plat(cx: number, yTop: number, cz: number, w: number, d: number) {
    const h = 1.5;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matConcrete);
    mesh.position.set(cx, yTop - h * 0.5, cz);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.world.addBox(cx - w * 0.5, yTop - h, cz - d * 0.5, cx + w * 0.5, yTop, cz + d * 0.5);
  }

  // Slide obstacle: slab at clearHeight above floor. Blocks 1.8m tall player, allows 0.82m slide.
  private slideObstacle(cx: number, yFloor: number, cz: number, w: number, clearHeight: number, d: number) {
    const sh = 0.5;
    const bot = yFloor + clearHeight;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, sh, d), matRed);
    mesh.position.set(cx, bot + sh * 0.5, cz);
    mesh.castShadow = true;
    this.scene.add(mesh);
    // Support pillars
    for (const sx of [cx - w * 0.5 + 0.4, cx + w * 0.5 - 0.4]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, clearHeight, 0.25), matDark);
      p.position.set(sx, yFloor + clearHeight * 0.5, cz);
      this.scene.add(p);
    }
    this.world.addBox(cx - w * 0.5, bot, cz - d * 0.5, cx + w * 0.5, bot + sh, cz + d * 0.5);
  }

  // Vault box: short obstacle player can vault over (press E)
  private vaultBox(cx: number, yFloor: number, cz: number, w: number, h: number, d: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matOrange);
    mesh.position.set(cx, yFloor + h * 0.5, cz);
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.world.addBox(cx - w * 0.5, yFloor, cz - d * 0.5, cx + w * 0.5, yFloor + h, cz + d * 0.5, { vaultable: true });
  }

  // Wall-run surface (vertical wall, right side of path)
  private wallRun(cx: number, yFloor: number, cz: number, w: number, h: number, d: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matWall);
    mesh.position.set(cx, yFloor + h * 0.5, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.world.addBox(cx - w * 0.5, yFloor, cz - d * 0.5, cx + w * 0.5, yFloor + h, cz + d * 0.5, { wallRunnable: true });
  }

  private flag(cx: number, yFloor: number, cz: number) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.4, 6), matDark);
    pole.position.set(cx, yFloor + 1.2, cz);
    this.scene.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.04), matRed);
    flag.position.set(cx + 0.37, yFloor + 2.2, cz);
    this.scene.add(flag);
  }

  private railing(cx: number, yFloor: number, cz: number, w: number) {
    const railGeo = new THREE.BoxGeometry(w, 0.07, 0.07);
    for (const dz of [-0.4, 0.4]) {
      const rail = new THREE.Mesh(railGeo, matGray);
      rail.position.set(cx, yFloor + 1.0, cz + dz);
      this.scene.add(rail);
      for (const dx of [-w * 0.5 + 0.5, 0, w * 0.5 - 0.5]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.07), matGray);
        post.position.set(cx + dx, yFloor + 0.5, cz + dz);
        this.scene.add(post);
      }
    }
  }

  private acUnit(cx: number, yFloor: number, cz: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.1), matGray);
    mesh.position.set(cx, yFloor + 0.425, cz);
    mesh.castShadow = true;
    this.scene.add(mesh);
    const grill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 0.05), matDark);
    grill.position.set(cx, yFloor + 0.425, cz + 0.55);
    this.scene.add(grill);
  }

  private pipe(cx: number, yFloor: number, cz: number, len: number, _horiz: boolean) {
    const r = 0.13;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), matRed);
    mesh.rotation.x = Math.PI * 0.5;
    mesh.position.set(cx, yFloor + 0.25, cz);
    this.scene.add(mesh);
  }

  private arrow(cx: number, yFloor: number, cz: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 1.2), matRed);
    mesh.position.set(cx, yFloor + 0.02, cz);
    this.scene.add(mesh);
  }
}
