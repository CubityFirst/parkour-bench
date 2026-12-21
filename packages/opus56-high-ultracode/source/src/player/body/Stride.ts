import * as THREE from 'three';
import type { PlayerView } from '../PlayerState.ts';

const FULL_CIRCLE = Math.PI * 2;

/**
 * Turns distance covered into a running cycle: 0 is right foot contact, 0.5 is
 * left foot contact. The pace comes from the speed, and every footstep the game
 * reports pulls the cycle back into step, so the shoe lands when the sound plays.
 */
export class Stride {
  /** 0..1 through a full cycle of two steps. */
  phase = 0;
  /** Metres from one foot contact to the next. */
  stepLength = 1;
  /** Which foot touched down last: -1 left, 1 right. */
  lastSide: -1 | 1 = 1;

  private lastDistance = Number.NaN;
  private distanceSinceStep = 0;
  private phaseError = 0;

  update(dt: number, view: PlayerView): void {
    const travelled = view.strideDistance - this.lastDistance;
    this.lastDistance = view.strideDistance;
    // A respawn resets the odometer; that is not a step.
    const distance = travelled > 0 && travelled < 2 ? travelled : 0;
    this.distanceSinceStep += distance;

    const expected = stepLengthAt(view.speed);
    this.stepLength += (expected - this.stepLength) * (1 - Math.exp(-6 * dt));
    const correction = this.phaseError * (1 - Math.exp(-16 * dt));
    this.phaseError -= correction;
    this.phase = wrap01(this.phase + distance / (2 * this.stepLength) + correction);
  }

  footstep(side: -1 | 1): void {
    const contact = side === 1 ? 0 : 0.5;
    this.phaseError = wrap01(contact - this.phase + 0.5) - 0.5;
    if (side !== this.lastSide && this.distanceSinceStep > 0.4 && this.distanceSinceStep < 2.6) {
      this.stepLength = THREE.MathUtils.lerp(this.stepLength, this.distanceSinceStep, 0.5);
    }
    this.lastSide = side;
    this.distanceSinceStep = 0;
  }

  /** Cycle position of one foot, 0 at its own contact. */
  footPhase(side: -1 | 1): number {
    return side === 1 ? this.phase : wrap01(this.phase + 0.5);
  }

  /** -1 when this side's arm is furthest back, 1 when it is furthest forward: arms oppose the legs. */
  armSwing(side: -1 | 1): number {
    return -Math.cos((this.footPhase(side) - 0.03) * FULL_CIRCLE);
  }
}

function stepLengthAt(speed: number): number {
  if (speed < 6) return THREE.MathUtils.mapLinear(Math.max(speed, 0), 0, 6, 0.6, 1.0);
  return THREE.MathUtils.clamp(THREE.MathUtils.mapLinear(speed, 6, 10, 1.0, 1.9), 1, 2.1);
}

const wrap01 = (value: number) => value - Math.floor(value);
