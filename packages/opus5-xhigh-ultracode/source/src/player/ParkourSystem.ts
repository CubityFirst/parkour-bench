import { Vector3 } from 'three';
import { boxNormalTowards, CollisionWorld, SURF, type CollisionBox } from '../world/CollisionWorld';
import { CFG } from './PlayerConfig';
import { PlayerPhysics } from './PlayerPhysics';
import type { InputState, PlayerState } from './PlayerState';

const EPS = 1e-4;

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

interface VaultTarget {
  end: Vector3;
  lift: number;
  dir: Vector3;
}

/**
 * ParkourSystem holds every "special" movement state: sliding, wall running,
 * vaulting and ledge recovery. It is deliberately separate from PlayerPhysics
 * so the plain locomotion stays easy to reason about.
 *
 * Design rule used throughout: a parkour move is only ever started when its
 * destination has already been proven safe (free standing space, supported
 * ground). That is what keeps the moves from clipping the player into geometry.
 */
export class ParkourSystem {
  private scratch: CollisionBox[] = [];
  private tmpNormal = { x: 0, y: 0, z: 0 };
  private fwd = new Vector3();
  private right = new Vector3();
  private tmpVec = new Vector3();

  constructor(
    private readonly world: CollisionWorld,
    private readonly physics: PlayerPhysics,
  ) {}

  /** Camera-relative basis vectors on the horizontal plane. */
  private basis(yaw: number): void {
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    this.fwd.set(-sin, 0, -cos);
    this.right.set(cos, 0, -sin);
  }

  // =====================================================================
  // Called before locomotion: crouch/slide transitions and manual vaulting
  // =====================================================================
  preMove(state: PlayerState, input: InputState, dt: number): void {
    if (state.isAction || state.mode === 'wallrun') return;

    const speed = PlayerPhysics.speedXZ(state);

    // ---- start a slide -------------------------------------------------
    if (
      state.mode !== 'slide' &&
      state.slideBuffered > 0 &&
      state.grounded &&
      state.slideCooldown <= 0 &&
      speed >= CFG.slideEnterSpeed
    ) {
      state.slideBuffered = 0;
      this.startSlide(state, input, speed);
    } else if (state.mode !== 'slide' && input.slideHeld && state.grounded && state.height > CFG.crouchHeight) {
      // Holding crouch below slide speed simply crouches.
      state.height = CFG.crouchHeight;
    }

    // ---- stand back up when there is headroom --------------------------
    if (state.mode !== 'slide' && state.height < CFG.standHeight && !input.slideHeld) {
      if (!this.physics.blocked(state.pos.x, state.pos.y, state.pos.z, CFG.standHeight)) {
        state.height = CFG.standHeight;
      }
    }

    // ---- vault ---------------------------------------------------------
    const wantsVault =
      input.vaultPressed ||
      (state.grounded && speed >= CFG.vaultAutoSpeed && input.forward > 0.3 && state.slideCooldown <= 0);
    if (wantsVault && state.mode !== 'slide' && (state.grounded || state.coyote > 0)) {
      if (this.tryVault(state, input, speed)) return;
    }

    if (state.mode === 'slide') this.updateSlide(state, input, dt);
  }

  // ------------------------------------------------------------- sliding
  private startSlide(state: PlayerState, input: InputState, speed: number): void {
    state.mode = 'slide';
    state.slideTime = 0;
    state.height = CFG.crouchHeight;

    // Keep the direction we were already travelling, boosted to the slide
    // speed. Sliding is the main way to buy momentum, so it never slows you.
    let dx = state.vel.x;
    let dz = state.vel.z;
    if (speed < 0.5) {
      const dir = this.physics.computeWishDir(input);
      dx = dir.x;
      dz = dir.z;
    }
    const len = Math.hypot(dx, dz) || 1;
    const target = Math.max(speed, CFG.slideBoost);
    state.vel.x = (dx / len) * target;
    state.vel.z = (dz / len) * target;
    state.airSpeedCap = Math.max(state.airSpeedCap, target);
    state.emit('slideStart', target);
  }

