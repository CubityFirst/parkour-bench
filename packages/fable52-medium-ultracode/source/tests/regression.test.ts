/**
 * Regression tests for movement exploits and edge cases found in review:
 * speed that could be ratcheted up without limit, vaults that ignored wall height or thin
 * geometry, knee-high lips, mantles through overhangs, eaten buffered jumps and E during a slide.
 */
import { describe, expect, it } from 'vitest';
import type { BoxDef, InputState, PlayerEventName, Vec3Tuple } from '../src/core/types';
import { MovementConfig } from '../src/player/MovementConfig';
import { PlayerController } from '../src/player/PlayerController';
import { CollisionWorld } from '../src/world/CollisionWorld';

const DT = 1 / 120;
/** Yaw that looks down +X. */
const FACE_X = -Math.PI / 2;
const R = MovementConfig.radius;
const SPRINT = { moveZ: 1, sprint: true };

function box(center: Vec3Tuple, size: Vec3Tuple, extra: Partial<BoxDef> = {}): BoxDef {
  return { center, size, material: 'roof', ...extra };
}

function floor(x0: number, x1: number, top = 0, halfZ = 10): BoxDef {
  return box([(x0 + x1) / 2, top - 0.5, 0], [x1 - x0, 1, halfZ * 2]);
}

function inp(p: Partial<InputState> = {}): InputState {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    interactPressed: false,
    ...p,
  };
}

function spawn(boxes: BoxDef[], position: Vec3Tuple = [0, 0, 0]) {
  const world = new CollisionWorld(boxes);
  const pc = new PlayerController(world);
  pc.respawn(position, FACE_X);
  const events: PlayerEventName[] = [];
  for (const n of ['jump', 'land', 'slideStart', 'wallRunStart', 'wallJump', 'vault', 'mantle'] as PlayerEventName[]) {
    pc.on(n, () => events.push(n));
  }
  return { world, pc, events, s: pc.snapshot };
}

function run(pc: PlayerController, seconds: number, script: (i: number, t: number) => InputState): void {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) pc.step(DT, script(i, i * DT));
}

