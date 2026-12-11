import { MathUtils, Vector3 } from 'three'
import { clearAt, groundBelow, type Solid } from '../world/CollisionWorld'
import { HEIGHT, PlayerPhysics, RADIUS, STEP } from './PlayerPhysics'

type Axis = 'x' | 'z'
type Traverse = {
  kind: 'vault' | 'mantle'
  start: Vector3
  end: Vector3
  exit: Vector3
  peak: number
  lead: number
  exitAt: number
  time: number
  duration: number
}

type WallRun = {
  wall: Solid
  along: Axis
  across: Axis
  normal: number
  direction: number
  side: number
  time: number
  released: number
}

const smooth = (t: number) => t * t * (3 - 2 * t)
const floorRange = (box: Solid, axis: Axis, max: boolean) =>
  axis === 'x' ? (max ? box.x1 : box.x0) : (max ? box.z1 : box.z0)

export class ParkourSystem {
  traverse: Traverse | null = null
  run: WallRun | null = null
  private wallSpent = false
  private scratch = new Vector3()

  constructor(private body: PlayerPhysics) {}

  reset() {
    this.traverse = null
    this.run = null
    this.wallSpent = false
  }

  land() {
    this.run = null
    this.wallSpent = false
  }

  /** Only low, narrow obstacles can be crossed. Test the entire path before committing. */
  tryVault(fx: number, fz: number) {
    const body = this.body
    const p = body.position
    for (const obstacle of body.nearby) {
      if (obstacle.kind !== 'hurdle' && obstacle.kind !== 'rail') continue
      const rise = obstacle.y1 - p.y
      if (rise < 0.42 || rise > 1.42) continue
      const axis: Axis = obstacle.x1 - obstacle.x0 < obstacle.z1 - obstacle.z0 ? 'x' : 'z'
      const tangent: Axis = axis === 'x' ? 'z' : 'x'
      const forward = axis === 'x' ? fx : fz
      if (Math.abs(forward) < 0.66) continue
      const near = floorRange(obstacle, axis, forward < 0)
      const far = floorRange(obstacle, axis, forward > 0)
      const approach = (near - p[axis]) / forward
      if (approach < RADIUS - 0.01 || approach > 2.85 || Math.abs(far - near) > 1.4) continue
      const meet = p[tangent] + (axis === 'x' ? fz : fx) * approach
      if (meet < floorRange(obstacle, tangent, false) || meet > floorRange(obstacle, tangent, true)) continue

      const clearDistance = (far - p[axis]) / forward + RADIUS / Math.abs(forward)
      const distance = clearDistance + 0.65
      if (distance > 5.3) continue
      const end = p.clone().add(new Vector3(fx * distance, 0, fz * distance))
      end.y = groundBelow(body.nearby, end.x, end.z, RADIUS, p.y + 0.36)
      if (Math.abs(end.y - p.y) > 0.55) continue
      const speed = Math.max(body.speed, 5.4)
      const path: Traverse = {
        kind: 'vault', start: p.clone(), end, exit: new Vector3(fx * speed, 0, fz * speed),
        peak: obstacle.y1 + 0.07,
        lead: Math.max(0, approach - (RADIUS + 0.01) / Math.abs(forward)) / distance,
        exitAt: (clearDistance + 0.01) / distance,
        time: 0, duration: MathUtils.clamp(distance / speed + 0.04, 0.34, 0.70),
      }
      if (this.startTraverse(path)) return true
    }
    return false
  }

  /** A descending runner pushing into a reachable lip catches it automatically. */
  tryMantle(box: Solid, dx: number, dz: number, speed: number) {
    if (box.kind !== 'roof' && box.kind !== 'bridge' && box.kind !== 'hurdle' && box.kind !== 'prop') return false
    // Narrow signboards, pipework and flagpoles cannot support a landing.
    if (box.x1 - box.x0 < 2 * RADIUS || box.z1 - box.z0 < 2 * RADIUS) return false
    const p = this.body.position
    const rise = box.y1 - p.y
    if (rise <= 0 || rise > 1.72) return false
    const end = p.clone()
    const inset = RADIUS + 0.27
    if (dx > 0.18 && p.x <= box.x0 - RADIUS + 0.01) end.x = box.x0 + inset
    else if (dx < -0.18 && p.x >= box.x1 + RADIUS - 0.01) end.x = box.x1 - inset
    else if (dz > 0.18 && p.z <= box.z0 - RADIUS + 0.01) end.z = box.z0 + inset
    else if (dz < -0.18 && p.z >= box.z1 + RADIUS - 0.01) end.z = box.z1 - inset
    else return false
    end.x = MathUtils.clamp(end.x, box.x0 + RADIUS, box.x1 - RADIUS)
    end.z = MathUtils.clamp(end.z, box.z0 + RADIUS, box.z1 - RADIUS)
    end.y = box.y1
    const exitSpeed = MathUtils.clamp(speed * 0.84, 3.8, 9.5)
    return this.startTraverse({
      kind: 'mantle', start: p.clone(), end, peak: box.y1 + 0.06,
      exit: new Vector3(dx * exitSpeed, 0, dz * exitSpeed),
      lead: 0, exitAt: 0.83, time: 0, duration: 0.23 + rise * 0.115,
    })
  }

