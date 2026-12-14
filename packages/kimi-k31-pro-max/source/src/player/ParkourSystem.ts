import * as THREE from 'three';
import { Collider, CollisionWorld } from '../world/CollisionWorld';
import { JUMP_SPEED, SPRINT_SPEED } from './PlayerPhysics';

export interface ParkourBody {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  radius: number;
  height: number;
  grounded: boolean;
  yaw: number;
}

type ActionKind = 'vault' | 'mantle';

interface TraversalAction {
  kind: ActionKind;
  elapsed: number;
  duration: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  arc: number;
  exitSpeed: number;
}

interface RayIntersection {
  entry: number;
  exit: number;
}

export class ParkourSystem {
  action: TraversalAction | null = null;
  wallRunning = false;
  wall: Collider | null = null;
  readonly wallNormal = new THREE.Vector3();
  readonly wallTangent = new THREE.Vector3(0, 0, -1);
  wallSide: 'left' | 'right' = 'right';
  wallTime = 0;
  wallCooldown = 0;
  vaults = 0;
  wallRuns = 0;
  private readonly usedWalls = new Set<number>();
  private readonly events: string[] = [];

  reset(): void {
    this.action = null;
    this.endWallRun();
    this.wallCooldown = 0;
    this.usedWalls.clear();
    this.vaults = 0;
    this.wallRuns = 0;
    this.events.length = 0;
  }

  resetAirWalls(): void {
    this.usedWalls.clear();
  }

  updateTimers(dt: number): void {
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
  }

  drainEvents(): string[] {
    return this.events.splice(0);
  }

  tryVault(body: ParkourBody, world: CollisionWorld): boolean {
    if (this.action || this.wallRunning) return false;
    const forward = this.forward(body.yaw);
    let best: { collider: Collider; ray: RayIntersection; distance: number } | null = null;

    for (const collider of world.colliders) {
      if (collider.kind === 'wallrun') continue;
      const rise = collider.box.max.y - body.position.y;
      if (rise < 0.35 || rise > 1.18 || collider.box.min.y > body.position.y + 0.3) continue;
      const ray = this.intersectHorizontal(body.position, forward, collider, body.radius + 0.08);
      if (!ray || ray.entry > 1.2 || ray.exit < -0.1 || ray.exit - Math.max(0, ray.entry) > 2.6) continue;
      const center = collider.box.getCenter(new THREE.Vector3());
      const distance = center.clone().sub(body.position).dot(forward);
      if (distance < -0.3) continue;
      if (!best || ray.entry < best.ray.entry) best = { collider, ray, distance };
    }

    if (!best) return false;
    const endDistance = Math.max(best.ray.exit + 0.72, 1.25);
    const end = body.position.clone().addScaledVector(forward, endDistance);
    const ground = world.groundHeight(end.x, end.z, body.position.y + 0.25, body.radius * 0.75);
    end.y = ground ?? body.position.y;
    if (!world.canOccupy(end, body.radius, body.height)) return false;

    const base = (body.position.y + end.y) * 0.5;
    this.action = {
      kind: 'vault', elapsed: 0, duration: 0.44,
      start: body.position.clone(), end,
      arc: Math.max(0.35, best.collider.box.max.y - base + 0.32),
      exitSpeed: Math.max(7.4, this.horizontalSpeed(body)),
    };
    body.velocity.set(0, 0, 0);
    body.grounded = false;
    this.vaults++;
    this.events.push('vault');
    return true;
  }

  tryMantle(body: ParkourBody, world: CollisionWorld): boolean {
    if (this.action || this.wallRunning || body.grounded || body.velocity.y > 2.2) return false;
    const forward = this.forward(body.yaw);
    let best: { collider: Collider; ray: RayIntersection } | null = null;

    for (const collider of world.colliders) {
      if (collider.kind === 'wallrun') continue;
      const rise = collider.box.max.y - body.position.y;
      if (rise < 0.3 || rise > 1.4) continue;
      const ray = this.intersectHorizontal(body.position, forward, collider, body.radius + 0.05);
      if (!ray || ray.entry > 0.72 || ray.exit < 0.25) continue;
      if (!best || ray.entry < best.ray.entry) best = { collider, ray };
    }

    if (!best) return false;
    const end = body.position.clone().addScaledVector(forward, Math.max(0.82, best.ray.entry + 0.82));
    end.y = best.collider.box.max.y;
    if (!world.canOccupy(end, body.radius, body.height)) return false;

    this.action = {
      kind: 'mantle', elapsed: 0, duration: 0.38,
      start: body.position.clone(), end, arc: 0.18,
      exitSpeed: Math.max(5.8, this.horizontalSpeed(body) * 0.85),
    };
    body.velocity.set(0, 0, 0);
    this.events.push('mantle');
    return true;
  }

  updateAction(body: ParkourBody, dt: number): boolean {
    if (!this.action) return false;
    const action = this.action;
    action.elapsed += dt;
    const t = Math.min(1, action.elapsed / action.duration);
    const smooth = t * t * (3 - 2 * t);
    body.position.lerpVectors(action.start, action.end, smooth);
    body.position.y += Math.sin(t * Math.PI) * action.arc;
    body.velocity.set(0, 0, 0);
    if (t >= 1) {
      body.position.copy(action.end);
      const direction = action.end.clone().sub(action.start).setY(0).normalize();
      body.velocity.copy(direction.multiplyScalar(action.exitSpeed));
      body.grounded = true;
      this.action = null;
    }
    return true;
  }