describe('speed cannot be ratcheted up', () => {
  it('chained wall jumps and hops stay near one wall-run kick', () => {
    const boxes = [floor(-40, 1500), box([730, 2, 1.5], [1540, 10, 1], { wallRun: true })];
    const { pc, s, events } = spawn(boxes, [-15, 0, 1 - R - 0.1]);
    const kick = Math.hypot(MovementConfig.wallRunSpeed, MovementConfig.wallJumpAway);
    let wasGround = true;
    let wasWall = false;
    let max = 0;
    run(pc, 60, () => {
      const onWall = s.state === 'wallrun';
      // Jump on every landing and on every wall-run attach; strafe into the wall in the air.
      const jump = (s.onGround && !wasGround) || (onWall && !wasWall) || (s.onGround && s.speed > 9);
      wasGround = s.onGround;
      wasWall = onWall;
      if (s.speed > max) max = s.speed;
      return inp({ ...SPRINT, moveX: s.onGround ? 0 : 1, jumpPressed: jump, jumpHeld: true });
    });
    expect(events.filter((e) => e === 'wallJump').length).toBeGreaterThan(10);
    expect(max).toBeLessThanOrEqual(kick + 0.05);
  });

  it('a wall jump still gives its full kick away from the wall', () => {
    const boxes = [floor(-40, 0), box([40, 2, 1.5], [120, 10, 1], { wallRun: true })];
    const { pc, s } = spawn(boxes, [-15, 0, 1 - R - 0.1]);
    let jumped = false;
    run(pc, 2.2, () => {
      const jump = !jumped && s.position.x >= -0.4;
      if (jump) jumped = true;
      return inp({ ...SPRINT, jumpHeld: jumped, jumpPressed: jump });
    });
    expect(s.state).toBe('wallrun');
    pc.step(DT, inp({ ...SPRINT, jumpPressed: true, jumpHeld: true }));
    expect(s.velocity.z).toBeCloseTo(-MovementConfig.wallJumpAway, 6);
    expect(s.velocity.x).toBeGreaterThan(MovementConfig.wallRunSpeed - 0.1);
  });

  it('slide + jump pressed together on every landing does not exceed the slide entry speed', () => {
    const { pc, s } = spawn([floor(-40, 1500)], [-30, 0, 0]);
    const limit = MovementConfig.sprintSpeed + MovementConfig.slideBoost;
    let wasGround = true;
    let max = 0;
    run(pc, 20, (_i, t) => {
      const land = s.onGround && (!wasGround || t === 0 || s.state === 'ground');
      wasGround = s.onGround;
      if (s.speed > max) max = s.speed;
      const press = land && t > 1;
      return inp({ ...SPRINT, jumpPressed: press, jumpHeld: true, slidePressed: press });
    });
    expect(max).toBeGreaterThan(MovementConfig.sprintSpeed + 0.5);
    expect(max).toBeLessThanOrEqual(limit + 1e-6);

    // Plain hopping afterwards loses the extra speed instead of keeping it forever.
    wasGround = false;
    run(pc, 6, () => {
      const press = s.onGround;
      return inp({ ...SPRINT, jumpPressed: press, jumpHeld: true });
    });
    expect(s.speed).toBeLessThan(MovementConfig.sprintSpeed + 0.2);
    expect(s.speed).toBeGreaterThan(MovementConfig.sprintSpeed - 0.5);
  });

  it('a real slide still keeps all of its speed through the jump out of it', () => {
    const { pc, s, events } = spawn([floor(-40, 200)], [-30, 0, 0]);
    run(pc, 1.2, () => inp(SPRINT));
    run(pc, 0.3, (i) => inp({ ...SPRINT, slidePressed: i === 0, slideHeld: true }));
    expect(s.state).toBe('slide');
    const before = s.speed;
    expect(before).toBeGreaterThan(MovementConfig.sprintSpeed + 0.3);
    pc.step(DT, inp({ ...SPRINT, jumpPressed: true, jumpHeld: true }));
    expect(events).toContain('jump');
    expect(s.speed).toBeGreaterThan(before - 0.05);
  });
});

describe('jump', () => {
  it('a tap buffered just before landing is not cut to nothing', () => {
    const { pc, s } = spawn([floor(-40, 200)], [0, 0.5, 0]);
    let apex = 0;
    let jumped = false;
    pc.on('jump', () => (jumped = true));
    // Falls 0.5 m (about 0.2 s). Tap for 3 steps shortly before touchdown, released on landing.
    run(pc, 1.5, (i) => {
      if (jumped && s.position.y > apex) apex = s.position.y;
      const tapping = i >= 14 && i < 17;
      return inp({ jumpPressed: i === 14, jumpHeld: tapping });
    });
    expect(jumped).toBe(true);
    expect(apex).toBeGreaterThan(0.5);
    expect(apex).toBeLessThan(0.9);
  });
});