  private startTraverse(path: Traverse) {
    // End on a whole tick so the last fraction of a step never feels like a pause.
    path.duration = Math.round(path.duration / STEP) * STEP
    // At most a few centimetres between samples, much smaller than the body radius.
    for (let i = 0; i <= 100; i++) {
      const q = this.pointOnPath(path, i / 100)
      if (!clearAt(this.body.nearby, q.x, q.y, q.z, RADIUS, HEIGHT)) return false
    }
    this.traverse = path
    this.run = null
    this.body.grounded = false
    this.body.crouched = false
    this.body.velocity.set(0, 0, 0)
    return true
  }

  // Keep the feet clear from the instant the front of the runner crosses the near face
  // until the back of the runner passes the far face. The camera smooths this trajectory.
  private pointOnPath(path: Traverse, t: number) {
    // Pace the lift to the near face. A running vault then has uniform horizontal
    // speed. Only a late vault, starting against the obstacle, needs time to lift first.
    const vault = path.kind === 'vault'
    const up = vault ? Math.max(0.26, path.lead) : 0.53
    const down = vault ? up + (1 - up) * (path.exitAt - path.lead) / (1 - path.lead) : 0.9
    let along: number, y: number
    if (t <= up) {
      along = path.lead * t / up
      y = MathUtils.lerp(path.start.y, path.peak, smooth(t / up))
    } else if (t <= down) {
      const phase = (t - up) / (down - up)
      along = MathUtils.lerp(path.lead, path.exitAt, phase)
      y = path.peak + Math.sin(phase * Math.PI) * 0.1
    } else {
      const phase = (t - down) / (1 - down)
      along = MathUtils.lerp(path.exitAt, 1, phase)
      y = MathUtils.lerp(path.peak, path.end.y, smooth(phase))
    }
    this.scratch.lerpVectors(path.start, path.end, along)
    this.scratch.y = y
    return this.scratch
  }

  stepTraverse(dt: number) {
    const path = this.traverse!
    path.time = path.time + dt >= path.duration - 1e-8 ? path.duration : path.time + dt
    this.body.position.copy(this.pointOnPath(path, path.time / path.duration))
    if (path.time >= path.duration) {
      this.body.velocity.copy(path.exit)
      this.body.grounded = true
      this.traverse = null
      this.land()
    }
  }

  tryWallRun(fx: number, fz: number) {
    const { velocity: v, position: p } = this.body
    if (this.wallSpent || v.y < -4.5) return false
    for (const wall of this.body.nearby) {
      if (wall.kind !== 'wall' || p.y + 1.5 > wall.y1 || p.y < wall.y0) continue
      const along: Axis = wall.x1 - wall.x0 > wall.z1 - wall.z0 ? 'x' : 'z'
      const across: Axis = along === 'x' ? 'z' : 'x'
      const mid = (floorRange(wall, across, false) + floorRange(wall, across, true)) / 2
      const normal = p[across] < mid ? -1 : 1
      const distance = Math.abs(p[across] - floorRange(wall, across, normal > 0))
      if (distance > 2.12 || distance < RADIUS - 0.01) continue
      if (p[along] < floorRange(wall, along, false) || p[along] > floorRange(wall, along, true)) continue
      const direction = Math.sign(v[along])
      if (Math.abs(v[along]) < 6.7 || (along === 'x' ? fx : fz) * direction < 0.58) continue
      this.run = {
        wall, along, across, normal, direction, time: 0, released: 0,
        side: (along === 'z' ? normal : -normal) * direction,
      }
      this.wallSpent = true
      v.y = MathUtils.clamp(v.y, 1.95, 2.55)
      v[along] = Math.max(10.7, Math.abs(v[along])) * direction
      return true
    }
    return false
  }

  stepWall(dt: number, jump: boolean, forward: number) {
    const run = this.run!
    const { velocity: v, position: p } = this.body
    const { wall, along, across, normal, direction } = run
    run.time += dt
    // Ignore a brief gap while changing keys. Deliberately backing off releases immediately.
    run.released = forward > 0 ? 0 : run.released + dt
    if (jump) {
      v.y = 7.55
      v[across] = normal * 5.5
      this.run = null
      return
    }
    const edge = floorRange(wall, along, direction > 0)
    if (forward < 0 || run.released > 0.09 || run.time >= 1.92 ||
        (p[along] - edge) * direction > 0 || Math.abs(v[along]) < 4) {
      this.run = null
      v[across] = 0
      return
    }
    const goal = floorRange(wall, across, normal > 0) + normal * (RADIUS + 0.14)
    v[across] = MathUtils.clamp((goal - p[across]) * 12, -5, 5)
    v[along] = direction * MathUtils.damp(Math.abs(v[along]), 11.6, 3, dt)
    v.y -= 3.05 * dt
  }
}
