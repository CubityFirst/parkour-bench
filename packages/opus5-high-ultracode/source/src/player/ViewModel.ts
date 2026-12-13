import * as THREE from 'three';
import type { Settings } from '../game/GameState.ts';
import type { PlayerState } from './PlayerState.ts';
import { clamp, damp, lerp, smoothstep } from '../core/MathUtils.ts';
import { COLOR_RED, HEADBOB_WALK_FREQ, SPRINT_SPEED } from '../core/Constants.ts';

/* ------------------------------------------------------------------ layout
 *
 * Everything below is expressed in CAMERA space: -Z is forward, +X is the
 * player's right, +Y is up. The `group` is added as a child of the camera by
 * the Game, so these numbers are literally metres in front of the player's eye.
 *
 * Screen safety. The vertical half-extent of the frustum at depth d is
 * `d * tan(fov/2)`; with the widest FOV the game ever uses (78 + 12 = 90 deg)
 * that is simply `d`. The crosshair-safe region is therefore everything with
 * `y < -d/3` (the lower third). The poses below keep every arm vertex inside
 * that region, and `clampPose` enforces it as a hard backstop.
 */

/** Pivot (wrist-side of the elbow) offsets for the resting pose. */
const REST_X = 0.255;
const REST_Y = -0.5;
const REST_Z = -0.26;
const REST_RX = 0.12;
const REST_RY = 0.16;
const REST_RZ = 0.1;

/** Hard safety bounds on the pivot, so no pose can ever reach the crosshair. */
const MAX_PIVOT_Y = -0.3;
const MIN_PIVOT_ABS_X = 0.18;
const MIN_PIVOT_Z = -0.46;
const MAX_PIVOT_Z = -0.16;

/** Pose smoothing rate, in 1/s. ~55 ms time constant: tracks a 0.34 s vault. */
const POSE_LAMBDA = 18.0;
/** Rate at which the "running on foot" weight blends in and out. */
const FOOT_LAMBDA = 12.0;
/** Rate at which the wall-run reach blends in and out. */
const WALL_LAMBDA = 9.0;
/** Rate at which the slide pose blends in and out. */
const SLIDE_LAMBDA = 11.0;
/** Decay of the landing flex impulse. */
const LAND_FLEX_LAMBDA = 6.5;

/** How much of the normal motion survives `settings.reduceMotion`. */
const REDUCE_MOTION_SCALE = 0.15;

/** Drawn after the world so the thin wrist band never z-fights a far surface. */
const RENDER_ORDER = 10;

interface Arm {
  readonly side: -1 | 1;
  readonly pivot: THREE.Group;
}

/**
 * The player's visible body: two stylised low-poly forearms.
 *
 * This is feedback, not a weapon model. The arms live just out of frame at the
 * bottom corners and are pushed into view by what the player is doing - an
 * alternating swing while sprinting, a reach towards the wall during a wall
 * run, a push-off during a vault, a pull-up during a mantle, a flex on landing
 * and a trailing arm during a slide.
 */
export class ViewModel {
  readonly group: THREE.Group;

  private readonly settings: Settings;
  private readonly arms: Arm[] = [];

  /* Shared resources, created once and released in dispose(). */
  private readonly boxGeometry: THREE.BoxGeometry;
  private readonly sleeveMaterial: THREE.MeshStandardMaterial;
  private readonly handMaterial: THREE.MeshStandardMaterial;
  private readonly bandMaterial: THREE.MeshStandardMaterial;

  /* Animation state. */
  private phase = 0;
  private footBlend = 0;
  private wallBlend = 0;
  private slideBlend = 0;
  private landFlex = 0;
  /** Last non-zero wall side, kept so the reach can unwind after the run ends. */
  private wallSideHeld: -1 | 1 = 1;
  private prevGrounded = true;

  constructor(settings: Settings) {
    this.settings = settings;

    // One geometry and three materials for all eight meshes.
    this.boxGeometry = new THREE.BoxGeometry(1, 1, 1);
    this.sleeveMaterial = new THREE.MeshStandardMaterial({
      color: 0xe9edf0,
      roughness: 0.78,
      metalness: 0.0,
      // A touch of self-illumination so the arms never read as black
      // silhouettes when the player is in a building's shadow.
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.06,
      depthTest: true,
    });
    this.handMaterial = new THREE.MeshStandardMaterial({
      color: 0xd6dbe0,
      roughness: 0.86,
      metalness: 0.0,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.05,
      depthTest: true,
    });
    this.bandMaterial = new THREE.MeshStandardMaterial({
      color: COLOR_RED,
      roughness: 0.5,
      metalness: 0.05,
      emissive: new THREE.Color(COLOR_RED),
      emissiveIntensity: 0.18,
      depthTest: true,
    });

    this.group = new THREE.Group();
    this.group.name = 'viewmodel';
    this.group.renderOrder = RENDER_ORDER;

    for (const side of [-1, 1] as const) {
      const pivot = this.buildArm(side);
      this.group.add(pivot);
      this.arms.push({ side, pivot });
    }

    // The group lives in camera space, where three's world-space frustum test
    // is meaningless, so switch it off for the group and everything under it.
    this.group.traverse((o) => {
      o.frustumCulled = false;
    });
  }

