/**
 * ROOFTOP FLOW - deterministic autopilot.
 *
 * Drives the real physics along `LevelDef.route` so the headless test can prove
 * the level is completable, and so `window.__rf.autopilot(true)` can show the
 * line in the browser. It only ever produces input: it never touches the player
 * state directly, so whatever it manages to do, a human can do too.
 *
 * Three-free, DOM-free, deterministic, allocation-free per step.
 */

import type { BotOutput, InputState, PlayerSnapshot, RouteNode } from '../core/Types.ts';
import { angleDelta, clamp, len2 } from '../core/MathUtils.ts';
import { WALLRUN_MAX_TIME } from '../core/Constants.ts';

/** Aim turn rate, rad/s. Fast, but never a teleporting snap. */
const TURN_RATE = 7.0;
/** How long each action key is held once fired. */
const JUMP_HOLD = 0.12;
const SLIDE_HOLD = 0.5;
const INTERACT_HOLD = 0.1;
/** RouteNode defaults. */
const DEFAULT_ACTION_AT = 1.6;
const DEFAULT_RADIUS = 2.2;
/** A node also needs to be within this much height to count as reached. */
const VERTICAL_TOLERANCE = 3.0;
/** No progress for this long means something is in the way - jump. */
const STUCK_TIME = 2.5;
/** Distance that counts as real progress towards the node. */
const STUCK_PROGRESS = 0.05;
/** Push off a wall after this fraction of the maximum wall-run time. */
const WALLJUMP_AT = 0.55;
/** Extra slack around the node radius for "near the far end of the wall". */
const WALLJUMP_NEAR = 1.5;

export class RouteRunner {
  private route: readonly RouteNode[];
  private out: BotOutput;
  private cursor: number;
  private yaw: number;
  private holdJump: number;
  private holdSlide: number;
  private holdInteract: number;
  private actionFired: boolean;
  private wallJumpFired: boolean;
  private bestDistance: number;
  private stuckTimer: number;
  private prevJump: boolean;
  private prevSlide: boolean;
  private prevInteract: boolean;

  constructor(route: readonly RouteNode[]) {
    this.route = route;
    this.out = {
      input: {
        forward: false,
        back: false,
        left: false,
        right: false,
        jump: false,
        jumpPressed: false,
        sprint: false,
        slide: false,
        slidePressed: false,
        interact: false,
        interactPressed: false,
        lookX: 0,
        lookY: 0,
      },
      desiredYaw: 0,
      desiredPitch: 0,
    };
    this.cursor = 0;
    this.yaw = 0;
    this.holdJump = 0;
    this.holdSlide = 0;
    this.holdInteract = 0;
    this.actionFired = false;
    this.wallJumpFired = false;
    this.bestDistance = Infinity;
    this.stuckTimer = 0;
    this.prevJump = false;
    this.prevSlide = false;
    this.prevInteract = false;
  }

  reset(index?: number): void {
    this.cursor = index === undefined ? 0 : index;
    this.yaw = 0;
    this.holdJump = 0;
    this.holdSlide = 0;
    this.holdInteract = 0;
    this.actionFired = false;
    this.wallJumpFired = false;
    this.bestDistance = Infinity;
    this.stuckTimer = 0;
    this.prevJump = false;
    this.prevSlide = false;
    this.prevInteract = false;
    clearInput(this.out.input);
    this.out.desiredPitch = 0;
  }

  get index(): number {
    return this.cursor;
  }

  get done(): boolean {
    return this.cursor >= this.route.length;
  }

