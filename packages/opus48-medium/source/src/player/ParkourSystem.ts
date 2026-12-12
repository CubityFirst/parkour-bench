import * as THREE from "three";
import { CFG } from "../config";
import { PlayerMode } from "./types";
import type { PlayerController } from "./PlayerController";
import type { Collider } from "../world/CollisionWorld";

/**
 * Advanced parkour mechanics: wall running, vaulting and ledge mantling.
 * Operates directly on the owning PlayerController's position/velocity/mode.
 * Vault and mantle are short, fully scripted moves (position driven) so they
 * always read clearly and never fight the collision solver mid-animation.
 */
export class ParkourSystem {
  // Wall-run runtime state
  private wallNormal = new THREE.Vector3();
  private wallTangent = new THREE.Vector3();
  private wallTimer = 0;
  private reattachTimer = 0;
  private lastWall: Collider | null = null;

  // Scripted-move runtime state (shared by vault + mantle)
  private moveTimer = 0;
  private moveDur = 0;
  private moveFrom = new THREE.Vector3();
  private moveTo = new THREE.Vector3();
  private moveLift = 0;
  private moveExitSpeed = 0;

  constructor(private pc: PlayerController) {}

  decay(dt: number) {
    if (this.reattachTimer > 0) this.reattachTimer -= dt;
  }

  get wallSide(): number {
    return this.pc.mode === PlayerMode.WallRun
      ? Math.sign(
          this.pc.cam.forward.x * this.wallNormal.z -
            this.pc.cam.forward.z * this.wallNormal.x
        ) || 0
      : 0;
  }

  // ---------------------------------------------------------------- Wall run
  tryStartWallRun(): boolean {
    if (this.reattachTimer > 0) return false;
    const pc = this.pc;
    const horizSpeed = Math.hypot(pc.vel.x, pc.vel.z);
    if (horizSpeed < CFG.wallRunMinSpeed) return false;
    if (pc.vel.y > 3) return false; // only when roughly level or falling

    const fwd = pc.cam.forward;
    const hit = pc.world.findWall(
      pc.pos,
      pc.height,
      pc.radius,
      fwd,
      CFG.wallDetectDist
    );
    if (!hit) return false;

    this.wallNormal.copy(hit.normal);
    // Tangent along the wall, in the direction we're looking.
    this.wallTangent
      .copy(fwd)
      .addScaledVector(hit.normal, -fwd.dot(hit.normal))
      .normalize();
    this.wallTimer = 0;
    pc.setMode(PlayerMode.WallRun);
    pc.vel.y = Math.max(pc.vel.y, CFG.wallRunUpBoost);
    pc.sound.wallrun(true);
    return true;
  }

  updateWallRun(dt: number) {
    const pc = this.pc;
    this.wallTimer += dt;

    // Re-detect the wall to stay attached.
    const hit = pc.world.findWall(
      pc.pos,
      pc.height,
      pc.radius,
      this.wallTangent,
      CFG.wallDetectDist + 0.15
    );

    const timedOut = this.wallTimer > CFG.wallRunMaxTime;
    if (!hit || timedOut) {
      this.detach(hit?.collider ?? this.lastWall);
      return;
    }
    this.wallNormal.copy(hit.normal);
    this.lastWall = hit.collider;

    // Maintain tangential speed along the wall.
    const horizSpeed = Math.max(
      Math.hypot(pc.vel.x, pc.vel.z),
      CFG.wallRunMinSpeed
    );
    this.wallTangent
      .copy(pc.cam.forward)
      .addScaledVector(this.wallNormal, -pc.cam.forward.dot(this.wallNormal))
      .normalize();

    pc.vel.x = this.wallTangent.x * horizSpeed - this.wallNormal.x * CFG.wallStick;
    pc.vel.z = this.wallTangent.z * horizSpeed - this.wallNormal.z * CFG.wallStick;

    // Reduced gravity.
    pc.vel.y -= CFG.wallRunGravity * dt;
    if (pc.vel.y < -7) pc.vel.y = -7;

    // Jump off the wall.
    if (pc.input.pressed("Space")) {
      pc.vel.x = this.wallTangent.x * horizSpeed * 0.8 + this.wallNormal.x * CFG.wallJumpPush;
      pc.vel.z = this.wallTangent.z * horizSpeed * 0.8 + this.wallNormal.z * CFG.wallJumpPush;
      pc.vel.y = CFG.wallJumpUp;
      pc.jumping = true;
      this.detach(hit.collider);
      pc.sound.jump();
    }
  }

  private detach(wall: Collider | null) {
    this.lastWall = wall;
    this.reattachTimer = CFG.wallReattachDelay;
    this.pc.sound.wallrun(false);
    if (this.pc.mode === PlayerMode.WallRun) this.pc.setMode(PlayerMode.Air);
  }

