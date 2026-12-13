import { CollisionWorld } from "../world/CollisionWorld";
import {
  PlayerPhysics,
  PLAYER_HALF_WIDTH,
  WALK_SPEED,
} from "./PlayerPhysics";
import { V3, copy, v3 } from "../util/vec";
import { clamp, smoothstep } from "../util/math";

/**
 * Scripted parkour moves: vaulting over low obstacles (E) and pulling
 * yourself up onto a ledge you almost missed. Both run as short scripted
 * animations that temporarily take over the player's position so they can
 * never be broken by edge-case collisions.
 */

export const VAULT_MAX_HEIGHT = 1.25; // obstacle top above feet
export const VAULT_REACH = 1.6; // how far ahead we look for a vault
export const VAULT_DURATION = 0.34;
export const LEDGE_REACH = 1.4; // how high a ledge can be grabbed
export const MANTLE_DURATION = 0.5;

export interface ScriptedMove {
  kind: "vault" | "mantle";
  t: number;
  duration: number;
  start: V3; // feet position at start
  apex: V3; // feet position at apex (vault only)
  end: V3; // feet position at end
  entrySpeed: number;
}

export interface ParkourEvent {
  type: "vaultStart" | "vaultEnd" | "mantleStart" | "mantleEnd";
}

export interface VaultCandidate {
  end: V3;
  apexY: number;
  dirX: number;
  dirZ: number;
  entrySpeed: number;
}

export class ParkourSystem {
  move: ScriptedMove | null = null;

  get active(): boolean {
    return this.move !== null;
  }

  /** Find a vaultable low obstacle dead ahead. Returns null when none. */
  findVault(
    p: PlayerPhysics,
    world: CollisionWorld,
    dirX: number,
    dirZ: number,
  ): VaultCandidate | null {
    if (p.scripted || p.onGround === false) return null;
    const dir = v3(dirX, 0, dirZ);
    const dl = Math.hypot(dir.x, dir.z);
    if (dl < 0.01) return null;
    dir.x /= dl;
    dir.z /= dl;

    for (let d = 0.45; d <= VAULT_REACH; d += 0.1) {
      const tx = p.pos.x + dir.x * d;
      const tz = p.pos.z + dir.z * d;

      // Footsweep + chest probes.
      const low = world.probePoint(v3(tx, p.pos.y + 0.22, tz));
      const high = world.probePoint(v3(tx, p.pos.y + 0.85, tz));
      const obst = low ?? high;
      if (!obst) continue;

      const relTop = obst.max.y - p.pos.y;
      if (relTop > VAULT_MAX_HEIGHT) {
        // Too tall to vault (a slide gap or a real wall).
        return null;
      }

      // One solid low block: exit through its far face, then verify a landing.
      let tOut = Infinity;
      if (Math.abs(dir.x) > 0.05) {
        const face = dir.x > 0 ? obst.max.x : obst.min.x;
        tOut = Math.min(tOut, (face - tx) / dir.x);
      }
      if (Math.abs(dir.z) > 0.05) {
        const face = dir.z > 0 ? obst.max.z : obst.min.z;
        tOut = Math.min(tOut, (face - tz) / dir.z);
      }
      if (!Number.isFinite(tOut)) continue;
      const landX = tx + dir.x * (tOut + PLAYER_HALF_WIDTH + 0.55);
      const landZ = tz + dir.z * (tOut + PLAYER_HALF_WIDTH + 0.55);
      const landing = findFloor(world, v3(landX, obst.max.y + 0.3, landZ), 1.6);
      if (!landing) continue;
      if (landing.y - p.pos.y > 1.35) continue; // would drop too far on the far side

      // Headroom across the vault arc (player crouches to ~1.05 during it).
      const apexY = Math.max(obst.max.y, p.pos.y + 0.55) + 0.22;
      const midX = (p.pos.x + landX) / 2;
      const midZ = (p.pos.z + landZ) / 2;
      const hw = PLAYER_HALF_WIDTH;
      const blocked = world.overlapsBox(
        v3(midX - hw, apexY, midZ - hw),
        v3(midX + hw, apexY + 1.15, midZ + hw),
      );
      if (blocked) return null;

      return {
        end: v3(landX, landing.y, landZ),
        apexY,
        dirX: dir.x,
        dirZ: dir.z,
        entrySpeed: Math.max(p.hSpeed, WALK_SPEED),
      };
    }
    return null;
  }

  /** Detect a grabbable ledge in front of a falling player. */
  detectLedge(
    p: PlayerPhysics,
    world: CollisionWorld,
  ): { normal: V3; top: number; dirX: number; dirZ: number } | null {
    if (p.scripted || p.onGround || p.vel.y > -1.5) return null;
    if (p.wallRunCooldown > 0.35) return null; // just left a wall-run
    const dir = p.hSpeed > 0.5 ? p.hDir : v3(0, 0, 1);
    const hw = PLAYER_HALF_WIDTH;

    // Point probes just past the body's leading edge, at two heights.
    const mk = (y: number): V3 =>
      v3(p.pos.x + dir.x * (hw + 0.06), y, p.pos.z + dir.z * (hw + 0.06));
    const probeLow = mk(p.pos.y + 0.42);
    const probeHigh = mk(p.pos.y + 0.95);
    const wall =
      world.probePoint(probeLow, 0.05) ??
      world.probePoint(probeHigh, 0.05);
    if (!wall) return null;

    const top = wall.max.y;
    const reach = top - p.pos.y;
    if (reach < 0.05 || reach > LEDGE_REACH) return null;

    // Pull direction: nearest *vertical* face (face → probe), i.e. into the
    // platform, so the mantle slides the player onto the roof surface.
    const n = nearestVerticalFace(wall, probeLow);
    if (!n) return null;

    const end = v3(p.pos.x + n.x * 0.75, top, p.pos.z + n.z * 0.75);
    if (world.overlapsBox(v3(end.x - hw, end.y, end.z - hw), v3(end.x + hw, end.y + 2.0, end.z + hw))) {
      return null;
    }
    return { normal: n, top, dirX: n.x, dirZ: n.z };
  }

