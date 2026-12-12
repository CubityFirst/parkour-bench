import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointManager } from './Checkpoints';

export interface LevelBuild {
  spawn: { position: THREE.Vector3; yaw: number };
}

// Shared material cache — keeps draw calls down and the aesthetic consistent.
export class LevelMaterials {
  white = new THREE.MeshLambertMaterial({ color: 0xf2f4f6 });
  whiteSoft = new THREE.MeshLambertMaterial({ color: 0xe6ebee });
  concrete = new THREE.MeshLambertMaterial({ color: 0xbbc3ca });
  red = new THREE.MeshLambertMaterial({ color: 0xe63025 });
  redBright = new THREE.MeshStandardMaterial({
    color: 0xff2a20,
    emissive: 0x6a0a04,
    emissiveIntensity: 0.4,
    metalness: 0.1,
    roughness: 0.6
  });
  glass = new THREE.MeshStandardMaterial({
    color: 0x8dc1e6,
    metalness: 0.4,
    roughness: 0.2,
    emissive: 0x15283a,
    emissiveIntensity: 0.12
  });
  dark = new THREE.MeshLambertMaterial({ color: 0x2a3138 });
}

type AddOpts = {
  walkable?: boolean;
  wallrun?: boolean;
  vaultable?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
};

export class Level {
  readonly group = new THREE.Group();
  readonly mats = new LevelMaterials();
  readonly geoBox = new THREE.BoxGeometry(1, 1, 1);

  constructor(private world: CollisionWorld, private checkpoints: CheckpointManager) {
    this.group.name = 'level';
  }

  private block(center: THREE.Vector3, size: THREE.Vector3, material: THREE.Material, opts: AddOpts = {}) {
    const mesh = new THREE.Mesh(this.geoBox, material);
    mesh.position.copy(center);
    mesh.scale.copy(size);
    mesh.castShadow = opts.castShadow ?? true;
    mesh.receiveShadow = opts.receiveShadow ?? true;
    this.group.add(mesh);
    this.world.addBox(center, size, {
      walkable: opts.walkable ?? true,
      wallrun: opts.wallrun ?? true,
      vaultable: opts.vaultable ?? false
    });
    return mesh;
  }