  detectWallRun(body: ParkourBody, world: CollisionWorld): boolean {
    const wallCandidates = world.colliders.filter((collider) => collider.kind === 'wallrun');
    if (this.wallRunning || this.action || body.grounded || this.wallCooldown > 0) return false;
    if (this.horizontalSpeed(body) < 5.4) return false;

    let closest: { collider: Collider; gap: number; normal: THREE.Vector3 } | null = null;
    for (const collider of wallCandidates) {
      if (this.usedWalls.has(collider.id)) continue;
      const { min, max } = collider.box;
      if (body.position.y + body.height < min.y || body.position.y > max.y) continue;
      if (body.position.z < min.z - 0.25 || body.position.z > max.z + 0.25) continue;
      const centerX = (min.x + max.x) * 0.5;
      const direction = body.position.x >= centerX ? 1 : -1;
      const face = direction > 0 ? max.x : min.x;
      const gap = Math.abs(body.position.x - face) - body.radius;
      if (gap > 0.72 || gap < -0.18) continue;
      if (!closest || gap < closest.gap) {
        closest = { collider, gap, normal: new THREE.Vector3(direction, 0, 0) };
      }
    }
    return this.beginClosestWall(body, closest);
  }

  private beginClosestWall(body: ParkourBody, closest: { collider: Collider; gap: number; normal: THREE.Vector3 } | null): boolean {
    if (!closest) return false;
    this.wallRunning = true;
    this.wall = closest.collider;
    this.wallNormal.copy(closest.normal);
    const tangentDirection = Math.abs(body.velocity.z) > 0.5 ? Math.sign(body.velocity.z) : -1;
    this.wallTangent.set(0, 0, tangentDirection);
    this.wallTime = 0;
    body.velocity.y = Math.max(0.55, Math.min(body.velocity.y, 1.1));
    const right = new THREE.Vector3(Math.cos(body.yaw), 0, -Math.sin(body.yaw));
    this.wallSide = right.dot(this.wallNormal) > 0 ? 'left' : 'right';
    this.usedWalls.add(this.wall.id);
    this.wallRuns++;
    this.events.push('wallrun');
    return true;
  }

  updateWallRun(body: ParkourBody, dt: number): boolean {
    if (!this.wallRunning || !this.wall) return false;
    this.wallTime += dt;
    const { min, max } = this.wall.box;
    if (this.wallTime > 1.72 || body.position.z < min.z - 0.65 || body.position.z > max.z + 0.65
      || body.position.y + body.height < min.y || body.position.y > max.y) {
      this.endWallRun();
      return false;
    }

    const face = this.wallNormal.x > 0 ? max.x : min.x;
    body.position.x = face + this.wallNormal.x * (body.radius + 0.025);
    body.velocity.x = 0;
    const speed = Math.max(SPRINT_SPEED * 0.92, Math.abs(body.velocity.z));
    body.velocity.z = this.wallTangent.z * Math.min(speed, SPRINT_SPEED * 1.08);
    body.velocity.y = Math.max(-0.55, body.velocity.y - 2.2 * dt);
    body.grounded = false;
    return true;
  }

  wallJump(body: ParkourBody): boolean {
    if (!this.wallRunning) return false;
    const tangentSpeed = Math.max(10.5, Math.abs(body.velocity.z));
    body.velocity.copy(this.wallTangent).multiplyScalar(tangentSpeed);
    body.velocity.addScaledVector(this.wallNormal, 5.8);
    body.velocity.y = JUMP_SPEED * 0.94;
    this.endWallRun();
    this.events.push('walljump');
    return true;
  }

  endWallRun(): void {
    if (this.wallRunning) this.wallCooldown = 0.32;
    this.wallRunning = false;
    this.wall = null;
    this.wallTime = 0;
  }

  private intersectHorizontal(origin: THREE.Vector3, direction: THREE.Vector3, collider: Collider, expand: number): RayIntersection | null {
    let near = -Infinity;
    let far = Infinity;
    const axes: Array<'x' | 'z'> = ['x', 'z'];
    for (const axis of axes) {
      const min = collider.box.min[axis] - expand;
      const max = collider.box.max[axis] + expand;
      const d = direction[axis];
      if (Math.abs(d) < 0.0001) {
        if (origin[axis] < min || origin[axis] > max) return null;
        continue;
      }
      let a = (min - origin[axis]) / d;
      let b = (max - origin[axis]) / d;
      if (a > b) [a, b] = [b, a];
      near = Math.max(near, a);
      far = Math.min(far, b);
      if (near > far) return null;
    }
    return { entry: Math.max(0, near), exit: far };
  }

  private forward(yaw: number): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  }

  private horizontalSpeed(body: ParkourBody): number {
    return Math.hypot(body.velocity.x, body.velocity.z);
  }
}