  startVault(p: PlayerPhysics, c: VaultCandidate): void {
    const start = copy(p.pos);
    this.move = {
      kind: "vault",
      t: 0,
      duration: VAULT_DURATION,
      start,
      apex: v3((start.x + c.end.x) / 2, c.apexY, (start.z + c.end.z) / 2),
      end: v3(c.end.x, c.end.y, c.end.z),
      entrySpeed: c.entrySpeed,
    };
    p.scripted = "vault";
    p.sliding = false;
    p.vel = v3();
  }

  startMantle(
    p: PlayerPhysics,
    ledge: { normal: V3; top: number; dirX: number; dirZ: number },
  ): void {
    const start = copy(p.pos);
    const end = v3(p.pos.x + ledge.dirX * 0.75, ledge.top, p.pos.z + ledge.dirZ * 0.75);
    this.move = {
      kind: "mantle",
      t: 0,
      duration: MANTLE_DURATION,
      start,
      apex: end,
      end,
      entrySpeed: Math.max(p.hSpeed, 4),
    };
    p.scripted = "mantle";
    p.vel = v3();
    p.sliding = false;
  }

  /** Advance a scripted move. Emits events when it ends. */
  tick(dt: number, p: PlayerPhysics): ParkourEvent[] {
    const events: ParkourEvent[] = [];
    const m = this.move;
    if (!m) return events;

    m.t += dt;
    const k = clamp(m.t / m.duration, 0, 1);

    if (m.kind === "vault") {
      // Arc over the obstacle: rise to apex at t=0.5, descend onto the landing.
      const rise = smoothstep(clamp(k * 2, 0, 1));
      const fall = smoothstep(clamp((k - 0.5) * 2, 0, 1));
      p.pos.y = m.start.y + (m.apex.y - m.start.y) * rise + (m.end.y - m.apex.y) * fall;
      const hk = smoothstep(k);
      p.pos.x = m.start.x + (m.end.x - m.start.x) * hk;
      p.pos.z = m.start.z + (m.end.z - m.start.z) * hk;
    } else {
      // Mantle: rise up the wall, then pull forward onto the ledge.
      p.pos.y = m.start.y + (m.end.y - m.start.y) * smoothstep(clamp(k * 1.6, 0, 1));
      const fwd = smoothstep(clamp((k - 0.45) * 1.8, 0, 1));
      p.pos.x = m.start.x + (m.end.x - m.start.x) * fwd;
      p.pos.z = m.start.z + (m.end.z - m.start.z) * fwd;
    }

    if (k >= 1) {
      p.pos = copy(m.end);
      p.scripted = null;
      this.move = null;
      events.push({ type: m.kind === "vault" ? "vaultEnd" : "mantleEnd" });
      // Carry momentum out of a vault along the original direction.
      if (m.kind === "vault") {
        const dl = Math.hypot(m.end.x - m.start.x, m.end.z - m.start.z) || 1;
        const dx = (m.end.x - m.start.x) / dl;
        const dz = (m.end.z - m.start.z) / dl;
        const sp = m.entrySpeed * 0.96;
        p.vel = v3(dx * sp, 0, dz * sp);
        p.airMaxSpeed = Math.max(sp, WALK_SPEED);
        p.onGround = true;
      } else {
        p.vel = v3();
        p.onGround = true;
      }
    }
    return events;
  }
}

/** Ground top directly below a point, no deeper than maxDrop. */
function findFloor(world: CollisionWorld, from: V3, maxDrop: number): V3 | null {
  for (let y = from.y; y >= from.y - maxDrop - 0.05; y -= 0.05) {
    const c = world.probePoint(v3(from.x, y, from.z), 0.02);
    if (c) return v3(from.x, c.max.y, from.z);
  }
  return null;
}

/** Direction from the nearest vertical face toward an (interior) probe point. */
function nearestVerticalFace(c: { min: V3; max: V3 }, p: V3): V3 | null {
  const candidates: Array<{ d: number; n: V3 }> = [
    { d: Math.abs(p.x - c.min.x), n: v3(1, 0, 0) },
    { d: Math.abs(c.max.x - p.x), n: v3(-1, 0, 0) },
    { d: Math.abs(p.z - c.min.z), n: v3(0, 0, 1) },
    { d: Math.abs(c.max.z - p.z), n: v3(0, 0, -1) },
  ];
  let best: { d: number; n: V3 } | null = null;
  for (const cnd of candidates) {
    if (!best || cnd.d < best.d) best = cnd;
  }
  return best ? best.n : null;
}