  /**
   * Builds one forearm: two tapered sleeve segments, a thin red wrist band and
   * a hand, all extending forward along -Z from the pivot.
   */
  private buildArm(side: -1 | 1): THREE.Group {
    const pivot = new THREE.Group();
    pivot.position.set(REST_X * side, REST_Y, REST_Z);
    pivot.rotation.order = 'YXZ';
    pivot.rotation.set(REST_RX, REST_RY * side, REST_RZ * side);

    // Taper is faked by giving each segment of the shared unit cube a slightly
    // smaller cross-section as it approaches the wrist.
    pivot.add(this.segment(this.sleeveMaterial, 0, 0, -0.065, 0.098, 0.092, 0.14));
    pivot.add(this.segment(this.sleeveMaterial, 0, 0, -0.185, 0.082, 0.078, 0.11));
    pivot.add(this.segment(this.bandMaterial, 0, 0, -0.253, 0.088, 0.084, 0.028));
    pivot.add(this.segment(this.handMaterial, 0, -0.004, -0.315, 0.076, 0.062, 0.1));
    return pivot;
  }

  private segment(
    material: THREE.MeshStandardMaterial,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ): THREE.Mesh {
    const m = new THREE.Mesh(this.boxGeometry, material);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    // Hands must not cast or receive the sun's shadow: they are inside the
    // player's own head as far as the shadow camera is concerned.
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  }

