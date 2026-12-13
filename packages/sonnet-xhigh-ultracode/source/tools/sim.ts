/**
 * Headless simulation helpers (no browser, no DOM, no WebGL).
 *
 * Builds the real Level + PlayerController and steps the real fixed-timestep physics, so
 * mechanics and the whole route can be verified from the command line (`npm run check`).
 */
import * as THREE from 'three';
import { FIXED_DT, PLAYER } from '../src/config';
import { PlayerController } from '../src/player/PlayerController';
import type { InputSnapshot, Materials, PlayerEvent, SpawnPoint } from '../src/types';
import { Checkpoints } from '../src/world/Checkpoints';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { buildLevel, type Level } from '../src/world/Level';

/** Level construction needs a material per kind but never renders, so plain basic materials do. */
function stubMaterials(): Materials {
  return {
    get: () => new THREE.MeshBasicMaterial(),
    dispose: () => undefined,
  };
}

export interface Ctl {
  moveX?: number;
  moveY?: number;
  sprint?: boolean;
  jumpHeld?: boolean;
  slideHeld?: boolean;
  /** Edge presses (true for exactly one fixed step). */
  jump?: boolean;
  slide?: boolean;
  vault?: boolean;
  yaw?: number;
}

export interface Snapshot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  mode: string;
  grounded: boolean;
  yaw: number;
}

export class Sim {
  readonly level: Level;
  readonly world: CollisionWorld;
  readonly player: PlayerController;
  readonly checkpoints: Checkpoints;
  time = 0;
  /** Every event produced since the last clearEvents(). */
  readonly events: PlayerEvent[] = [];

  constructor(level?: Level, world?: CollisionWorld) {
    this.level = level ?? buildLevel(stubMaterials());
    this.world = world ?? this.level.world;
    this.player = new PlayerController(this.world);
    this.checkpoints = new Checkpoints(this.level.start, this.level.checkpoints, this.level.hints);
  }

  respawn(spawn: SpawnPoint): void {
    this.player.respawn(spawn);
    this.player.events.length = 0;
  }

  /** Advance one fixed step with the given controls. */
  step(c: Ctl): Snapshot {
    if (c.yaw !== undefined) this.player.yaw = c.yaw;
    const snap: InputSnapshot = {
      moveX: c.moveX ?? 0,
      moveY: c.moveY ?? 0,
      sprint: c.sprint ?? false,
      jumpHeld: c.jumpHeld ?? false,
      slideHeld: c.slideHeld ?? false,
      jumpPressed: c.jump ?? false,
      slidePressed: c.slide ?? false,
      vaultPressed: c.vault ?? false,
    };
    this.player.fixedUpdate(FIXED_DT, snap);
    this.time += FIXED_DT;
    const p = this.player.position;
    this.checkpoints.update(p.x, p.y, p.z);
    if (this.player.events.length) {
      this.events.push(...this.player.events);
      this.player.events.length = 0;
    }
    return this.snapshot();
  }

  snapshot(): Snapshot {
    const p = this.player.phys;
    return {
      x: p.pos.x,
      y: p.pos.y,
      z: p.pos.z,
      vx: p.vel.x,
      vy: p.vel.y,
      vz: p.vel.z,
      speed: Math.hypot(p.vel.x, p.vel.z),
      mode: this.player.mode,
      grounded: p.grounded,
      yaw: this.player.yaw,
    };
  }

  inFinish(): boolean {
    const f = this.level.finish;
    const p = this.player.position;
    return p.x >= f.minX && p.x <= f.maxX && p.y >= f.minY && p.y <= f.maxY && p.z >= f.minZ && p.z <= f.maxZ;
  }

  /** The same kill-plane rule the game uses. */
  fellOff(): boolean {
    const killY = Math.max(this.level.lowestRoofY - PLAYER.killBelowRoute, this.checkpoints.spawn.position[1] - 24);
    return this.player.position.y < killY;
  }
}

/** Yaw that makes the player face from (x,z) towards (tx,tz) (yaw 0 faces -Z, +yaw turns left). */
export function yawTo(x: number, z: number, tx: number, tz: number): number {
  return Math.atan2(-(tx - x), -(tz - z));
}

/** A flat, wide test floor with its top at y = 0 (for isolated mechanic checks). */
export function flatWorld(): CollisionWorld {
  const w = new CollisionWorld();
  w.add({ minX: -400, maxX: 400, minY: -50, maxY: 0, minZ: -400, maxZ: 400 });
  return w;
}

/** Minimal Level shell around a custom CollisionWorld (mechanic tests). */
export function bareLevel(world: CollisionWorld): Level {
  return {
    group: new THREE.Group(),
    world,
    start: { position: [0, 0, 0], yaw: 0 },
    checkpoints: [],
    finish: { minX: 1e9, maxX: 1e9, minY: 1e9, maxY: 1e9, minZ: 1e9, maxZ: 1e9 },
    finishCenter: [0, 0, 0],
    hints: [],
    buildings: [],
    route: [],
    progressAt: () => 0,
    lowestRoofY: -1000,
    triangleCount: 0,
    dispose: () => undefined,
  };
}