  private visual(center: THREE.Vector3, size: THREE.Vector3, material: THREE.Material) {
    const mesh = new THREE.Mesh(this.geoBox, material);
    mesh.position.copy(center);
    mesh.scale.copy(size);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  private redFlag(x: number, y: number, z: number, height = 1.6) {
    this.visual(new THREE.Vector3(x, y + height / 2, z), new THREE.Vector3(0.1, height, 0.1), this.mats.dark);
    this.visual(new THREE.Vector3(x + 0.35, y + height - 0.25, z), new THREE.Vector3(0.65, 0.4, 0.03), this.mats.redBright);
  }

  private redPanel(x: number, y: number, z: number, w: number, h: number, facing: 'x' | 'z' = 'x') {
    // A flat red wall-mounted panel used as a nav cue on vault points.
    if (facing === 'x') {
      this.visual(new THREE.Vector3(x, y + h / 2, z), new THREE.Vector3(0.05, h, w), this.mats.redBright);
    } else {
      this.visual(new THREE.Vector3(x, y + h / 2, z), new THREE.Vector3(w, h, 0.05), this.mats.redBright);
    }
  }

  private parapet(cx: number, cy: number, cz: number, lx: number, lz: number, t = 0.3, h = 0.5) {
    this.block(new THREE.Vector3(cx, cy + h / 2, cz - lz / 2 + t / 2), new THREE.Vector3(lx, h, t), this.mats.whiteSoft, { walkable: false });
    this.block(new THREE.Vector3(cx, cy + h / 2, cz + lz / 2 - t / 2), new THREE.Vector3(lx, h, t), this.mats.whiteSoft, { walkable: false });
    this.block(new THREE.Vector3(cx - lx / 2 + t / 2, cy + h / 2, cz), new THREE.Vector3(t, h, lz), this.mats.whiteSoft, { walkable: false });
    this.block(new THREE.Vector3(cx + lx / 2 - t / 2, cy + h / 2, cz), new THREE.Vector3(t, h, lz), this.mats.whiteSoft, { walkable: false });
  }

  // Vaultable AC unit (short enough to vault, no wall-run).
  private acUnit(x: number, y: number, z: number, w = 1.6, h = 1.1, d = 1.6) {
    this.block(new THREE.Vector3(x, y + h / 2, z), new THREE.Vector3(w, h, d), this.mats.concrete, { vaultable: true, wallrun: false });
    this.visual(new THREE.Vector3(x, y + h + 0.05, z), new THREE.Vector3(w * 0.7, 0.1, d * 0.7), this.mats.dark);
    // Red accent on the front.
    this.redPanel(x - w / 2 - 0.03, y + 0.15, z, d * 0.9, 0.3, 'x');
  }

  // A low red duct the player must slide under.
  private redDuct(x: number, y: number, z: number, lengthZ: number, duckHeight = 1.25) {
    const supportH = duckHeight + 0.5;
    this.block(new THREE.Vector3(x, y + supportH / 2, z - lengthZ / 2), new THREE.Vector3(0.3, supportH, 0.3), this.mats.red, { walkable: false, wallrun: false });
    this.block(new THREE.Vector3(x, y + supportH / 2, z + lengthZ / 2), new THREE.Vector3(0.3, supportH, 0.3), this.mats.red, { walkable: false, wallrun: false });
    this.block(new THREE.Vector3(x, y + duckHeight + 0.25, z), new THREE.Vector3(0.5, 0.5, lengthZ + 0.3), this.mats.red, { walkable: false, wallrun: false });
  }

  // A building shell: walkable top at `topY = baseY + height` (baseY=0 for all).
  private rooftop(
    cx: number,
    cz: number,
    sx: number,
    sz: number,
    topY: number,
    opts: { parapet?: boolean; glassBand?: boolean; parapetHeight?: number } = {}
  ) {
    const centerY = topY / 2;
    this.block(new THREE.Vector3(cx, centerY, cz), new THREE.Vector3(sx, topY, sz), this.mats.white);
    if (opts.glassBand) {
      const bandH = Math.min(3, topY * 0.4);
      const bandY = topY - bandH / 2 - 0.1;
      this.visual(new THREE.Vector3(cx, bandY, cz - sz / 2 - 0.02), new THREE.Vector3(sx - 1, bandH, 0.05), this.mats.glass);
      this.visual(new THREE.Vector3(cx, bandY, cz + sz / 2 + 0.02), new THREE.Vector3(sx - 1, bandH, 0.05), this.mats.glass);
      this.visual(new THREE.Vector3(cx - sx / 2 - 0.02, bandY, cz), new THREE.Vector3(0.05, bandH, sz - 1), this.mats.glass);
      this.visual(new THREE.Vector3(cx + sx / 2 + 0.02, bandY, cz), new THREE.Vector3(0.05, bandH, sz - 1), this.mats.glass);
    }
    if (opts.parapet) this.parapet(cx, topY, cz, sx, sz, 0.3, opts.parapetHeight ?? 0.5);
    return topY;
  }

  build(): LevelBuild {
    // Precomputed layout — all rooftops aligned along z = 6 corridor.
    // Progression is in +X. Spawn yaw is -π/2 so the player's forward vector
    // (−sin(yaw), 0, −cos(yaw)) points down +X.
    const FACING = -Math.PI / 2;

    // ---------- Section 1: Tutorial ----------
    // Big starting rooftop: x = -30..10 (center -10, size 40), z = -6..18 (center 6, size 24), top = 30.
    // No parapet — the player must be able to run off any edge so the kill
    // plane can take over (parapets here would trap a player pushing forward).
    const t1 = this.rooftop(-10, 6, 40, 24, 30, { parapet: false, glassBand: true });

    // Spawn near west end, slightly off-center to show the corridor.
    const spawnPos = new THREE.Vector3(-24, t1 + 1.9, 6);

    // Tutorial AC units in two rows, flanking a clear central corridor at z=6.
    // The player can run straight through without input; the obstacles are
    // there to invite vaulting (press E) or sidesteps.
    this.acUnit(-2, t1, 2, 1.6, 1.1, 2.0);
    this.acUnit(-2, t1, 10, 1.6, 1.1, 2.0);
    this.acUnit(4, t1, 2, 1.6, 1.1, 2.0);
    this.acUnit(4, t1, 10, 1.6, 1.1, 2.0);

    // Red flag at the east edge, pointing to the first gap.
    this.redFlag(8, t1, 6);

    // Register start checkpoint.
    this.checkpoints.register({ id: 'start', position: spawnPos.clone(), yaw: FACING });
    this.world.addTrigger(new THREE.Vector3(-24, t1 + 2, 6), new THREE.Vector3(6, 4, 6), 'start', 'checkpoint');

    // ---------- Section 2: Rooftop Jumps ----------
    // 2a: x = 17..33 (center 25, size 16), z = 0..14 (center 7, size 14), top = 30. Gap 7m.
    const t2a = this.rooftop(25, 7, 16, 14, 30, { parapet: false, glassBand: true });
    this.redFlag(17.8, t2a, 7);

    // 2b: x = 41..57 (center 49, size 16), z = 2..14 (center 8, size 12), top = 31. Gap 8m.
    const t2b = this.rooftop(49, 8, 16, 12, 31, { parapet: false, glassBand: true });
    this.redFlag(41.8, t2b, 8);

    // 2c: x = 65..83 (center 74, size 18), z = -1..13 (center 6, size 14), top = 30. Gap 8m.
    const t2c = this.rooftop(74, 6, 18, 14, 30, { parapet: false, glassBand: true });
    this.redFlag(65.8, t2c, 6);

    this.world.addTrigger(new THREE.Vector3(74, t2c + 2, 6), new THREE.Vector3(10, 4, 10), 'cp-jumps', 'checkpoint');
    this.checkpoints.register({ id: 'cp-jumps', position: new THREE.Vector3(70, t2c + 1.9, 6), yaw: FACING });

    // ---------- Section 3: Sliding Challenge ----------
    // Long rooftop: x = 90..120 (center 105, size 30), z = 0..14 (center 7, size 14), top = 30. Gap 7m.
    const t3 = this.rooftop(105, 7, 30, 14, 30, { parapet: false, glassBand: true });

    // Side walls narrow the corridor and force players into the ducts.
    this.block(new THREE.Vector3(105, t3 + 1.5, 0.4), new THREE.Vector3(30, 3, 0.4), this.mats.whiteSoft, { walkable: false });
    this.block(new THREE.Vector3(105, t3 + 1.5, 13.6), new THREE.Vector3(30, 3, 0.4), this.mats.whiteSoft, { walkable: false });

    // Three low red ducts spanning the corridor; slide under them.
    this.redDuct(96, t3, 7, 13);
    this.redDuct(105, t3, 7, 13);
    this.redDuct(114, t3, 7, 13);

    this.world.addTrigger(new THREE.Vector3(93, t3 + 2, 7), new THREE.Vector3(4, 4, 10), 'cp-slide', 'checkpoint');
    this.checkpoints.register({ id: 'cp-slide', position: new THREE.Vector3(93, t3 + 1.9, 7), yaw: FACING });

    // ---------- Section 4: Wall Run ----------
    // 4a: x = 127..141 (center 134, size 14), z = 2..14 (center 8, size 12), top = 30. Gap 7m.
    const t4a = this.rooftop(134, 8, 14, 12, 30, { parapet: false, glassBand: true });

    // A tall wall on the north side spans across a wide gap.
    // Wall: x = 141..165 (center 153, length 24), z = 15, thickness 1.0, height 10 (centered at topY + 5).
    this.block(new THREE.Vector3(153, t4a + 5, 15), new THREE.Vector3(24, 10, 1.0), this.mats.white, { walkable: false, wallrun: true });
    // Red stripe along the wall at knee/hip height so the wall-run is readable.
    this.visual(new THREE.Vector3(153, t4a + 1.8, 14.49), new THREE.Vector3(22, 0.45, 0.05), this.mats.redBright);

    // 4b: x = 164..178 (center 171, size 14), z = 2..14 (center 8, size 12), top = 30. Gap crossed via wall run (23m).
    const t4b = this.rooftop(171, 8, 14, 12, 30, { parapet: false, glassBand: true });
    // Red landing paint.
    this.visual(new THREE.Vector3(166, t4b + 0.03, 8), new THREE.Vector3(2.5, 0.06, 6), this.mats.redBright);

    this.world.addTrigger(new THREE.Vector3(171, t4b + 2, 8), new THREE.Vector3(10, 4, 10), 'cp-wallrun', 'checkpoint');
    this.checkpoints.register({ id: 'cp-wallrun', position: new THREE.Vector3(169, t4b + 1.9, 8), yaw: FACING });

    // ---------- Section 5: Parkour Combination ----------
    // 5a: x = 185..207 (center 196, size 22), z = 0..14 (center 7, size 14), top = 30. Gap 7m.
    const t5a = this.rooftop(196, 7, 22, 14, 30, { parapet: false, glassBand: true });
    // Two AC units in a row to vault.
    this.acUnit(190, t5a, 7, 1.6, 1.1, 2.4);
    this.acUnit(194, t5a, 7, 1.6, 1.1, 2.4);
    // Short raised block to jump up onto.
    this.block(new THREE.Vector3(200, t5a + 0.6, 7), new THREE.Vector3(3.0, 1.2, 4.0), this.mats.whiteSoft);
    // Then a red duct to slide under right after the block.
    this.redDuct(205, t5a, 7, 13);

    // 5b: x = 213..225 (center 219, size 12), z = 2..14 (center 8, size 12), top = 30. Gap 6m.
    const t5b = this.rooftop(219, 8, 12, 12, 30, { parapet: false, glassBand: true });

    // Second wall run — south side.
    // Wall: x = 225..249 (center 237, length 24), z = 1, thickness 1.0, height 10.
    this.block(new THREE.Vector3(237, t5b + 5, 1), new THREE.Vector3(24, 10, 1.0), this.mats.white, { walkable: false, wallrun: true });
    this.visual(new THREE.Vector3(237, t5b + 1.8, 1.51), new THREE.Vector3(22, 0.45, 0.05), this.mats.redBright);

    // 5c: x = 248..262 (center 255, size 14), z = 2..14 (center 8, size 12), top = 30. Gap crossed via wall run (23m).
    const t5c = this.rooftop(255, 8, 14, 12, 30, { parapet: false, glassBand: true });

    this.world.addTrigger(new THREE.Vector3(255, t5c + 2, 8), new THREE.Vector3(10, 4, 10), 'cp-combo', 'checkpoint');
    this.checkpoints.register({ id: 'cp-combo', position: new THREE.Vector3(252, t5c + 1.9, 8), yaw: FACING });

    // ---------- Section 6: Final Sprint ----------
    // 6a: center 269, size 14 → 262..276. Gap 7m.
    const t6a = this.rooftop(269, 7, 14, 14, 30, { parapet: false, glassBand: true });
    this.redFlag(262.8, t6a, 7);

    // 6b: center 288, size 16 → 280..296. Gap 4m.
    const t6b = this.rooftop(288, 7, 16, 14, 31, { parapet: false, glassBand: true });
    this.redFlag(280.8, t6b, 7);

    // 6c: center 309, size 18 → 300..318. Gap 4m.
    const t6c = this.rooftop(309, 7, 18, 14, 30, { parapet: false, glassBand: true });

    // 6d finishing platform: center 330, size 20 → 320..340. Gap 2m.
    // No parapet — the finish gate should be approached without an obstruction.
    const t6d = this.rooftop(330, 7, 20, 18, 30, { parapet: false, glassBand: true });

    // Red finish gate.
    const finishX = 333;
    const finishY = t6d;
    const finishZ = 7;
    this.block(new THREE.Vector3(finishX, finishY + 3, finishZ - 4), new THREE.Vector3(0.6, 6, 0.6), this.mats.redBright, { walkable: false, wallrun: false });
    this.block(new THREE.Vector3(finishX, finishY + 3, finishZ + 4), new THREE.Vector3(0.6, 6, 0.6), this.mats.redBright, { walkable: false, wallrun: false });
    this.block(new THREE.Vector3(finishX, finishY + 5.7, finishZ), new THREE.Vector3(0.6, 0.6, 9), this.mats.redBright, { walkable: false, wallrun: false });
    this.visual(new THREE.Vector3(finishX, finishY + 0.03, finishZ), new THREE.Vector3(2.5, 0.06, 8), this.mats.redBright);

    this.world.addTrigger(new THREE.Vector3(finishX, finishY + 2, finishZ), new THREE.Vector3(2, 4, 8), 'finish', 'finish');

    this.world.killY = -40;

    return { spawn: { position: spawnPos, yaw: FACING } };
  }
}