  /** Produce the next step's input. Writes into and returns a reused BotOutput. */
  update(snap: PlayerSnapshot, dt: number): BotOutput {
    const out = this.out;
    const input = out.input;
    clearInput(input);
    out.desiredPitch = 0;

    if (this.holdJump > 0) this.holdJump -= dt;
    if (this.holdSlide > 0) this.holdSlide -= dt;
    if (this.holdInteract > 0) this.holdInteract -= dt;

    if (this.cursor >= this.route.length) {
      // Finished: stop running so the player does not sail off the far edge.
      this.yaw = snap.yaw;
      out.desiredYaw = this.yaw;
      this.latchEdges(input);
      return out;
    }

    const node = this.route[this.cursor];
    const dx = node.pos[0] - snap.x;
    const dz = node.pos[2] - snap.z;
    const distance = len2(dx, dz);
    const radius = node.radius === undefined ? DEFAULT_RADIUS : node.radius;

    // Steer towards the node, turn-rate limited so the aim never teleports.
    // yaw 0 looks down -Z, so forward is (-sin yaw, -cos yaw).
    if (distance > 1e-4) {
      const targetYaw = Math.atan2(-dx, -dz);
      const delta = angleDelta(this.yaw, targetYaw);
      const maxTurn = TURN_RATE * dt;
      this.yaw = wrapAngle(this.yaw + clamp(delta, -maxTurn, maxTurn));
    }
    out.desiredYaw = this.yaw;

    input.forward = true;
    input.sprint = node.sprint !== false;

    // Fire this node's action once, on approach.
    const actionAt = node.actionAt === undefined ? DEFAULT_ACTION_AT : node.actionAt;
    if (node.action !== undefined && !this.actionFired && distance <= actionAt) {
      this.actionFired = true;
      switch (node.action) {
        case 'jump':
          this.holdJump = JUMP_HOLD;
          break;
        case 'wallrun':
          // Wall runs start in the air: hop into the wall and keep W held.
          this.holdJump = JUMP_HOLD;
          break;
        case 'slide':
          this.holdSlide = SLIDE_HOLD;
          break;
        case 'vault':
        case 'mantle':
          this.holdInteract = INTERACT_HOLD;
          break;
      }
    }

    // Once on the wall, push off near the far end - whichever comes first,
    // running out of wall time or arriving at the node.
    if (snap.state === 'wallrun') {
      if (
        !this.wallJumpFired &&
        (snap.wallrunTime >= WALLRUN_MAX_TIME * WALLJUMP_AT ||
          distance <= radius + WALLJUMP_NEAR)
      ) {
        this.wallJumpFired = true;
        this.holdJump = JUMP_HOLD;
      }
    } else if (snap.grounded) {
      this.wallJumpFired = false;
    }

    // Stuck detector: if we stop closing on the node, jump and keep trying.
    // The node is never skipped - that would hide a broken route.
    if (distance < this.bestDistance - STUCK_PROGRESS) {
      this.bestDistance = distance;
      this.stuckTimer = 0;
    } else {
      this.stuckTimer += dt;
      if (this.stuckTimer >= STUCK_TIME) {
        this.stuckTimer = 0;
        this.holdJump = JUMP_HOLD;
      }
    }

    // Reached? Horizontally within the radius and roughly at the right height.
    if (distance <= radius && Math.abs(node.pos[1] - snap.y) <= VERTICAL_TOLERANCE) {
      this.cursor++;
      this.actionFired = false;
      this.bestDistance = Infinity;
      this.stuckTimer = 0;
    }

    input.jump = this.holdJump > 0;
    input.slide = this.holdSlide > 0;
    input.interact = this.holdInteract > 0;
    this.latchEdges(input);
    return out;
  }

  /** Derive the one-step edge flags from the held keys. */
  private latchEdges(input: InputState): void {
    input.jumpPressed = input.jump && !this.prevJump;
    input.slidePressed = input.slide && !this.prevSlide;
    input.interactPressed = input.interact && !this.prevInteract;
    this.prevJump = input.jump;
    this.prevSlide = input.slide;
    this.prevInteract = input.interact;
  }
}

function clearInput(input: InputState): void {
  input.forward = false;
  input.back = false;
  input.left = false;
  input.right = false;
  input.jump = false;
  input.jumpPressed = false;
  input.sprint = false;
  input.slide = false;
  input.slidePressed = false;
  input.interact = false;
  input.interactPressed = false;
  input.lookX = 0;
  input.lookY = 0;
}

/** Wrap to [-PI, PI] - angleDelta from 0 is exactly that. */
function wrapAngle(a: number): number {
  return angleDelta(0, a);
}
