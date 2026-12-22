import type { PlayerController } from '../player/PlayerController';
import { emptyInput } from '../player/PlayerState';
import type { InputFrame } from '../player/PlayerState';
import type { RouteNode } from '../world/LevelTypes';

/**
 * A scripted runner that follows the level's route nodes.
 *
 * It plays through the same InputFrame interface as a person, so it proves
 * the course can be finished with the real movement code. Used by the route
 * test (`npm test`) and by the dev tools in the browser.
 */
export class RouteBot {
  index = 0;
  yaw: number;
  private readonly input: InputFrame = emptyInput();
  private jumpHold = 0;
  private sliding = false;
  private fromX: number;
  private fromZ: number;

  constructor(
    private readonly route: ReadonlyArray<RouteNode>,
    startX: number,
    startZ: number,
    startYaw: number,
  ) {
    this.fromX = startX;
    this.fromZ = startZ;
    this.yaw = startYaw;
  }

  get done(): boolean {
    return this.index >= this.route.length;
  }

  /** Continue from a respawn: skip to the first node ahead of the player. */
  resumeFrom(x: number, z: number, yaw: number, nodeIndex: number): void {
    this.index = nodeIndex;
    this.fromX = x;
    this.fromZ = z;
    this.yaw = yaw;
    this.jumpHold = 0;
    this.sliding = false;
  }

  /** Produces the input for the next fixed step. Also updates `yaw`. */
  update(dt: number, player: PlayerController): InputFrame {
    const input = this.input;
    input.jumpPressed = false;
    input.slidePressed = false;
    input.vaultPressed = false;
    input.moveX = 0;
    input.moveZ = 1;
    input.sprint = true;

    const px = player.body.x;
    const pz = player.body.z;

    // Fire and advance past every node that has been reached.
    while (this.index < this.route.length) {
      const node = this.route[this.index];
      const sx = node.x - this.fromX;
      const sz = node.z - this.fromZ;
      const len2 = sx * sx + sz * sz;
      const t = len2 > 1e-6 ? ((px - this.fromX) * sx + (pz - this.fromZ) * sz) / len2 : 1;
      const dist = Math.hypot(node.x - px, node.z - pz);
      const reached = t >= 1 || (node.act === 'none' ? dist < node.radius : dist < 0.12);
      if (!reached) break;
      switch (node.act) {
        case 'jump':
          input.jumpPressed = true;
          this.jumpHold = 0.4;
          break;
        case 'tap':
          input.jumpPressed = true;
          this.jumpHold = 0.03;
          break;
        case 'vault':
          input.vaultPressed = true;
          break;
        case 'slideStart':
          input.slidePressed = true;
          this.sliding = true;
          break;
        case 'slideEnd':
          this.sliding = false;
          break;
        case 'none':
          break;
      }
      this.fromX = node.x;
      this.fromZ = node.z;
      this.index++;
    }

    this.jumpHold = Math.max(0, this.jumpHold - dt);
    input.jump = this.jumpHold > 0 || input.jumpPressed;
    input.slide = this.sliding;

    if (this.index < this.route.length) {
      const node = this.route[this.index];
      const dx = node.x - px;
      const dz = node.z - pz;
      if (dx * dx + dz * dz > 0.04) {
        // Forward is (-sin yaw, -cos yaw).
        const want = Math.atan2(-dx, -dz);
        let diff = want - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 9 * dt;
        this.yaw += diff > maxTurn ? maxTurn : diff < -maxTurn ? -maxTurn : diff;
      }
    } else {
      input.moveZ = 0;
      input.sprint = false;
    }
    return input;
  }
}