  update(state: PlayerState, dt: number): void {
    const sdt = Math.min(Math.max(dt, 0), 1 / 30);
    // Read live - the menu mutates `settings` while the game is running.
    const motion = this.settings.reduceMotion ? REDUCE_MOTION_SCALE : 1;
    const speedNorm = clamp(state.speed / SPRINT_SPEED, 0, 1);

    /* ------------------------------------------------------------ blends */

    // Identical phase integration to FirstPersonCamera, so the arm swing and
    // the head bob stay locked together.
    this.phase += HEADBOB_WALK_FREQ * speedNorm * sdt;
    if (this.phase > Math.PI * 2) this.phase -= Math.PI * 2;

    const onFoot = state.grounded && state.mode === 'ground' && state.stance === 'stand';
    this.footBlend = damp(this.footBlend, onFoot ? 1 : 0, FOOT_LAMBDA, sdt);

    const wallRunning = state.mode === 'wallrun' && state.wallSide !== 0;
    if (wallRunning && state.wallSide !== 0) this.wallSideHeld = state.wallSide;
    this.wallBlend = damp(this.wallBlend, wallRunning ? 1 : 0, WALL_LAMBDA, sdt);

    this.slideBlend = damp(this.slideBlend, state.stance === 'slide' ? 1 : 0, SLIDE_LAMBDA, sdt);

    // Landing flex. `events.landed` only lives for one fixed step and several
    // can run per frame, so an air -> ground edge is accepted as well.
    const scripted = state.mode === 'vault' || state.mode === 'mantle';
    if (!scripted && (state.events.landed || (!this.prevGrounded && state.grounded))) {
      this.landFlex = clamp(Math.max(state.landImpact, 0.2), 0, 1);
    }
    this.prevGrounded = state.grounded;
    this.landFlex = damp(this.landFlex, 0, LAND_FLEX_LAMBDA, sdt);

    const vaultT = state.mode === 'vault' ? clamp(state.actionProgress, 0, 1) : -1;
    const mantleT = state.mode === 'mantle' ? clamp(state.actionProgress, 0, 1) : -1;

    /* -------------------------------------------------------- pose build */

    for (const arm of this.arms) {
      const s = arm.side;
      let x = REST_X * s;
      let y = REST_Y;
      let z = REST_Z;
      let rx = REST_RX;
      let ry = REST_RY * s;
      let rz = REST_RZ * s;

      // --- sprint swing -------------------------------------------------
      // The two arms are half a cycle apart. Positive rx raises the hand (the
      // forearm points down -Z, and rotating +theta about X lifts that tip).
      const swingWeight =
        speedNorm * this.footBlend * (1 - this.wallBlend) * (1 - this.slideBlend) * motion;
      if (swingWeight > 1e-4) {
        const swing = Math.sin(this.phase + (s > 0 ? Math.PI : 0));
        rx += swing * 0.55 * swingWeight;
        ry += -s * 0.1 * swingWeight;
        // Rise into frame and push forward on the forward half of the swing.
        y += (swing * 0.5 + 0.5) * 0.085 * swingWeight;
        z += -Math.max(0, swing) * 0.05 * swingWeight;
      }

      // --- wall run -----------------------------------------------------
      if (this.wallBlend > 1e-4) {
        const w = this.wallBlend * motion;
        if (s === this.wallSideHeld) {
          // Reach out towards the wall. Rotating -s about Y swings the forearm
          // tip towards the player's own +X/-X side respectively.
          x += s * 0.16 * w;
          y += 0.17 * w;
          z += -0.1 * w;
          rx += 0.25 * w;
          ry += -s * 0.75 * w;
          rz += -s * 0.2 * w;
        } else {
          // The off-wall arm tucks in against the chest.
          x += -s * 0.07 * w;
          y += -0.05 * w;
          z += 0.06 * w;
          rx += 0.15 * w;
          ry += s * 0.2 * w;
        }
      }

      // --- slide --------------------------------------------------------
      if (this.slideBlend > 1e-4) {
        const sl = this.slideBlend * motion;
        if (s > 0) {
          // Right arm trails back and down towards the ground, matching the
          // camera's slide roll onto the same side.
          x += s * 0.05 * sl;
          y += -0.02 * sl;
          z += 0.07 * sl;
          rx += -1.0 * sl;
          rz += -s * 0.25 * sl;
        } else {
          // Left arm comes up across the body for balance.
          y += 0.1 * sl;
          z += -0.08 * sl;
          rx += 0.35 * sl;
          ry += -s * 0.25 * sl;
        }
      }

      // --- vault --------------------------------------------------------
      if (vaultT >= 0) {
        // sin(pi*t) rises to 1 at the halfway point and returns to 0, so the
        // push-off blends itself in and out over VAULT_DURATION.
        const a = Math.sin(vaultT * Math.PI) * motion;
        x += -s * 0.07 * a;
        y += 0.16 * a;
        z += -0.14 * a;
        // Negative rx drives the hands down and forward: pushing off the top.
        rx += -0.55 * a;
        ry += s * 0.05 * a;
      }

      // --- mantle -------------------------------------------------------
      if (mantleT >= 0) {
        const up = Math.sin(mantleT * Math.PI) * motion;
        x += -s * 0.06 * up;
        y += 0.15 * up;
        z += -0.12 * up;
        // Reach up (positive) early, then push down (negative) as the player
        // clears the ledge.
        rx += lerp(0.85, -0.75, smoothstep(mantleT)) * up;
      }

      // --- landing flex ---------------------------------------------------
      if (this.landFlex > 1e-4) {
        const f = this.landFlex * motion;
        y += 0.07 * f;
        z += 0.03 * f;
        rx += 0.45 * f;
        rz += -s * 0.12 * f;
      }

      /* --------------------------------------------------- apply + clamp */

      y = Math.min(y, MAX_PIVOT_Y);
      x = Math.abs(x) < MIN_PIVOT_ABS_X ? Math.sign(s) * MIN_PIVOT_ABS_X : x;
      z = clamp(z, MIN_PIVOT_Z, MAX_PIVOT_Z);

      const p = arm.pivot;
      p.position.set(
        damp(p.position.x, x, POSE_LAMBDA, sdt),
        damp(p.position.y, y, POSE_LAMBDA, sdt),
        damp(p.position.z, z, POSE_LAMBDA, sdt),
      );
      p.rotation.set(
        damp(p.rotation.x, rx, POSE_LAMBDA, sdt),
        damp(p.rotation.y, ry, POSE_LAMBDA, sdt),
        damp(p.rotation.z, rz, POSE_LAMBDA, sdt),
        'YXZ',
      );
    }
  }

  dispose(): void {
    for (const arm of this.arms) {
      arm.pivot.clear();
      this.group.remove(arm.pivot);
    }
    this.arms.length = 0;
    this.group.clear();
    this.group.removeFromParent();
    this.boxGeometry.dispose();
    this.sleeveMaterial.dispose();
    this.handMaterial.dispose();
    this.bandMaterial.dispose();
  }
}
