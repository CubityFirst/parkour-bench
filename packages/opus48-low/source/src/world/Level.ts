import * as THREE from "three";
import { CollisionWorld } from "./CollisionWorld";

export interface Checkpoint {
  pos: THREE.Vector3; // feet position to respawn at
  yaw: number; // facing direction
  radius: number;
  name: string;
}

/** Shared materials — created once, reused everywhere for low draw cost. */
function makeMaterials() {
  return {
    white: new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.92, metalness: 0.0 }),
    whiteWall: new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.95 }),
    gray: new THREE.MeshStandardMaterial({ color: 0xaeb4bd, roughness: 0.85 }),
    darkGray: new THREE.MeshStandardMaterial({ color: 0x5b626b, roughness: 0.7 }),
    red: new THREE.MeshStandardMaterial({ color: 0xe02318, roughness: 0.5, metalness: 0.05 }),
    redEmissive: new THREE.MeshStandardMaterial({ color: 0xe02318, emissive: 0x3a0603, roughness: 0.5 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x3f6b8f, roughness: 0.12, metalness: 0.6, transparent: true, opacity: 0.72,
    }),
    finish: new THREE.MeshStandardMaterial({ color: 0xe02318, emissive: 0x6a0a04, roughness: 0.35 }),
  };
}

export class Level {
  readonly group = new THREE.Group();
  readonly checkpoints: Checkpoint[] = [];
  spawn!: Checkpoint;
  finishPos = new THREE.Vector3();
  killY = 8; // falling below this respawns
  private mats = makeMaterials();

  constructor(private world: CollisionWorld) {
    this.build();
    this.buildBackgroundCity();
  }

  private box(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, mat: THREE.Material, collide = true, kind: "solid" | "wall" | "vault" = "solid") {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (collide) this.world.addSolid(cx, cy, cz, sx, sy, sz, kind);
    return mesh;
  }

  /** A rooftop building: top surface at topY, extends down to groundY. */
  private rooftop(cx: number, cz: number, topY: number, sx: number, sz: number, glassFacade = true) {
    const groundY = 0;
    const h = topY - groundY;
    const cy = groundY + h / 2;
    // Roof slab (white) — the walkable collider
    this.box(cx, topY - 0.25, cz, sx, 0.5, sz, this.mats.white, true);
    // Facade below (glass or concrete) — visual + wall for wall-running sides
    const facadeMat = glassFacade ? this.mats.glass : this.mats.whiteWall;
    const body = new THREE.Mesh(new THREE.BoxGeometry(sx, h - 0.5, sz), facadeMat);
    body.position.set(cx, groundY + (h - 0.5) / 2, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);
    // register the body as a tall wall collider (helps block the sides)
    this.world.addSolid(cx, body.position.y, cz, sx, h - 0.5, sz, "wall");
    return topY;
  }

