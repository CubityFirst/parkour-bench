/**
 * RouteBot - follows the level's waypoint route using the real input contract.
 *
 * It is used by the headless test suite to prove the course can be completed
 * with the shipped movement values, and can be enabled in the browser with
 * `?bot=1` for automated smoke tests. It never touches the player directly:
 * it only produces InputState values, exactly like the keyboard does.
 */

import type { InputState } from '../game/Input.ts';
import type { Waypoint } from '../world/Level.ts';
import type { PlayerController } from '../player/PlayerController.ts';

export class RouteBot {
  readonly route: readonly Waypoint[];
  private index = 0;
  private sliding = false;
  private slideTimer = 0;
  private jumpHold = 0;

  constructor(route: readonly Waypoint[]) {
    this.route = route;
  }

  get waypointIndex(): number {
    return this.index;
  }

  /** Resume from the waypoint nearest to a (checkpoint) spawn position. */
  resetTo(x: number, z: number): void {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < this.route.length; i++) {
      const w = this.route[i];
      const d = Math.hypot(w.x - x, w.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    this.index = best;
    this.sliding = false;
    this.jumpHold = 0;
  }

  update(player: PlayerController, dt: number): InputState {
    const input: InputState = {
      forward: false,
      back: false,
      left: false,
      right: false,
      sprint: false,
      jumpHeld: false,
      jumpPressed: false,
      slideHeld: false,
      slidePressed: false,
      vaultPressed: false,
      yaw: 0,
    };
    const wp = this.route[this.index];
    if (!wp) return input;

    const pos = player.pos;
    const steerTarget = this.sliding ? (this.route[this.index + 1] ?? wp) : wp;
    const dx = steerTarget.x - pos.x;
    const dz = steerTarget.z - pos.z;
    const dist = Math.hypot(dx, dz);
    input.yaw = Math.atan2(-dx, -dz);
    input.forward = true;
    input.sprint = true;

    if (this.jumpHold > 0) {
      this.jumpHold -= dt;
      input.jumpHeld = this.jumpHold > 0;
    }

    if (this.sliding) {
      input.slideHeld = true;
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.sliding = false;
        this.index++;
      }
      return input;
    }

    const at = wp.at ?? 1.0;
    switch (wp.action) {
      case 'jump':
        if (dist <= at) {
          input.jumpPressed = true;
          input.jumpHeld = true;
          this.jumpHold = 0.3;
          this.index++;
        }
        break;
      case 'vault':
        if (dist <= at) {
          input.vaultPressed = true;
          this.index++;
        }
        break;
      case 'slide':
        if (dist <= at) {
          input.slidePressed = true;
          input.slideHeld = true;
          this.sliding = true;
          this.slideTimer = wp.hold ?? 0.6;
        }
        break;
      case 'finish':
        if (dist <= at) {
          input.forward = false;
          input.sprint = false;
        }
        break;
      default:
        if (dist <= at) this.index++;
    }
    return input;
  }
}