  updateSlide(state: PlayerState, input: InputState, dt: number): void {
    state.slideTime += dt;
    let speed = PlayerPhysics.speedXZ(state);

    if (state.grounded) {
      speed = Math.max(0, speed - CFG.slideFriction * dt);
      const len = PlayerPhysics.speedXZ(state) || 1;
      state.vel.x = (state.vel.x / len) * speed;
      state.vel.z = (state.vel.z / len) * speed;

      // A little steering so slides can be aimed, without turning on the spot.
      const dir = this.physics.computeWishDir(input);
      if (dir.lengthSq() > 1e-6 && speed > 0.1) {
        state.vel.x += dir.x * CFG.slideSteer * dt;
        state.vel.z += dir.z * CFG.slideSteer * dt;
        const after = PlayerPhysics.speedXZ(state);
        if (after > speed) {
          state.vel.x *= speed / after;
          state.vel.z *= speed / after;
        }
      }
    }

    const wantsOut =
      state.slideTime > CFG.slideMaxTime || speed < CFG.slideMinSpeed || (!input.slideHeld && state.slideTime > 0.18);
    if (wantsOut || state.jumpBuffered > 0) {
      this.endSlide(state, input);
    }
  }

  endSlide(state: PlayerState, input: InputState): void {
    if (state.mode !== 'slide') return;
    // Leaving a slide under a low ceiling simply leaves the player crouched -
    // they keep crouch-walking and stand up by themselves once there is room.
    const canStand = !this.physics.blocked(state.pos.x, state.pos.y, state.pos.z, CFG.standHeight);
    if (canStand && !input.slideHeld) state.height = CFG.standHeight;
    state.mode = state.grounded ? 'ground' : 'air';
    state.slideCooldown = CFG.slideCooldown;
    state.emit('slideEnd', PlayerPhysics.speedXZ(state));
  }

  // =====================================================================
  // Called after the body has moved: wall-run attach and ledge recovery
  // =====================================================================
  postMove(state: PlayerState, input: InputState, _dt: number): void {
    if (state.isAction) return;

    if (state.grounded) {
      state.wallChain = 0;
      state.lastWallId = -1;
    }

    if (state.mode === 'air' && !state.grounded) {
      if (this.tryWallrun(state, input)) return;
      this.tryMantle(state, input, false);
    } else if (state.grounded && state.mode === 'ground') {
      // Running into a ledge that is too tall to step onto, while holding
      // forward, pulls the player up it. Without this, a waist-to-chest high
      // ledge reads as an invisible wall.
      this.tryMantle(state, input, true);
    }
  }

  // --------------------------------------------------------- wall running
  private tryWallrun(state: PlayerState, input: InputState): boolean {
    if (state.wallCooldown > 0) return false;
    if (state.wallChain >= CFG.wallChainLimit) return false;
    if (state.vel.y > 6.5) return false;
    const speed = PlayerPhysics.speedXZ(state);
    if (speed < CFG.wallrunMinSpeed) return false;

    this.basis(input.yaw);
    const velDirX = state.vel.x / speed;
    const velDirZ = state.vel.z / speed;

    for (const side of [-1, 1] as const) {
      const wall = this.probeWall(state, side);
      if (!wall) continue;
      if (wall.id === state.lastWallId && state.wallChain > 0) continue;

      const n = this.tmpNormal;
      // Running straight at a wall is not a wall-run.
      const intoWall = -(velDirX * n.x + velDirZ * n.z);
      if (intoWall > 0.72) continue;

      // Tangent along the wall, pointing the way we are already moving.
      let tx = -n.z;
      let tz = n.x;
      if (tx * velDirX + tz * velDirZ < 0) {
        tx = -tx;
        tz = -tz;
      }
      const along = tx * velDirX + tz * velDirZ;
      if (along < 0.45) continue;

      state.mode = 'wallrun';
      state.wallTime = 0;
      state.wallChain++;
      state.lastWallId = wall.id;
      state.wallNormal.set(n.x, 0, n.z);
      state.wallTangent.set(tx, 0, tz);
      state.wallSide = side;
      // Same headroom rule as every other stand-up: never grow the collider
      // into geometry the solver would then be unable to push us out of.
      if (!this.physics.blocked(state.pos.x, state.pos.y, state.pos.z, CFG.standHeight)) {
        state.height = CFG.standHeight;
      }

      const tangentSpeed = Math.max(speed * along, CFG.wallrunSpeed);
      state.vel.x = tx * tangentSpeed;
      state.vel.z = tz * tangentSpeed;
      // Latching on neutralises the jump arc: a wall run is a flat, slightly
      // rising glide, never a launch - and catching a wall while falling
      // cancels the fall, which is what makes it a reliable crossing tool.
      state.vel.y = Math.min(Math.max(state.vel.y, 0), CFG.wallrunUpBoost);
      state.wallStall = 0;
      state.airSpeedCap = Math.max(state.airSpeedCap, tangentSpeed);
      state.emit('wallrunStart', tangentSpeed, side);
      return true;
    }
    return false;
  }