  // ------------------------------------------------------------------ Vault
  tryStartVault(): boolean {
    const pc = this.pc;
    const fwd = pc.cam.forward;
    const found = pc.world.findVault(
      pc.pos,
      fwd,
      pc.radius,
      CFG.vaultReach,
      CFG.vaultMaxHeight
    );
    if (!found) return false;

    // Distance to clear the far side of the obstacle along forward.
    const exitT = this.slabExit(pc.pos, fwd, found.collider);
    const across = exitT + pc.radius + 0.55;
    this.moveFrom.copy(pc.pos);
    this.moveTo.set(
      pc.pos.x + fwd.x * across,
      pc.pos.y,
      pc.pos.z + fwd.z * across
    );
    this.moveLift = found.top - pc.pos.y + 0.35;
    this.moveDur = CFG.vaultTime;
    this.moveTimer = 0;
    this.moveExitSpeed = Math.max(
      Math.hypot(pc.vel.x, pc.vel.z),
      CFG.sprintSpeed * 0.85
    );
    pc.setMode(PlayerMode.Vault);
    pc.cam.land(0.05);
    pc.sound.vault();
    return true;
  }

  updateVault(dt: number) {
    const pc = this.pc;
    this.moveTimer += dt;
    const e = Math.min(1, this.moveTimer / this.moveDur);
    const s = e * e * (3 - 2 * e); // smoothstep
    pc.pos.x = THREE.MathUtils.lerp(this.moveFrom.x, this.moveTo.x, s);
    pc.pos.z = THREE.MathUtils.lerp(this.moveFrom.z, this.moveTo.z, s);
    pc.pos.y = this.moveFrom.y + Math.sin(e * Math.PI) * this.moveLift;

    if (e >= 1) {
      const fwd = pc.cam.forward;
      pc.vel.set(fwd.x * this.moveExitSpeed, 0, fwd.z * this.moveExitSpeed);
      pc.setMode(PlayerMode.Air);
    }
  }

  // ----------------------------------------------------------------- Mantle
  tryStartMantle(): boolean {
    const pc = this.pc;
    if (pc.vel.y > 1.5) return false; // must be at/after apex
    const fwd = pc.cam.forward;
    const ledge = pc.world.findMantle(pc.pos, fwd, pc.radius, CFG.mantleMaxReach);
    if (!ledge) return false;
    if (ledge.top - pc.pos.y < CFG.mantleMinDrop) return false;

    const target = new THREE.Vector3(
      pc.pos.x + fwd.x * (pc.radius + 0.45),
      ledge.top + 0.02,
      pc.pos.z + fwd.z * (pc.radius + 0.45)
    );
    // Require standing room on the ledge.
    if (!pc.physics.hasHeadroom(target, pc.standHeight, pc.radius)) return false;

    this.moveFrom.copy(pc.pos);
    this.moveTo.copy(target);
    this.moveLift = 0.18;
    this.moveDur = CFG.mantleTime;
    this.moveTimer = 0;
    pc.setMode(PlayerMode.Mantle);
    pc.cam.land(0.04);
    pc.sound.vault();
    return true;
  }

  updateMantle(dt: number) {
    const pc = this.pc;
    this.moveTimer += dt;
    const e = Math.min(1, this.moveTimer / this.moveDur);
    const s = e * e * (3 - 2 * e);
    pc.pos.x = THREE.MathUtils.lerp(this.moveFrom.x, this.moveTo.x, s);
    pc.pos.z = THREE.MathUtils.lerp(this.moveFrom.z, this.moveTo.z, s);
    // Rise first, then settle.
    pc.pos.y =
      THREE.MathUtils.lerp(this.moveFrom.y, this.moveTo.y, s) +
      Math.sin(e * Math.PI) * this.moveLift;

    if (e >= 1) {
      const fwd = pc.cam.forward;
      pc.vel.set(fwd.x * 2.5, 0, fwd.z * 2.5);
      pc.setMode(PlayerMode.Ground);
    }
  }

  reset() {
    this.wallTimer = 0;
    this.reattachTimer = 0;
    this.lastWall = null;
    this.moveTimer = 0;
  }

  /** Ray-vs-AABB (XZ slab) distance to exit the far side of the box. */
  private slabExit(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    c: Collider
  ): number {
    let tExit = Infinity;
    if (Math.abs(dir.x) > 1e-5) {
      const t1 = (c.min.x - origin.x) / dir.x;
      const t2 = (c.max.x - origin.x) / dir.x;
      tExit = Math.min(tExit, Math.max(t1, t2));
    }
    if (Math.abs(dir.z) > 1e-5) {
      const t1 = (c.min.z - origin.z) / dir.z;
      const t2 = (c.max.z - origin.z) / dir.z;
      tExit = Math.min(tExit, Math.max(t1, t2));
    }
    if (!isFinite(tExit) || tExit < 0) tExit = 1.0;
    return Math.min(tExit, 3.0);
  }
}
