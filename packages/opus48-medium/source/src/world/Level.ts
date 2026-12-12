import * as THREE from "three";
import { CFG } from "../config";
import { MAT, BOX } from "./Materials";
import { CollisionWorld } from "./CollisionWorld";
import { Checkpoints } from "./Checkpoints";

const DEPTH = 48; // how far each "building" extends below its roof surface

interface RoofInfo {
  cx: number;
  cz: number;
  top: number;
  sx: number;
  sz: number;
  back: number; // +Z edge (where the player arrives)
  front: number; // -Z edge (where they leave)
}

export interface SectionMark {
  name: string;
  z: number; // player enters when z <= this (progression is toward -Z)
}

/**
 * Builds the complete rooftop parkour level: six themed sections laid out
 * along -Z, with checkpoints, runner-vision red accents and a finish gate.
 * A fluent cursor (zFront) tracks the leaving edge of the last roof so gaps
 * are always sized against the real movement values.
 */
export class Level {
  readonly group = new THREE.Group();
  readonly collision = new CollisionWorld();
  readonly checkpoints = new Checkpoints();
  readonly sections: SectionMark[] = [];

  spawnPos = new THREE.Vector3(0, 40.05, 11);
  spawnYaw = 0;
  finishMin = new THREE.Vector3();
  finishMax = new THREE.Vector3();

  private zFront = 15; // front edge of the most recent roof

  constructor() {
    this.build();
  }

  // ---------------------------------------------------- build helpers
  private solid(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    opts: { wallRun?: boolean; mantle?: boolean; cast?: boolean; receive?: boolean } = {}
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(BOX, mat);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = opts.cast ?? true;
    mesh.receiveShadow = opts.receive ?? true;
    this.group.add(mesh);
    this.collision.addBox(
      new THREE.Vector3(cx, cy, cz),
      new THREE.Vector3(sx, sy, sz),
      { wallRun: opts.wallRun, mantle: opts.mantle ?? true }
    );
    return mesh;
  }