  private railing(cx: number, cz: number, topY: number, sx: number, sz: number) {
    const postMat = this.mats.gray;
    const half = 0.04;
    const yl = topY + 0.5;
    // two rails along X edges (front/back) + ends — thin, non-colliding visuals
    const addRail = (x: number, z: number, lx: number, lz: number) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(lx, 0.06, lz), postMat);
      r.position.set(x, yl, z);
      r.castShadow = true;
      this.group.add(r);
    };
    addRail(cx, cz - sz / 2 + half, sx, 0.08);
    addRail(cx, cz + sz / 2 - half, sx, 0.08);
  }

  private redDuct(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, vault = false) {
    this.box(cx, cy, cz, sx, sy, sz, this.mats.red, true, vault ? "vault" : "solid");
  }

  private acUnit(cx: number, topY: number, cz: number) {
    this.box(cx, topY + 0.4, cz, 1.4, 0.8, 1.4, this.mats.gray, true);
    // vent grille on top
    this.box(cx, topY + 0.82, cz, 1.1, 0.06, 1.1, this.mats.darkGray, false);
  }

  private flag(cx: number, topY: number, cz: number) {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.6, 0.05), this.mats.gray);
    pole.position.set(cx, topY + 0.8, cz);
    this.group.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), this.mats.red);
    cloth.position.set(cx + 0.37, topY + 1.3, cz);
    cloth.castShadow = true;
    this.group.add(cloth);
  }

  private redRamp(cx: number, topY: number, cz: number, len: number, rise: number, yawDeg = 0) {
    // A visually red wedge (approximated with a thin rotated box) + a solid ramp collider staircase.
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(len, 0.2, 2.4), this.mats.red);
    const angle = Math.atan2(rise, len);
    ramp.rotation.z = -angle;
    ramp.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    ramp.position.set(cx, topY + rise / 2, cz);
    ramp.castShadow = true;
    this.group.add(ramp);
    // approximate collider as a few steps
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const sx = len / steps;
      this.world.addSolid(cx - len / 2 + t * len, topY + rise * t - 0.1, cz, sx, 0.4, 2.4, "solid");
    }
  }

  private build() {
    const Y = 40; // base rooftop height

    // ---------- Section 1: Tutorial rooftop ----------
    this.rooftop(0, 0, Y, 24, 18);
    this.railing(0, 0, Y, 24, 18);
    this.acUnit(-6, Y, -4);
    this.acUnit(6, Y, 4);
    // small vaultable red duct
    this.redDuct(2, Y + 0.6, 0, 3.2, 1.2, 1.0, true);
    // red ramp detail (decor like reference)
    this.redRamp(-8, Y, 5, 3, 0.9, 0);
    this.flag(10, Y, -7);
    this.flag(-10, Y, 7);

    this.spawn = { pos: new THREE.Vector3(-9, Y, 0), yaw: Math.PI / 2 * 0 /*face +X*/, radius: 0, name: "Start" };
    // face +X -> yaw where forward = (cos? ) we define yaw so forward = (sin yaw? ). We'll set in player. Use 0 meaning +X.
    this.spawn.yaw = 0;
    this.checkpoints.push(this.spawn);

    // ---------- Section 2: Rooftop jumps ----------
    // gap then three rooftops at varied heights
    this.rooftop(34, 0, Y - 1, 14, 14);
    this.redDuct(31, Y - 1 + 0.4, 0, 1.6, 0.8, 1.6); // red marker near landing
    this.flag(38, Y - 1, -5);
    this.pushCheckpoint(30, Y - 1, 0, "Rooftop Jumps");

    this.rooftop(52, 6, Y + 1.5, 12, 12);
    this.redDuct(49, Y + 1.5 + 0.3, 6, 1.4, 0.6, 1.4);
    this.rooftop(70, -4, Y - 0.5, 14, 14);
    this.redDuct(66, Y - 0.5 + 0.3, -4, 1.4, 0.6, 1.4);
    this.pushCheckpoint(66, Y - 0.5, -4, "Ridge");

    // ---------- Section 3: Sliding challenge ----------
    // long rooftop with low overhead red beams to slide under
    this.rooftop(96, -4, Y - 0.5, 30, 10);
    const sY = Y - 0.5;
    for (let i = 0; i < 3; i++) {
      const bx = 88 + i * 8;
      // overhead beam: gap from ~1.3 to 3.0 (must slide; standing height ~1.7)
      this.box(bx, sY + 2.1, -4, 1.2, 1.6, 9.6, this.mats.red, true); // the beam itself high
      this.box(bx, sY + 1.0, -4, 0.6, 0.0001, 0.0001, this.mats.red, false); // (noop)
      // supports
      this.box(bx, sY + 0.7, -8.4, 0.3, 1.4, 0.3, this.mats.darkGray, false);
      this.box(bx, sY + 0.7, 0.4, 0.3, 1.4, 0.3, this.mats.darkGray, false);
    }
    // Actually create low clearance: ceiling slabs forcing slide
    for (let i = 0; i < 3; i++) {
      const bx = 88 + i * 8;
      this.box(bx, sY + 1.55, -4, 1.4, 0.3, 9.6, this.mats.red, true); // underside at ~1.4
    }
    this.pushCheckpoint(86, sY, -4, "Low Ducts");

    // ---------- Section 4: Wall run ----------
    // A wide gap that normal jump can't cross; a long wall on the right (+Z) side.
    this.rooftop(118, -4, sY, 10, 10); // launch pad after slide hall
    // The wall: a tall thin building face running along X beside the gap
    const wallZ = -9.5;
    const wallMesh = this.box(132, sY + 3, wallZ, 20, 10, 0.8, this.mats.whiteWall, true, "wall");
    // red stripe to signal wall-run surface
    this.box(132, sY + 2.2, wallZ + 0.5, 20, 0.5, 0.05, this.mats.redEmissive, false);
    // landing platform across the gap
    this.rooftop(150, -4, sY - 0.5, 12, 12);
    this.pushCheckpoint(146, sY - 0.5, -4, "Wall Run");

    // ---------- Section 5: Parkour combination ----------
    this.rooftop(172, 2, sY + 1, 10, 10);
    // vault obstacle
    this.redDuct(170, sY + 1 + 0.55, 2, 3.0, 1.1, 1.0, true);
    // small gap jump
    this.rooftop(188, 2, sY + 0.5, 8, 8);
    // second wall run (left side -Z)
    const wZ2 = 6.5;
    this.box(202, sY + 3.5, wZ2, 16, 9, 0.8, this.mats.whiteWall, true, "wall");
    this.box(202, sY + 2.6, wZ2 - 0.5, 16, 0.5, 0.05, this.mats.redEmissive, false);
    this.rooftop(216, 2, sY, 10, 10);
    // slide-under finale element
    this.box(216, sY + 1.5, 2, 1.4, 0.3, 8, this.mats.red, true);
    this.pushCheckpoint(212, sY, 2, "Combination");

    // ---------- Section 6: Final sprint ----------
    this.rooftop(236, 2, sY + 0.5, 10, 8);
    this.rooftop(250, 2, sY + 1, 8, 7);
    this.rooftop(264, 2, sY + 0.5, 9, 7);
    // big finish rooftop
    this.rooftop(282, 2, sY, 16, 14);
    this.flag(276, sY, -3);
    this.flag(276, sY, 7);
    // Finish marker — a red gateway + trigger
    const fx = 286, fz = 2, fy = sY;
    const post = (dz: number) => this.box(fx, fy + 2, fz + dz, 0.5, 4, 0.5, this.mats.finish, false);
    post(-3); post(3);
    this.box(fx, fy + 4, fz, 7.5, 0.6, 0.6, this.mats.finish, false);
    // glowing floor pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(6, 0.08, 5), this.mats.finish);
    pad.position.set(fx, fy + 0.06, fz);
    this.group.add(pad);
    this.finishPos.set(fx, fy, fz);
    this.world.addBox(new THREE.Box3(new THREE.Vector3(fx - 3, fy, fz - 3), new THREE.Vector3(fx + 3, fy + 4, fz + 3)), "finish", "finish");
  }

  private pushCheckpoint(x: number, y: number, z: number, name: string) {
    this.checkpoints.push({ pos: new THREE.Vector3(x, y, z), yaw: 0, radius: 3.5, name });
  }

  /** Distant skyline using instanced boxes — cheap and gives the big-city feel. */
  private buildBackgroundCity() {
    const count = 160;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ color: 0xcdd6de, roughness: 0.9 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x8fb4cf, roughness: 0.3, metalness: 0.5 });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const instGlass = new THREE.InstancedMesh(geo, glassMat, count);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    let gi = 0, bi = 0;
    for (let i = 0; i < count; i++) {
      // ring/cluster around the course, pushed far out
      const alongX = 140 + (Math.random() - 0.5) * 520;
      const side = Math.random() < 0.5 ? -1 : 1;
      const dist = 80 + Math.random() * 260;
      const z = side * dist + (Math.random() - 0.5) * 60;
      const w = 10 + Math.random() * 26;
      const d = 10 + Math.random() * 26;
      const hgt = 30 + Math.random() * 120;
      p.set(alongX, hgt / 2, z);
      s.set(w, hgt, d);
      m.compose(p, q, s);
      if (Math.random() < 0.45) {
        instGlass.setMatrixAt(gi++, m);
      } else {
        inst.setMatrixAt(bi++, m);
      }
    }
    inst.count = bi;
    instGlass.count = gi;
    inst.instanceMatrix.needsUpdate = true;
    instGlass.instanceMatrix.needsUpdate = true;
    this.group.add(inst, instGlass);
  }
}
