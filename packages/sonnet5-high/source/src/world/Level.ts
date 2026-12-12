import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { Checkpoints } from './Checkpoints';

export interface LevelSpawn {
  position: THREE.Vector3;
  yaw: number;
}

const WHITE = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.88, metalness: 0.02 });
const CONCRETE = new THREE.MeshStandardMaterial({ color: 0xc7ccd2, roughness: 0.95, metalness: 0.0 });
const RED = new THREE.MeshStandardMaterial({ color: 0xe2231a, roughness: 0.45, metalness: 0.1 });
const RED_DARK = new THREE.MeshStandardMaterial({ color: 0xa3160f, roughness: 0.5, metalness: 0.1 });
const GLASS = new THREE.MeshStandardMaterial({ color: 0x8fb8d6, roughness: 0.1, metalness: 0.7 });
const WALLRUN_MAT = new THREE.MeshStandardMaterial({ color: 0xe9edf1, roughness: 0.6, metalness: 0.05 });
const DARK_METAL = new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.6, metalness: 0.4 });

const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const CONE_GEO = new THREE.ConeGeometry(0.22, 0.55, 6);
const CYL_GEO = new THREE.CylinderGeometry(1, 1, 1, 10);

function box(
  scene: THREE.Scene,
  mat: THREE.Material,
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(BOX_GEO, mat);
  m.position.set(cx, cy, cz);
  m.scale.set(sx, sy, sz);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

/**
 * Builds the single hand-authored rooftop level (6 sections) and registers
 * every solid, wall-run surface, vault obstacle, checkpoint and the finish
 * trigger. Geometry is plain boxes throughout — simple, cheap, and robust
 * for AABB collision at parkour speeds.
 */
export class Level {
  scene: THREE.Scene;
  world: CollisionWorld;
  checkpoints: Checkpoints;
  spawn: LevelSpawn;

  constructor(scene: THREE.Scene, world: CollisionWorld, checkpoints: Checkpoints) {
    this.scene = scene;
    this.world = world;
    this.checkpoints = checkpoints;
    this.spawn = { position: new THREE.Vector3(0, 0.15, -8), yaw: Math.PI };

    this.buildSection1();
    this.buildSection2();
    this.buildSection3();
    this.buildSection4();
    this.buildSection5();
    this.buildSection6();
    this.buildDecoration();
  }

  // ---- shared helpers ----

  private platform(cx: number, topY: number, cz: number, sx: number, sz: number, thickness = 2, mat = WHITE) {
    const mesh = box(this.scene, mat, cx, topY - thickness / 2, cz, sx, thickness, sz);
    const b = new THREE.Box3(
      new THREE.Vector3(cx - sx / 2, topY - thickness, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, topY, cz + sz / 2)
    );
    this.world.addBox(b);
    return mesh;
  }

  // `walkY` is the adjoining walkway's floor height; the wall itself extends
  // well below it into the chasm so a wall-running player — who sinks
  // somewhat during the run even under reduced gravity — stays within the
  // wall's vertical extent for the full run instead of "running out" of wall.
  private wallRunWall(cx: number, walkY: number, cz: number, sx: number, height: number, sz: number) {
    const baseY = walkY - 3;
    const topY = walkY + height;
    box(this.scene, WALLRUN_MAT, cx, (baseY + topY) / 2, cz, sx, topY - baseY, sz);
    const b = new THREE.Box3(
      new THREE.Vector3(cx - sx / 2, baseY, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, topY, cz + sz / 2)
    );
    this.world.addBox(b, { wallrun: true });
    // Thin red stripe at walkway height to flag it as a traversal surface (Runner Vision).
    box(this.scene, RED, cx + (sx > sz ? 0 : (cx < 0 ? sx / 2 - 0.05 : -sx / 2 + 0.05)), walkY + 0.15, cz, sx > sz ? sx : 0.12, 0.3, sx > sz ? 0.12 : sz);
  }

  private vaultObstacle(cx: number, floorY: number, cz: number, sx: number, height: number, sz: number) {
    box(this.scene, RED, cx, floorY + height / 2, cz, sx, height, sz);
    const b = new THREE.Box3(
      new THREE.Vector3(cx - sx / 2, floorY, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, floorY + height, cz + sz / 2)
    );
    this.world.addBox(b, { vaultable: true });
  }

  private slideDuct(cx: number, floorY: number, cz: number, sx: number, sz: number) {
    const bottom = floorY + 1.05;
    const top = floorY + 1.7;
    box(this.scene, RED_DARK, cx, (bottom + top) / 2, cz, sx, top - bottom, sz);
    // End caps so the duct reads as a pipe-like structure, not a floating slab.
    box(this.scene, DARK_METAL, cx - sx / 2 + 0.1, (bottom + top) / 2, cz, 0.2, top - bottom + 0.1, sz + 0.3);
    box(this.scene, DARK_METAL, cx + sx / 2 - 0.1, (bottom + top) / 2, cz, 0.2, top - bottom + 0.1, sz + 0.3);
    const b = new THREE.Box3(
      new THREE.Vector3(cx - sx / 2, bottom, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, top, cz + sz / 2)
    );
    this.world.addBox(b);
  }

  private flag(x: number, y: number, z: number, color: THREE.Material = RED) {
    const pole = box(this.scene, DARK_METAL, x, y + 0.6, z, 0.05, 1.2, 0.05, false);
    const flag = new THREE.Mesh(CONE_GEO, color);
    flag.rotation.z = Math.PI / 2;
    flag.position.set(x + 0.25, y + 1.05, z);
    flag.castShadow = false;
    this.scene.add(flag);
    return pole;
  }

  private checkpoint(cz: number, cx: number, sx: number, topY: number, label: string) {
    const trigger = new THREE.Box3(
      new THREE.Vector3(cx - sx / 2, topY, cz - 1.5),
      new THREE.Vector3(cx + sx / 2, topY + 3, cz + 1.5)
    );
    this.checkpoints.add(trigger, new THREE.Vector3(cx, topY + 0.15, cz), Math.PI, label);
    // Thin ground marker strip.
    box(this.scene, RED, cx, topY + 0.01, cz, sx * 0.9, 0.02, 0.5, false);
  }

  // ---- Section 1: Movement Tutorial (z -10..34) ----
  private buildSection1() {
    this.platform(0, 0, 10, 20, 40); // z -10..30
    this.vaultObstacle(0, 0, 6, 3, 0.6, 1.2);
    this.flag(-4.5, 0, 3);
    this.flag(4.5, 0, 3);

    // short gap 30..34
    this.platform(0, 0, 42, 20, 16); // z 34..50
    this.flag(-4, 0, 31);
    this.flag(4, 0, 31);

    this.checkpoint(46, 0, 20, 0, 'ROOFTOP A');
  }

  // ---- Section 2: Rooftop Jumps (z 51..121) ----
  private buildSection2() {
    this.platform(0, 0, 56, 14, 10); // 51..61
    this.flag(-6, 0, 60);
    this.flag(6, 0, 60);

    this.platform(0, -1, 68, 12, 8); // gap3, 64..72
    this.flag(-5, 0, 63);
    this.flag(5, 0, 63);

    this.platform(0, 0.6, 81, 12, 10); // gap4, 76..86
    this.flag(-5, -1, 71.5);
    this.flag(5, -1, 71.5);

    this.platform(0, 0, 97, 12, 12); // gap5, 91..103
    this.flag(-5, 0.6, 85.5);
    this.flag(5, 0.6, 85.5);

    this.platform(0, -0.4, 115, 12, 12); // gap6 (widest), 109..121
    this.flag(-5, 0, 102.5);
    this.flag(5, 0, 102.5);

    this.checkpoint(115, 0, 12, -0.4, 'SKYLINE GAP');
  }

  // ---- Section 3: Sliding Challenge (z 121..170) ----
  private buildSection3() {
    this.platform(0, -0.4, 145.5, 7, 49, 2, CONCRETE); // 121..170, narrow
    this.slideDuct(0, -0.4, 132, 7.4, 1.6);
    this.slideDuct(0, -0.4, 144, 7.4, 1.6);
    this.slideDuct(0, -0.4, 156, 7.4, 1.6);
    this.flag(-3.3, -0.4, 128);
    this.flag(3.3, -0.4, 128);

    this.checkpoint(165, 0, 7, -0.4, 'VENT ALLEY');
  }

  // ---- Section 4: Wall Run (z 170..210) ----
  private buildSection4() {
    this.platform(0, -0.4, 175, 10, 10); // 170..180

    // 180..196 gap — crossable only via wall run against the left wall.
    this.wallRunWall(-5.65, -0.4, 187.5, 0.7, 6, 17); // spans z 179..196, flush with the landing platform
    this.flag(-4.6, -0.4, 179);

    this.platform(-1, -0.4, 203, 14, 14); // 196..210, wide landing

    this.checkpoint(205, -1, 14, -0.4, 'LEDGE RUN');
  }

  // ---- Section 5: Parkour Combination (z 211..290) ----
  private buildSection5() {
    this.platform(-1, -0.4, 226, 14, 15); // ~218.5..233.5 (overlaps checkpoint platform)
    this.vaultObstacle(-1, -0.4, 226, 3, 0.7, 1.2);

    this.platform(0, 0, 242, 10, 10); // gap5, 237..247

    // 247..261 gap — wall run on the right wall this time.
    this.wallRunWall(5.65, 0, 254, 0.7, 6, 14);
    this.flag(4.6, 0, 246);

    this.platform(1, 0, 267, 14, 12); // 261..273 landing
    this.slideDuct(1, 0, 267, 7.4, 1.6);

    this.platform(0, 0, 283.5, 12, 13); // gap4, 277.5..290

    this.checkpoint(284, 0, 12, 0, 'COMBO RUN');
  }

  // ---- Section 6: Final Sprint (z 290..345) ----
  private buildSection6() {
    this.platform(0, 0, 294, 10, 8); // 290..298
    this.platform(0, 0.3, 305, 10, 8); // gap2, 301..309
    this.platform(0, 0, 315.75, 10, 8.5); // gap2.5, 311.5..320
    this.platform(0, 0, 334, 14, 22); // gap3, 323..345

    this.flag(-4.5, 0, 299);
    this.flag(4.5, 0, 299);
    this.flag(-4.5, 0.3, 309.5);
    this.flag(4.5, 0.3, 309.5);

    // Finish gate.
    box(this.scene, RED, -6, 2, 340, 0.5, 4, 0.5);
    box(this.scene, RED, 6, 2, 340, 0.5, 4, 0.5);
    box(this.scene, RED, 0, 4, 340, 12.5, 0.5, 0.5);
    box(this.scene, RED_DARK, 0, 0.015, 341, 10, 0.03, 2, false);

    const finishTrigger = new THREE.Box3(
      new THREE.Vector3(-7, 0, 338.5),
      new THREE.Vector3(7, 3.5, 343)
    );
    this.checkpoints.setFinish(finishTrigger);
  }

  // Non-gameplay dressing: skybox-adjacent set pieces visible from the route
  // but entirely outside the collidable path, to sell scale without cost.
  private buildDecoration() {
    // A distant crane-like red structure, echoing the rooftop reference art.
    const craneX = 14;
    box(this.scene, RED_DARK, craneX, 3, 95, 0.4, 6, 0.4, false);
    box(this.scene, RED_DARK, craneX, 3, 95.4, 0.4, 6, 0.1, false);
    box(this.scene, RED, craneX, 5.9, 86, 0.25, 0.25, 18, false);

    // A diagonal cable suggestive of a zipline, purely decorative.
    const cable = new THREE.Mesh(CYL_GEO, DARK_METAL);
    cable.scale.set(0.05, 22, 0.05);
    cable.position.set(-10, 6, 20);
    cable.rotation.z = Math.PI / 2.6;
    cable.rotation.y = 0.3;
    cable.castShadow = false;
    this.scene.add(cable);

    // Glass office block near section 2, off the path.
    box(this.scene, GLASS, 22, 8, 80, 10, 16, 10, false);
    box(this.scene, GLASS, -24, 10, 140, 12, 20, 10, false);
    box(this.scene, WHITE, 20, 5, 200, 9, 10, 9, false);
  }
}
