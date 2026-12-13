import * as THREE from 'three';
import { damp } from '../core/MathUtils.ts';
import type { Level } from './Level.ts';

/**
 * ROOFTOP FLOW - checkpoints.
 *
 * A checkpoint is a pair of red pylons the player runs between, backed by an
 * axis aligned trigger volume that spans the whole width of the route and is
 * tall enough that a jumping (or wall-running) player still passes through it.
 *
 * `Level` owns the geometry; this file owns the state machine and the
 * reached/pending animation.
 */

export interface CheckpointDef {
  index: number;
  /** Shown in the HUD toast, e.g. "SECTION 2 - ROOFTOP JUMPS". */
  name: string;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  /** yaw 0 = looking down +X, which is always "down the route". */
  spawnYaw: number;
  /** Axis aligned trigger volume, world space. */
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/**
 * The animatable parts of one checkpoint gate. `Level` builds these (each with
 * its own cloned emissive material so the gates can glow independently) and
 * `CheckpointSystem` drives them.
 */
export interface CheckpointVisual {
  index: number;
  /** Cloned from `MaterialLibrary.redEmissive` - safe to animate per gate. */
  material: THREE.MeshStandardMaterial;
  /** The two upright pylons. */
  pylons: THREE.Mesh[];
  /** Rest height of the pylon centres. */
  pylonBaseY: number;
  /** Horizontal bar linking the pylon tops (animated by Level.update). */
  bar: THREE.Mesh;
  barBaseY: number;
}

/** Emissive intensity of a gate that has already been collected. */
const REACHED_GLOW = 1.3;

export class CheckpointSystem {
  private readonly level: Level;
  /** `reached[i]` is true once the player has passed gate `i`. */
  private readonly reached: boolean[];
  private index = 0;
  private time = 0;

  constructor(level: Level) {
    this.level = level;
    // Gate 0 is the start line: the player begins standing in it.
    this.reached = level.checkpoints.map((_c, i) => i === 0);
  }

  /** Index of the most recently reached checkpoint. */
  get current(): number {
    return this.index;
  }

  reset(): void {
    this.index = 0;
    for (let i = 0; i < this.reached.length; i++) this.reached[i] = i === 0;
    this.time = 0;
    // Snap the glow back so a restart reads instantly.
    const vis = this.level.checkpointVisuals;
    for (let i = 0; i < vis.length; i++) {
      vis[i].material.emissiveIntensity = i === 0 ? REACHED_GLOW : 0.5;
    }
  }

  /**
   * Tests the player's feet position against every gate ahead of the current
   * one. Scanning from the far end first means that if the player somehow
   * clips through two gates in a single step we still credit the furthest.
   *
   * Returns the newly reached checkpoint index, or -1.
   */
  test(x: number, y: number, z: number): number {
    const cps = this.level.checkpoints;
    for (let i = cps.length - 1; i > this.index; i--) {
      const c = cps[i];
      if (
        x >= c.minX &&
        x <= c.maxX &&
        y >= c.minY &&
        y <= c.maxY &&
        z >= c.minZ &&
        z <= c.maxZ
      ) {
        this.index = i;
        // Anything behind the gate we just took counts as passed as well.
        for (let k = 0; k <= i; k++) this.reached[k] = true;
        return i;
      }
    }
    return -1;
  }

  /** True when the player is inside the finish volume. */
  testFinish(x: number, y: number, z: number): boolean {
    const f = this.level.finish;
    return (
      x >= f.minX &&
      x <= f.maxX &&
      y >= f.minY &&
      y <= f.maxY &&
      z >= f.minZ &&
      z <= f.maxZ
    );
  }

  /**
   * Animates the pylons. Pending gates breathe (they are the thing you are
   * running towards); collected gates settle to a steady, slightly brighter
   * glow and stop moving, so a glance tells you how far you have come.
   */
  update(dt: number): void {
    this.time += dt;
    const vis = this.level.checkpointVisuals;
    for (let i = 0; i < vis.length; i++) {
      const v = vis[i];
      if (this.reached[i]) {
        v.material.emissiveIntensity = damp(
          v.material.emissiveIntensity,
          REACHED_GLOW,
          7.0,
          dt,
        );
        for (let p = 0; p < v.pylons.length; p++) {
          v.pylons[p].position.y = damp(v.pylons[p].position.y, v.pylonBaseY, 7.0, dt);
        }
      } else {
        // 0..1 pulse, offset per gate so a row of them does not strobe in sync.
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.1 + i * 0.85);
        v.material.emissiveIntensity = 0.3 + 0.85 * pulse;
        const lift = 0.075 * Math.sin(this.time * 1.9 + i * 0.85);
        for (let p = 0; p < v.pylons.length; p++) {
          v.pylons[p].position.y = v.pylonBaseY + lift;
        }
      }
    }
  }
}