  /** Looks for a tall surface beside the player; fills `tmpNormal` on success. */
  private probeWall(state: PlayerState, side: number): CollisionBox | null {
    const reach = CFG.radius + CFG.wallProbe;
    const px = state.pos.x + this.right.x * side * reach;
    const pz = state.pos.z + this.right.z * side * reach;
    const r = CFG.radius * 0.6;
    const yLow = state.pos.y + 0.45;
    const yHigh = state.pos.y + 1.5;
    const boxes = this.world.query(px - r, yLow, pz - r, px + r, yHigh, pz + r, this.scratch);

    let best: CollisionBox | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!(b.flags & SURF.SOLID)) continue;
      // Must be tall enough to actually be a wall, not a crate.
      if (b.maxY < state.pos.y + 1.7) continue;
      if (b.minY > state.pos.y + 0.5) continue;
      boxNormalTowards(b, state.pos.x, state.pos.y + 1.0, state.pos.z, this.tmpNormal);
      if (this.tmpNormal.y !== 0) continue; // we are above it, not beside it
      const dist = Math.hypot(
        state.pos.x - Math.max(b.minX, Math.min(state.pos.x, b.maxX)),
        state.pos.z - Math.max(b.minZ, Math.min(state.pos.z, b.maxZ)),
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = b;
      }
    }
    if (best) {
      boxNormalTowards(best, state.pos.x, state.pos.y + 1.0, state.pos.z, this.tmpNormal);
      if (this.tmpNormal.y !== 0) return null;
    }
    return best;
  }

  updateWallrun(state: PlayerState, input: InputState, dt: number): void {
    state.wallTime += dt;
    this.basis(input.yaw);

    // Wall jump has priority over everything else.
    if (state.jumpBuffered > 0) {
      this.wallJump(state);
      return;
    }

    const n = state.wallNormal;
    const t = state.wallTangent;
    let speed = state.vel.x * t.x + state.vel.z * t.z;
    speed = Math.max(0, speed - CFG.wallrunDecel * dt);

    // `wallrunStick` is a speed, not an acceleration: the body is pulled onto
    // the wall within ~0.1 s and then held there by the collision pass.
    state.vel.x = t.x * speed - n.x * CFG.wallrunStick;
    state.vel.z = t.z * speed - n.z * CFG.wallrunStick;
    state.vel.y -= CFG.wallrunGravity * dt;
    if (state.vel.y < -9) state.vel.y = -9;

    // Deliberately steering away from the wall drops off it.
    const dir = this.physics.computeWishDir(input);
    const pushOff = dir.lengthSq() > 1e-6 && dir.x * n.x + dir.z * n.z > 0.65;

    const stillOnWall = this.wallStillThere(state);
    if (
      state.wallTime > CFG.wallrunMaxTime ||
      speed < CFG.wallrunMinExitSpeed ||
      !stillOnWall ||
      pushOff ||
      state.grounded ||
      state.wallStall > 0.08
    ) {
      this.detachWall(state, pushOff ? 2.2 : 0);
    }
  }

  private wallStillThere(state: PlayerState): boolean {
    const n = state.wallNormal;
    const reach = CFG.radius + CFG.wallProbe;
    const px = state.pos.x - n.x * reach;
    const pz = state.pos.z - n.z * reach;
    const r = CFG.radius * 0.95;
    const boxes = this.world.query(
      px - r,
      state.pos.y + 0.45,
      pz - r,
      px + r,
      state.pos.y + 1.5,
      pz + r,
      this.scratch,
    );
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!(b.flags & SURF.SOLID)) continue;
      if (b.maxY >= state.pos.y + 1.6) return true;
    }
    return false;
  }

  private detachWall(state: PlayerState, pushAway: number): void {
    state.mode = 'air';
    state.wallCooldown = CFG.wallCooldown;
    if (pushAway > 0) {
      state.vel.x += state.wallNormal.x * pushAway;
      state.vel.z += state.wallNormal.z * pushAway;
    }
    state.airSpeedCap = Math.max(state.airSpeedCap, PlayerPhysics.speedXZ(state));
    state.wallSide = 0;
  }

  private wallJump(state: PlayerState): void {
    const n = state.wallNormal;
    const t = state.wallTangent;
    const tangentSpeed = Math.max(state.vel.x * t.x + state.vel.z * t.z, CFG.wallrunMinExitSpeed);
    // Each consecutive wall jump without touching the ground gives less height,
    // so a corridor cannot be climbed forever.
    const decay = Math.max(0, state.wallChain - 1) * 0.7;
    state.vel.x = t.x * tangentSpeed * 0.9 + n.x * CFG.wallJumpOut;
    state.vel.z = t.z * tangentSpeed * 0.9 + n.z * CFG.wallJumpOut;
    state.vel.y = Math.max(state.vel.y, CFG.wallJumpUp - decay);
    state.mode = 'air';
    state.jumpBuffered = 0;
    state.wallCooldown = CFG.wallCooldown + 0.08;
    state.airSpeedCap = Math.max(CFG.sprintSpeed, PlayerPhysics.speedXZ(state));
    const side = state.wallSide;
    state.wallSide = 0;
    state.emit('wallJump', PlayerPhysics.speedXZ(state), side);
  }

  // ------------------------------------------------------------- vaulting
  private tryVault(state: PlayerState, input: InputState, speed: number): boolean {
    this.basis(input.yaw);
    const target = this.findVaultTarget(state, this.fwd);
    if (!target) return false;

    state.mode = 'vault';
    state.actionTime = 0;
    state.actionDuration = CFG.vaultTime;
    state.actionStart.copy(state.pos);
    state.actionEnd.copy(target.end);
    state.actionLift = target.lift;
    state.actionDir.copy(target.dir);
    state.actionExitSpeed = Math.max(speed, CFG.vaultExitSpeed);
    state.height = CFG.crouchHeight;
    state.grounded = false;
    state.emit('vault', state.actionExitSpeed);
    return true;
  }

  /**
   * Walks forward in small steps looking for a waist-high obstacle, then finds
   * the first safe standing spot on the far side (or on top of it).
   */
  private findVaultTarget(state: PlayerState, dir: Vector3): VaultTarget | null {
    const p = state.pos;
    const minTop = p.y + CFG.vaultMinHeight;
    const maxTop = p.y + CFG.vaultMaxHeight;

    let obstacle: CollisionBox | null = null;
    let hitDist = 0;
    for (let d = CFG.radius + 0.05; d <= CFG.radius + CFG.vaultReach; d += 0.15) {
      const x = p.x + dir.x * d;
      const z = p.z + dir.z * d;
      const boxes = this.world.query(x - 0.02, minTop, z - 0.02, x + 0.02, maxTop, z + 0.02, this.scratch);
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (!(b.flags & SURF.SOLID)) continue;
        // Parapets, ducts and the finish gate are explicitly not vaultable:
        // vaulting a roof-edge parapet would throw the player off the roof.
        if (b.flags & SURF.NO_MANTLE) continue;
        if (b.maxY < minTop || b.maxY > maxTop) continue;
        obstacle = b;
        hitDist = d;
        break;
      }
      if (obstacle) break;
    }
    if (!obstacle) return null;

    // How far forward does this obstacle extend? A vault is a move *over* a
    // railing-to-crate sized object; anything deeper than this is a roof or a
    // building, and sweeping across it would drive the body through the solid
    // interior (the scripted action skips collision entirely).
    const maxDepth = 2.2;
    let farDist = hitDist;
    let ranOut = true;
    for (let d = hitDist; d <= hitDist + maxDepth; d += 0.1) {
      const x = p.x + dir.x * d;
      const z = p.z + dir.z * d;
      if (x < obstacle.minX || x > obstacle.maxX || z < obstacle.minZ || z > obstacle.maxZ) {
        ranOut = false;
        break;
      }
      farDist = d;
    }
    // Still inside the box after maxDepth: too deep to vault. Let the mantle
    // system climb onto it instead of tunnelling through it.
    if (ranOut) return null;

    const topY = obstacle.maxY;
    const candidates: Array<{ dist: number; y: number }> = [];
    // Preferred: land on the ground just past the obstacle.
    candidates.push({ dist: farDist + CFG.radius + 0.25, y: NaN });
    // Fallback: land on top of it (wide obstacles, or a void on the far side).
    if (farDist - hitDist > 0.8) candidates.push({ dist: (hitDist + farDist) * 0.5, y: topY });

    for (const c of candidates) {
      const x = p.x + dir.x * c.dist;
      const z = p.z + dir.z * c.dist;
      let y = c.y;
      if (Number.isNaN(y)) {
        const support = this.world.groundBelow(x, z, CFG.radius, topY + 0.05, 3.2, this.scratch);
        if (support === -Infinity) continue;
        y = support;
      }
      if (this.physics.blocked(x, y + EPS, z, CFG.standHeight)) continue;
      return {
        end: this.tmpVec.set(x, y, z).clone(),
        lift: topY + 0.22,
        dir: dir.clone(),
      };
    }
    return null;
  }

  /** HUD helper: is there something vaultable directly in front of us? */
  canVault(state: PlayerState, yaw: number): boolean {
    if (state.isAction || state.mode === 'slide' || !state.grounded) return false;
    this.basis(yaw);
    return this.findVaultTarget(state, this.fwd) !== null;
  }

  // ------------------------------------------------------ ledge recovery
  private tryMantle(state: PlayerState, input: InputState, fromGround: boolean): boolean {
    if (fromGround) {
      if (input.forward < 0.3) return false;
    } else {
      if (state.vel.y > 1.2) return false;
      if (input.forward < 0.3 && PlayerPhysics.speedXZ(state) < 1.5) return false;
    }
    this.basis(input.yaw);

    const p = state.pos;
    // From the ground the ledge must be taller than the automatic step-up,
    // and the player must be right up against it.
    const minTop = p.y + (fromGround ? CFG.stepHeight + 0.14 : CFG.mantleMinHeight);
    const maxTop = p.y + CFG.mantleMaxHeight;
    const reach = fromGround ? 0.5 : CFG.mantleReach;
    let ledge: CollisionBox | null = null;
    let hitDist = 0;
    for (let d = CFG.radius + 0.05; d <= CFG.radius + reach; d += 0.12) {
      const x = p.x + this.fwd.x * d;
      const z = p.z + this.fwd.z * d;
      const boxes = this.world.query(x - 0.02, minTop, z - 0.02, x + 0.02, maxTop, z + 0.02, this.scratch);
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (!(b.flags & SURF.SOLID) || b.flags & SURF.NO_MANTLE) continue;
        if (b.maxY < minTop || b.maxY > maxTop) continue;
        ledge = b;
        hitDist = d;
        break;
      }
      if (ledge) break;
    }
    if (!ledge) return false;

    const dist = hitDist + CFG.radius + 0.22;
    const x = p.x + this.fwd.x * dist;
    const z = p.z + this.fwd.z * dist;
    const topY = ledge.maxY;
    // The spot we are pulling onto must really be the top of that ledge.
    const support = this.world.groundBelow(x, z, CFG.radius * 0.8, topY + 0.05, 0.6, this.scratch);
    if (support === -Infinity || Math.abs(support - topY) > 0.4) return false;
    if (this.physics.blocked(x, support + EPS, z, CFG.standHeight)) return false;

    state.mode = 'mantle';
    state.actionTime = 0;
    state.actionDuration = CFG.mantleTime;
    state.actionStart.copy(p);
    state.actionEnd.set(x, support, z);
    state.actionLift = support + 0.05;
    state.actionDir.copy(this.fwd);
    state.actionExitSpeed = Math.min(PlayerPhysics.speedXZ(state), CFG.mantleExitSpeed);
    state.height = CFG.standHeight;
    state.vel.set(0, 0, 0);
    state.emit('mantle', 1);
    return true;
  }

  // ----------------------------------------------- scripted move playback
  /** Drives a vault or mantle along its pre-validated path. */
  updateAction(state: PlayerState, dt: number): void {
    state.actionTime += dt;
    const raw = clamp01(state.actionTime / state.actionDuration);
    const a = state.actionStart;
    const b = state.actionEnd;

    if (state.mode === 'mantle') {
      // Pull up first, then step forward - reads like grabbing a ledge.
      const ey = smoothstep(clamp01(raw / 0.62));
      const exz = smoothstep(clamp01((raw - 0.28) / 0.72));
      state.pos.x = a.x + (b.x - a.x) * exz;
      state.pos.z = a.z + (b.z - a.z) * exz;
      state.pos.y = a.y + (b.y + 0.02 - a.y) * ey;
    } else {
      const e = smoothstep(raw);
      state.pos.x = a.x + (b.x - a.x) * e;
      state.pos.z = a.z + (b.z - a.z) * e;
      const base = a.y + (b.y - a.y) * e;
      const hump = Math.max(0, state.actionLift - Math.max(a.y, b.y));
      state.pos.y = base + Math.sin(Math.PI * raw) * (hump + 0.08);
    }

    if (raw >= 1) {
      state.pos.copy(b);
      const wasVault = state.mode === 'vault';
      state.mode = 'air';
      state.vel.set(state.actionDir.x * state.actionExitSpeed, 0, state.actionDir.z * state.actionExitSpeed);
      state.airSpeedCap = Math.max(CFG.sprintSpeed, state.actionExitSpeed);
      state.wallCooldown = 0;
      state.wallChain = 0;
      state.lastWallId = -1;
      if (wasVault) state.slideCooldown = Math.max(state.slideCooldown, 0.1);
      if (!this.physics.blocked(state.pos.x, state.pos.y, state.pos.z, CFG.standHeight)) {
        state.height = CFG.standHeight;
      }
    }
  }
}
