/**
 * A scripted player that runs the course using only the same inputs a person
 * has: movement keys, a look direction, jump, slide and interact.
 */
import { emptyInput, type MoveInput, type PlayerController } from '../src/player/PlayerController.ts';

type Action = 'jump' | 'slide' | 'interact';

interface Leg {
  /** Point to steer toward. */
  to: [number, number];
  /** Actions fired once each as the player passes a condition during this leg. */
  cues?: { when: (p: PlayerController) => boolean; act: Action; hold?: number }[];
  /** Condition for moving on to the next leg. */
  done: (p: PlayerController) => boolean;
}

const north = (z: number) => (p: PlayerController) => p.pos.z < z;
const east = (x: number) => (p: PlayerController) => p.pos.x > x;

export const ROUTE: Leg[] = [
  { to: [0, -60], done: north(-10), cues: [] },
  { to: [0, -60], done: north(-30), cues: [
    { when: north(-10.6), act: 'jump', hold: 0.3 },
    { when: north(-22.4), act: 'slide', hold: 0.8 },
  ] },
  { to: [0, -90], done: north(-55), cues: [{ when: north(-45.5), act: 'jump', hold: 0.4 }] },
  { to: [0, -110], done: north(-78), cues: [{ when: north(-71.5), act: 'jump', hold: 0.4 }] },
  { to: [2.6, -108], done: north(-99), cues: [{ when: north(-95.5), act: 'jump', hold: 0.4 }] },
  { to: [2.8, -111], done: north(-111) },
  { to: [1, -135], done: (p) => p.pos.z < -127 && p.state === 'ground', cues: [
    { when: north(-119.3), act: 'jump', hold: 0.5 },
  ] },
  { to: [0, -188], done: north(-182), cues: [
    { when: north(-136.4), act: 'slide', hold: 0.6 },
    { when: north(-146.2), act: 'jump', hold: 0.25 },
    { when: north(-153.4), act: 'slide', hold: 0.6 },
    { when: north(-165.2), act: 'slide', hold: 1.0 },
  ] },
  { to: [-1.5, -207], done: north(-201), cues: [{ when: north(-189.5), act: 'jump', hold: 0.4 }] },
  { to: [0.5, -207.35], done: north(-206.8) },
  { to: [60, -207.4], done: east(33), cues: [{ when: east(13.2), act: 'jump', hold: 0.3 }] },
  { to: [41, -207], done: east(37) },
  { to: [42, -225], done: north(-219), cues: [{ when: north(-213.4), act: 'jump', hold: 0.4 }] },
  { to: [43, -240], done: north(-233), cues: [{ when: north(-226.4), act: 'interact' }] },
  { to: [49.4, -247], done: north(-244.5), cues: [{ when: north(-237.6), act: 'interact' }] },
  { to: [49.65, -254], done: north(-248.5) },
  { to: [49.65, -300], done: north(-267), cues: [{ when: north(-251.3), act: 'jump', hold: 0.3 }] },
  { to: [42, -288], done: north(-283), cues: [{ when: north(-275.8), act: 'slide', hold: 0.7 }] },
  { to: [42, -310], done: (p) => p.pos.z < -306 && p.state === 'ground', cues: [
    { when: north(-298), act: 'jump', hold: 0.5 },
  ] },
  { to: [42, -420], done: (p) => p.pos.z < -385 && p.state === 'ground', cues: [
    { when: north(-329.5), act: 'jump', hold: 0.5 },
  ] },
  { to: [42, -600], done: () => false, cues: [
    { when: north(-405.4), act: 'jump', hold: 0.4 },
    { when: north(-435.4), act: 'jump', hold: 0.4 },
    { when: north(-452.4), act: 'jump', hold: 0.25 },
    { when: north(-465.4), act: 'jump', hold: 0.4 },
    { when: north(-482.6), act: 'slide', hold: 0.6 },
    { when: north(-503.4), act: 'jump', hold: 0.4 },
    { when: north(-521.6), act: 'interact' },
    { when: north(-537.4), act: 'jump', hold: 0.4 },
  ] },
];

export class Bot {
  leg = 0;
  private fired = new Set<string>();
  private jumpHold = 0;
  private slideHold = 0;

  input(player: PlayerController, dt: number): MoveInput {
    let leg = ROUTE[this.leg];
    if (leg.done(player) && this.leg < ROUTE.length - 1) leg = ROUTE[++this.leg];

    const input = emptyInput();
    player.yaw = Math.atan2(-(leg.to[0] - player.pos.x), -(leg.to[1] - player.pos.z));
    input.moveZ = 1;
    input.sprint = true;

    this.jumpHold -= dt;
    this.slideHold -= dt;
    for (let i = 0; i < (leg.cues?.length ?? 0); i++) {
      const cue = leg.cues![i];
      const key = `${this.leg}:${i}`;
      if (this.fired.has(key) || !cue.when(player)) continue;
      this.fired.add(key);
      if (cue.act === 'jump') {
        input.jumpPressed = true;
        this.jumpHold = cue.hold ?? 0.3;
      } else if (cue.act === 'slide') {
        input.slidePressed = true;
        this.slideHold = cue.hold ?? 0.6;
      } else {
        input.interactPressed = true;
      }
    }
    input.jumpHeld = this.jumpHold > 0;
    input.slideHeld = this.slideHold > 0;
    return input;
  }
}