  private decor(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    rotY = 0,
    rotX = 0
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(BOX, mat);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.set(rotX, rotY, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  private roof(gap: number, sx: number, sz: number, top: number, cx = 0): RoofInfo {
    const back = this.zFront - gap;
    const cz = back - sz / 2;
    const front = back - sz;
    const cy = top - DEPTH / 2;
    this.solid(cx, cy, cz, sx, DEPTH, sz, MAT.white, { cast: false });
    this.zFront = front;
    return { cx, cz, top, sx, sz, back, front };
  }

  /** Low red vault obstacle sitting on a roof. */
  private vaultDuct(x: number, z: number, top: number, len = 4) {
    this.solid(x, top + 0.5, z, len, 1.0, 1.2, MAT.red, { mantle: false });
    // small feet
    this.decor(x - len / 2 + 0.2, top + 0.2, z, 0.3, 0.4, 1.3, MAT.redDark);
    this.decor(x + len / 2 - 0.2, top + 0.2, z, 0.3, 0.4, 1.3, MAT.redDark);
  }

  /** A red overhead duct you must slide/crouch under. */
  private slideBar(x: number, z: number, top: number, width: number) {
    const clear = 1.05;
    this.solid(x, top + clear + 0.6, z, width, 1.2, 1.1, MAT.red, { mantle: false });
    // posts at the far edges (outside the running lane)
    this.decor(x - width / 2 + 0.3, top + clear / 2 + 0.3, z, 0.3, clear + 1.2, 0.4, MAT.redDark);
    this.decor(x + width / 2 - 0.3, top + clear / 2 + 0.3, z, 0.3, clear + 1.2, 0.4, MAT.redDark);
  }

  /** Dark metal AC unit (small solid obstacle). */
  private acUnit(x: number, z: number, top: number, w = 2, h = 1.1, d = 2) {
    this.solid(x, top + h / 2, z, w, h, d, MAT.darkMetal, { mantle: false });
  }

  /** Decorative red guide ramp (visual nav cue, like the reference). */
  private redRamp(x: number, z: number, top: number) {
    this.decor(x, top + 0.45, z, 2.4, 0.12, 3.6, MAT.red, 0, -0.33);
  }

  /** Red flag marker on a thin pole (runner vision, visual only). */
  private flag(x: number, z: number, top: number) {
    this.decor(x, top + 1.4, z, 0.08, 2.8, 0.08, MAT.rail);
    this.decor(x + 0.45, top + 2.4, z, 0.9, 0.55, 0.05, MAT.red);
  }

  /** Red rooftop door (visual nav cue). */
  private redDoor(x: number, z: number, top: number) {
    this.decor(x, top + 1.3, z, 1.5, 2.6, 0.25, MAT.red);
    this.decor(x, top + 1.3, z, 1.7, 2.8, 0.15, MAT.whiteDim);
  }

  /** Low decorative rail along an edge (visual only — never blocks a jump). */
  private rail(cx: number, cz: number, lenX: number, lenZ: number, top: number) {
    this.decor(cx, top + 0.5, cz, lenX, 0.06, lenZ, MAT.rail);
    this.decor(cx, top + 0.26, cz, lenX, 0.06, lenZ, MAT.rail);
  }

  private glassBuilding(cx: number, cz: number, top: number, sx: number, sz: number) {
    const cy = top - DEPTH / 2;
    this.solid(cx, cy, cz, sx, DEPTH, sz, MAT.glass, { cast: false });
  }

  private checkpoint(name: string, info: RoofInfo, atZ: number) {
    this.checkpoints.add({
      name,
      spawnPos: new THREE.Vector3(info.cx, info.top + 0.05, atZ),
      yaw: 0,
      min: new THREE.Vector3(info.cx - info.sx / 2, info.top - 1, atZ - info.sz / 2),
      max: new THREE.Vector3(info.cx + info.sx / 2, info.top + 6, atZ + info.sz / 2),
    });
  }

  private section(name: string, z: number) {
    this.sections.push({ name, z });
  }

  // ---------------------------------------------------- the level
  private build() {
    // ===== Section 1 — Tutorial =====
    this.section("Tutorial", 15);
    const p1 = this.roof(0, 30, 30, 40, 0);
    this.spawnPos.set(0, p1.top + 0.05, p1.back - 3);
    this.checkpoint("Start", p1, p1.back - 3);
    this.checkpoints.current = 0;

    this.rail(-14.6, p1.cz, 0.2, p1.sz, p1.top);
    this.rail(14.6, p1.cz, 0.2, p1.sz, p1.top);
    this.redRamp(-5, p1.back - 7, p1.top);
    this.vaultDuct(3, p1.back - 10, p1.top); // learn vault (E)
    this.acUnit(-6, p1.back - 13, p1.top);
    this.flag(0, p1.front + 2, p1.top); // marks the first jump

    // ===== Section 2 — Rooftop Jumps =====
    this.section("Rooftop Jumps", p1.front);
    const p2 = this.roof(4.5, 16, 14, 40, 0);
    this.checkpoint("Rooftop Jumps", p2, p2.cz);
    this.flag(p2.cx, p2.front + 1.5, p2.top);

    const p3 = this.roof(5.0, 16, 14, 39, 4);
    this.flag(p3.cx, p3.front + 1.5, p3.top);
    this.acUnit(p3.cx - 4, p3.cz, p3.top, 1.6, 1.0, 1.6);

    const p4 = this.roof(5.5, 16, 14, 40, -3);
    this.redDoor(p4.cx, p4.front + 1.2, p4.top);

    // ===== Section 3 — Sliding Challenge =====
    this.section("Slide Run", p4.front);
    const p5 = this.roof(5.0, 18, 32, 40, 0);
    this.checkpoint("Slide Run", p5, p5.back - 3);
    this.rail(-9.6, p5.cz, 0.2, p5.sz, p5.top);
    this.rail(9.6, p5.cz, 0.2, p5.sz, p5.top);
    this.slideBar(0, p5.back - 7, p5.top, 18);
    this.acUnit(-5, p5.back - 12, p5.top, 2, 1.0, 2);
    this.acUnit(6, p5.back - 12, p5.top, 2, 1.0, 2);
    this.slideBar(0, p5.back - 16, p5.top, 18);
    this.slideBar(0, p5.back - 25, p5.top, 18);
    this.flag(0, p5.front + 1.5, p5.top);

    // ===== Section 4 — Wall Run (the big gap) =====
    this.section("The Gap", p5.front);
    // A wall running along the right side of a gap too wide to jump.
    const gap = 9.0;
    const landing = this.roof(gap, 16, 16, 40, 0);
    // Wall-run surface: red, tall, hugging the right (+X) side of the gap.
    const wallZCenter = (p5.front + landing.back) / 2;
    const wallZLen = Math.abs(p5.front - landing.back) + 6;
    this.solid(4.6, 42, wallZCenter, 0.6, 9, wallZLen, MAT.red, {
      wallRun: true,
      mantle: false,
      cast: true,
    });
    // guide the player to the right-hand launch
    this.redRamp(3.6, p5.front + 2.5, p5.top);
    this.flag(4.2, p5.front + 1, p5.top);
    this.checkpoint("The Gap", landing, landing.cz);
    this.redDoor(landing.cx, landing.front + 1.2, landing.top);

    // ===== Section 5 — Parkour Combination =====
    this.section("Combination", landing.front);
    const p7 = this.roof(4.5, 16, 12, 40, 0);
    this.checkpoint("Combination", p7, p7.back - 2);
    this.vaultDuct(0, p7.cz, p7.top, 5); // vault
    this.flag(p7.cx, p7.front + 1.2, p7.top);

    // short left-side wall run across a medium gap
    const p8 = this.roof(7.0, 16, 16, 40, 0);
    const wall2Z = (p7.front + p8.back) / 2;
    const wall2Len = Math.abs(p7.front - p8.back) + 5;
    this.solid(-4.6, 42, wall2Z, 0.6, 9, wall2Len, MAT.red, {
      wallRun: true,
      mantle: false,
    });
    this.redRamp(-3.6, p7.front + 2.2, p7.top);
    this.flag(-4.2, p7.front + 1, p7.top);
    // slide-under on landing, then a mantle up
    this.slideBar(0, p8.back - 5, p8.top, 16);
    this.flag(0, p8.front + 1.4, p8.top);

    // raised ledge to mantle onto (start of section 6, higher roof)
    // ===== Section 6 — Final Sprint =====
    this.section("Final Sprint", p8.front);
    const p9 = this.roof(3.5, 16, 12, 41.4, 0); // +1.4 => mantle up
    this.decor(p9.cx, p9.top + 0.05, p9.back - 0.4, p9.sx, 0.1, 0.8, MAT.red); // red lip = grab cue
    this.checkpoint("Final Sprint", p9, p9.cz);

    const p10 = this.roof(5.0, 15, 12, 40, 3);
    this.flag(p10.cx, p10.front + 1.3, p10.top);
    const p11 = this.roof(4.8, 15, 12, 39, -3);
    this.flag(p11.cx, p11.front + 1.3, p11.top);
    const p12 = this.roof(4.5, 20, 16, 38, 0);

    // Finish gate — big red arch + trigger volume.
    this.buildFinish(p12);

    // Decorative glass office buildings flanking the route (non-interactive-ish
    // backdrops close to the path for depth).
    this.glassBuilding(-26, -30, 36, 16, 40);
    this.glassBuilding(28, -60, 44, 18, 46);
    this.glassBuilding(-30, -110, 50, 20, 50);
    this.glassBuilding(30, -150, 40, 16, 44);
  }

  private buildFinish(info: RoofInfo) {
    const z = info.front + 4;
    const top = info.top;
    // Two pillars + crossbar arch.
    this.decor(info.cx - 4, top + 2.6, z, 0.8, 5.2, 0.8, MAT.finish);
    this.decor(info.cx + 4, top + 2.6, z, 0.8, 5.2, 0.8, MAT.finish);
    this.decor(info.cx, top + 5.0, z, 9.2, 0.8, 0.8, MAT.finish);
    // Red checker pad on the ground.
    this.decor(info.cx, top + 0.03, z, 8, 0.06, 4, MAT.red);
    this.flag(info.cx - 5, z, top);
    this.flag(info.cx + 5, z, top);

    this.finishMin.set(info.cx - 5, top - 1, z - 2.5);
    this.finishMax.set(info.cx + 5, top + 6, z + 2.5);
  }

  /** Which section the player is in, by Z. */
  sectionAt(z: number): SectionMark {
    let cur = this.sections[0];
    for (const s of this.sections) {
      if (z <= s.z) cur = s;
    }
    return cur;
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry !== BOX) o.geometry.dispose();
    });
  }
}