describe('vault limits', () => {
  it('E in mid-air does not vault a wall that is too tall from the ground', () => {
    const boxes = [floor(-10, 80), box([12.25, 1.15, 0], [0.5, 2.3, 8], { noMantle: true })];
    for (let pressAt = 1; pressAt <= 30; pressAt += 2) {
      const { pc, s, events } = spawn(boxes, [0, 0, 0]);
      let jumpStep = -1;
      run(pc, 3, (i) => {
        const jump = jumpStep < 0 && s.position.x >= 9.2;
        if (jump) jumpStep = i;
        const press = jumpStep >= 0 && (i - jumpStep) % 3 === 0 && i - jumpStep >= pressAt;
        return inp({ ...SPRINT, jumpPressed: jump, jumpHeld: jumpStep >= 0, interactPressed: press });
      });
      expect(events).not.toContain('vault');
      expect(s.position.x).toBeLessThanOrEqual(12 - R + 1e-6);
    }
  });

  it('a low box can still be vaulted from a jump', () => {
    const boxes = [floor(-10, 80), box([12.3, 0.5, 0], [0.6, 1, 8])];
    const { pc, s, events } = spawn(boxes, [0, 0, 0]);
    let jumped = false;
    run(pc, 3, (i) => {
      const jump = !jumped && s.position.x >= 10.2;
      if (jump) jumped = true;
      return inp({ ...SPRINT, jumpPressed: jump, jumpHeld: jumped, interactPressed: jumped && i % 2 === 0 && s.position.x < 12 });
    });
    expect(s.position.x).toBeGreaterThan(14);
  });

  it('does not vault through a thin tall panel behind a deep obstacle', () => {
    const boxes = [floor(-10, 80), box([3, 0.5, 0], [2, 1, 8]), box([4.64, 2, 0], [0.08, 4, 8])];
    for (let x = 0.6; x <= 1.65; x += 0.05) {
      const { world, pc, s, events } = spawn(boxes, [x, 0, 0]);
      run(pc, 1.2, (i) => {
        expect(world.isBodyFree(s.position.x, Math.max(s.position.y, 1.1), s.position.z, R, 0.9) || s.position.x < 2).toBe(true);
        return inp({ interactPressed: i === 0 });
      });
      expect(events).not.toContain('vault');
      expect(s.position.x).toBeLessThan(4.6);
    }
  });
});

describe('ledges', () => {
  it('E from the ground gets onto a knee-high lip that is too tall to step up', () => {
    for (const h of [0.33, 0.4, 0.44, 0.5, 0.58]) {
      const { pc, s } = spawn([floor(-10, 80), box([20, h / 2, 0], [20, h, 8])], [0, 0, 0]);
      run(pc, 2.5, (i) => inp({ ...SPRINT, interactPressed: s.position.x > 8.6 && i % 4 === 0 }));
      expect(s.position.y).toBeCloseTo(h, 6);
      expect(s.position.x).toBeGreaterThan(12);
    }
  });

  it('does not mantle through an overhang in front of the wall face', () => {
    const wall = box([5, 0.75, 0], [6, 1.5, 8]);
    const overhang = box([1.8, 2.15, 0], [0.4, 0.3, 8]);
    const start: Vec3Tuple = [2 - 0.5 - R, 0, 0];

    const free = spawn([floor(-10, 80), wall], start);
    run(free.pc, 1, (i) => inp({ interactPressed: i === 0 }));
    expect(free.events).toContain('mantle');

    const blocked = spawn([floor(-10, 80), wall, overhang], start);
    run(blocked.pc, 1, (i) => {
      const p = blocked.s.position;
      expect(blocked.world.isBodyFree(p.x, p.y, p.z, R, blocked.s.height)).toBe(true);
      return inp({ interactPressed: i === 0 });
    });
    expect(blocked.events).not.toContain('mantle');
    expect(blocked.s.position.y).toBe(0);
  });

  it('E during a slide vaults a low obstacle instead of sliding into it', () => {
    const { pc, s, events } = spawn([floor(-40, 80), box([8.3, 0.5, 0], [0.6, 1, 8])], [-12, 0, 0]);
    let slid = false;
    let pressed = false;
    run(pc, 4, () => {
      const slide = !slid && s.position.x >= 3;
      if (slide) slid = true;
      const press = !pressed && s.state === 'slide' && s.position.x >= 6.4;
      if (press) pressed = true;
      return inp({ ...SPRINT, slidePressed: slide, slideHeld: slid && s.position.x < 8, interactPressed: press });
    });
    expect(pressed).toBe(true);
    expect(events).toContain('vault');
    expect(s.position.x).toBeGreaterThan(12);
    expect(s.height).toBe(MovementConfig.standHeight);
  });
});
