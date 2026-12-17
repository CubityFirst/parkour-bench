import { describe, expect, it } from 'vitest';
import type { BoxDef, InputState, PlayerEventName, Vec3Tuple } from '../src/core/types';
import { MovementConfig } from '../src/player/MovementConfig';
import { PlayerController } from '../src/player/PlayerController';
import { CollisionWorld } from '../src/world/CollisionWorld';

const DT = 1 / 120;
/** Yaw that looks down +X (forward = (-sin yaw, 0, -cos yaw)). */
const FACE_X = -Math.PI / 2;
const R = MovementConfig.radius;

function box(center: Vec3Tuple, size: Vec3Tuple, extra: Partial<BoxDef> = {}): BoxDef {
  return { center, size, material: 'roof', ...extra };
}

/** Slab whose top is at y = `top`, spanning x0..x1 and z in [-halfZ, halfZ]. */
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

function spawn(boxes: BoxDef[], position: Vec3Tuple = [0, 0, 0], yaw = FACE_X) {
  const world = new CollisionWorld(boxes);
  const pc = new PlayerController(world);
  pc.respawn(position, yaw);
  const events: PlayerEventName[] = [];
  const names: PlayerEventName[] = [
    'jump',
    'land',
    'footstep',
    'slideStart',
    'slideEnd',
    'wallRunStart',
    'wallRunEnd',
    'wallJump',
    'vault',
    'mantle',
    'respawn',
  ];
  for (const n of names) pc.on(n, () => events.push(n));
  return { world, pc, events, s: pc.snapshot };
}

/** Steps for `seconds`; `script` returns the input for each step (step index, time). */
function run(pc: PlayerController, seconds: number, script: (i: number, t: number) => InputState): void {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) pc.step(DT, script(i, i * DT));
}

const SPRINT = { moveZ: 1, sprint: true };

describe('ground movement', () => {
  it('stands on the floor without sinking or jitter for 5 s', () => {
    const { pc, s } = spawn([floor(-10, 10)]);
    let minY = Infinity;
    let maxY = -Infinity;
    run(pc, 5, () => {
      minY = Math.min(minY, s.position.y);
      maxY = Math.max(maxY, s.position.y);
      return inp();
    });
    expect(minY).toBe(0);
    expect(maxY).toBe(0);
    expect(s.onGround).toBe(true);
    expect(s.state).toBe('ground');
    expect(s.speed).toBe(0);
    expect(s.position.x).toBe(0);
    expect(s.position.z).toBe(0);
  });

  it('cannot walk through a wall', () => {
    const { pc, s } = spawn([floor(-10, 20), box([5.5, 1.5, 0], [1, 3, 20])]);
    run(pc, 5, () => inp({ moveZ: 1 }));
    expect(s.position.x).toBeLessThanOrEqual(5 - R + 1e-6);
    expect(s.position.x).toBeGreaterThan(5 - R - 0.01);
    // Diagonal approach slides along it instead of passing through.
    pc.setLook(FACE_X + 0.6, 0);
    run(pc, 2, () => inp(SPRINT));
    expect(s.position.x).toBeLessThanOrEqual(5 - R + 1e-6);
    expect(Math.abs(s.position.z)).toBeGreaterThan(2);
  });

  it('reaches about sprintSpeed when sprinting and walkSpeed when walking', () => {
    const a = spawn([floor(-10, 200)]);
    run(a.pc, 3, () => inp(SPRINT));
    expect(a.s.speed).toBeGreaterThan(MovementConfig.sprintSpeed - 0.1);
    expect(a.s.speed).toBeLessThan(MovementConfig.sprintSpeed + 0.1);
    expect(a.s.sprinting).toBe(true);
    expect(a.events).toContain('footstep');

    const b = spawn([floor(-10, 200)]);
    run(b.pc, 3, () => inp({ moveZ: 1 }));
    expect(b.s.speed).toBeCloseTo(MovementConfig.walkSpeed, 1);
  });

  it('steps up small lips but not tall ones', () => {
    const a = spawn([floor(-10, 30), box([10, 0.15, 0], [10, 0.3, 20])]);
    run(a.pc, 2, () => inp({ moveZ: 1 }));
    expect(a.s.position.x).toBeGreaterThan(6);
    expect(a.s.position.y).toBeCloseTo(0.3, 6);

    const b = spawn([floor(-10, 30), box([10, 0.3, 0], [10, 0.6, 20])]);
    run(b.pc, 2, () => inp({ moveZ: 1 }));
    expect(b.s.position.x).toBeLessThanOrEqual(5 - R + 1e-6);
    expect(b.s.position.y).toBe(0);
  });
});

describe('jumping', () => {
  /** Sprint along +X from x = -20 and jump at the edge (x = 0) of the first roof. */
  function gapRun(gap: number) {
    const ctx = spawn([floor(-40, 0), floor(gap, gap + 40)], [-20, 0, 0]);
    let jumped = false;
    run(ctx.pc, 6, () => {
      const jump = !jumped && ctx.s.position.x >= -0.25;
      if (jump) jumped = true;
      return inp({ ...SPRINT, jumpHeld: jumped, jumpPressed: jump });
    });
    return ctx;
  }

  it('flat sprint jump clears a 4.5 m gap', () => {
    const { s, events } = gapRun(4.5);
    expect(events).toContain('jump');
    expect(events).toContain('land');
    expect(events).not.toContain('mantle');
    expect(s.onGround).toBe(true);
    expect(s.position.y).toBe(0);
    expect(s.position.x).toBeGreaterThan(4.5);
  });

  it('flat sprint jump does not clear an 8 m gap', () => {
    const { s } = gapRun(8);
    expect(s.position.y).toBeLessThan(-20);
    expect(s.onGround).toBe(false);
  });

  it('keeps horizontal momentum through a jump', () => {
    const { pc, s } = spawn([floor(-10, 200)]);
    run(pc, 2, () => inp(SPRINT));
    let minSpeed = Infinity;
    run(pc, 1.5, (i) => {
      minSpeed = Math.min(minSpeed, s.speed);
      return inp({ ...SPRINT, jumpHeld: true, jumpPressed: i === 0 });
    });
    expect(minSpeed).toBeGreaterThan(MovementConfig.sprintSpeed - 0.2);
  });

  it('tap jump is lower than a held jump', () => {
    const apex = (holdSteps: number) => {
      const { pc, s } = spawn([floor(-10, 10)]);
      let max = 0;
      run(pc, 1.5, (i) => {
        max = Math.max(max, s.position.y);
        return inp({ jumpPressed: i === 0, jumpHeld: i < holdSteps });
      });
      expect(s.onGround).toBe(true);
      return max;
    };
    const tap = apex(4);
    const held = apex(1000);
    expect(held).toBeGreaterThan(1.15);
    expect(held).toBeLessThan(1.4);
    expect(tap).toBeGreaterThan(0.2);
    expect(tap).toBeLessThan(held - 0.4);
  });

  it('coyote jump works shortly after leaving an edge, but not long after', () => {
    const attempt = (delay: number) => {
      const ctx = spawn([floor(-40, 0)], [-3, 0, 0]);
      let leftAt = -1;
      let pressed = false;
      let maxY = 0;
      run(ctx.pc, 1.5, (_i, t) => {
        if (leftAt < 0 && !ctx.s.onGround) leftAt = t;
        maxY = Math.max(maxY, ctx.s.position.y);
        const press = !pressed && leftAt >= 0 && t - leftAt >= delay;
        if (press) pressed = true;
        return inp({ moveZ: 1, jumpPressed: press, jumpHeld: pressed });
      });
      return { ...ctx, maxY };
    };
    const good = attempt(0.07);
    expect(good.events).toContain('jump');
    expect(good.maxY).toBeGreaterThan(0.8);
    const late = attempt(0.3);
    expect(late.events).not.toContain('jump');
    expect(late.maxY).toBe(0);
  });

  it('buffers a jump pressed just before landing', () => {
    const { pc, s, events } = spawn([floor(-10, 10)], [0, 0.6, 0]);
    // Falling from 0.6 m takes ~0.21 s; press jump ~0.08 s before touchdown.
    run(pc, 1, (_i, t) => inp({ jumpPressed: Math.abs(t - 0.14) < DT / 2, jumpHeld: t >= 0.14 }));
    expect(events.filter((e) => e === 'jump').length).toBe(1);
    expect(s.position.y).toBeGreaterThanOrEqual(0);
  });

  it('bumps its head on a low ceiling', () => {
    const { pc, s } = spawn([floor(-10, 10), box([0, 2.7, 0], [6, 1, 6])]);
    let maxY = 0;
    run(pc, 1.5, (i) => {
      maxY = Math.max(maxY, s.position.y);
      return inp({ jumpPressed: i === 0, jumpHeld: true });
    });
    expect(maxY).toBeLessThanOrEqual(2.2 - MovementConfig.standHeight + 1e-6);
    expect(s.onGround).toBe(true);
  });
});

describe('tunnelling', () => {
  it('falling at terminal velocity onto a 0.2 m slab does not tunnel', () => {
    const { pc, s } = spawn([box([0, -0.1, 0], [10, 0.2, 10])], [0, 400, 0]);
    let maxFall = 0;
    let impact = 0;
    pc.on('land', (e) => (impact = e.impact));
    run(pc, 14, () => {
      maxFall = Math.max(maxFall, -s.velocity.y);
      return inp();
    });
    expect(maxFall).toBeCloseTo(MovementConfig.terminalVelocity, 6);
    expect(impact).toBeCloseTo(MovementConfig.terminalVelocity, 6);
    expect(s.onGround).toBe(true);
    expect(s.position.y).toBe(0);
  });

  it('sprinting (and sliding) at a 0.2 m thick wall does not tunnel', () => {
    const boxes = [floor(-10, 40), box([20, 1.5, 0], [0.2, 3, 20])];
    const a = spawn(boxes);
    run(a.pc, 5, () => inp(SPRINT));
    expect(a.s.position.x).toBeLessThanOrEqual(19.9 - R + 1e-6);
    expect(a.s.position.x).toBeGreaterThan(19.9 - R - 0.01);

    const b = spawn(boxes);
    run(b.pc, 5, (_i, t) => inp({ ...SPRINT, slideHeld: t > 1.2, slidePressed: Math.abs(t - 1.2) < DT / 2 }));
    expect(b.events).toContain('slideStart');
    expect(b.s.position.x).toBeLessThanOrEqual(19.9 - R + 1e-6);
  });

  it('a 60 m/s body is still stopped by a thin wall', () => {
    const world = new CollisionWorld([floor(-10, 40), box([20, 1.5, 0], [0.2, 3, 20])]);
    const pc = new PlayerController(world, { sprintSpeed: 60, groundAccel: 600 });
    pc.respawn([0, 0, 0], FACE_X);
    run(pc, 2, () => inp(SPRINT));
    expect(pc.snapshot.position.x).toBeLessThanOrEqual(19.9 - R + 1e-6);
  });
});

describe('slide', () => {
  it('fits under a 1.1 m high opening and comes out the other side standing', () => {
    // Overhang from x = 12..15 with its underside 1.1 m above the floor.
    const boxes = [floor(-10, 80), box([13.5, 1.6, 0], [3, 1, 20])];

    const walker = spawn(boxes);
    run(walker.pc, 4, () => inp(SPRINT));
    expect(walker.s.position.x).toBeLessThanOrEqual(12 - R + 1e-6);

    const { pc, s, events } = spawn(boxes);
    let pressed = false;
    let heightUnder = 0;
    let speedUnder = 0;
    run(pc, 5, () => {
      const press = !pressed && s.position.x >= 9;
      if (press) pressed = true;
      if (s.position.x > 12.5 && s.position.x < 14.5) {
        heightUnder = s.height;
        speedUnder = s.speed;
        expect(s.state).toBe('slide');
      }
      return inp({ ...SPRINT, slidePressed: press });
    });
    expect(events).toContain('slideStart');
    expect(events).toContain('slideEnd');
    expect(heightUnder).toBe(MovementConfig.slideHeight);
    expect(speedUnder).toBeGreaterThan(8);
    expect(s.position.x).toBeGreaterThan(16);
    expect(s.height).toBe(MovementConfig.standHeight);
    expect(s.state).toBe('ground');
    expect(s.eyeHeight).toBeCloseTo(MovementConfig.standEye, 2);
  });

  it('a slide that stops under a low ceiling can still crawl out', () => {
    // 40 m long low ceiling: no slide can carry through it.
    const boxes = [floor(-10, 500), box([32, 1.6, 0], [40, 1, 20])];
    const { pc, s, world } = spawn(boxes);
    let pressed = false;
    let stoppedUnder = false;
    run(pc, 40, (_i, t) => {
      const press = !pressed && s.position.x >= 9;
      if (press) pressed = true;
      const under = s.position.x > 12 - R && s.position.x < 52 + R;
      if (under) {
        expect(s.height).toBe(MovementConfig.slideHeight);
        if (s.speed < 0.01) stoppedUnder = true;
      }
      // Never embedded in geometry at any point.
      expect(world.isBodyFree(s.position.x, s.position.y, s.position.z, R, s.height)).toBe(true);
      // Let go of everything between t = 3 s and t = 6 s so the slide really dies under the ceiling.
      const idle = t > 3 && t < 6;
      return inp(idle ? {} : { ...SPRINT, slidePressed: press, jumpPressed: under && _i % 23 === 0 });
    });
    expect(stoppedUnder).toBe(true);
    expect(s.position.x).toBeGreaterThan(53);
    expect(s.height).toBe(MovementConfig.standHeight);
    expect(s.state).toBe('ground');
  });

  it('jumping out of a slide keeps the momentum', () => {
    const { pc, s, events } = spawn([floor(-10, 200)]);
    run(pc, 1.5, () => inp(SPRINT));
    run(pc, 0.3, (i) => inp({ ...SPRINT, slidePressed: i === 0 }));
    expect(s.state).toBe('slide');
    const before = s.speed;
    expect(before).toBeGreaterThan(MovementConfig.sprintSpeed);
    let fromSlide = false;
    pc.on('jump', (e) => (fromSlide = e.fromSlide));
    run(pc, 0.2, (i) => inp({ ...SPRINT, jumpPressed: i === 0, jumpHeld: true }));
    expect(events).toContain('jump');
    expect(fromSlide).toBe(true);
    expect(s.state).toBe('air');
    expect(s.height).toBe(MovementConfig.standHeight);
    expect(s.speed).toBeGreaterThan(before - 0.2);
  });
});

describe('wall run', () => {
  /** Roof A (x < 0), a `gap` wide hole, roof B. Optional wall along the hole at z = 1 (to the right when running +X). */
  function wallGap(gap: number, withWall: boolean, wallRun = true) {
    const boxes = [floor(-40, 0), floor(gap, gap + 40)];
    if (withWall) boxes.push(box([gap / 2, 2, 1.5], [gap + 20, 10, 1], { wallRun }));
    const ctx = spawn(boxes, [-15, 0, 1 - R - 0.1]);
    let jumped = false;
    let side = 0;
    ctx.pc.on('wallRunStart', (e) => (side = e.side));
    run(ctx.pc, 5, () => {
      const jump = !jumped && ctx.s.position.x >= -0.4;
      if (jump) jumped = true;
      return inp({ ...SPRINT, jumpHeld: jumped, jumpPressed: jump });
    });
    return { ...ctx, side: () => side };
  }

  it('crosses a 10 m gap beside a wallRun wall', () => {
    const { s, events, side } = wallGap(10, true);
    expect(events).toContain('wallRunStart');
    expect(events).toContain('wallRunEnd');
    expect(side()).toBe(1);
    expect(s.onGround).toBe(true);
    expect(s.position.y).toBe(0);
    expect(s.position.x).toBeGreaterThan(10);
  });

  it('fails the same gap without the wall, or with a wall that is not runnable', () => {
    const none = wallGap(10, false);
    expect(none.events).not.toContain('wallRunStart');
    expect(none.s.position.y).toBeLessThan(-20);

    const plain = wallGap(10, true, false);
    expect(plain.events).not.toContain('wallRunStart');
    expect(plain.s.position.y).toBeLessThan(-20);
  });

  it('runs at least 12 m along a wall and is limited in duration', () => {
    const boxes = [floor(-40, 0), box([40, 2, 1.5], [120, 10, 1], { wallRun: true })];
    const { pc, s } = spawn(boxes, [-15, 0, 1 - R - 0.1]);
    let jumped = false;
    let startX = NaN;
    let endX = NaN;
    let startT = 0;
    let endT = 0;
    let t = 0;
    pc.on('wallRunStart', () => {
      startX = s.position.x;
      startT = t;
    });
    pc.on('wallRunEnd', () => {
      if (Number.isNaN(endX)) {
        endX = s.position.x;
        endT = t;
      }
    });
    run(pc, 4, (_i, time) => {
      t = time;
      const jump = !jumped && s.position.x >= -0.4;
      if (jump) jumped = true;
      return inp({ ...SPRINT, jumpHeld: jumped, jumpPressed: jump });
    });
    expect(endX - startX).toBeGreaterThan(12);
    expect(endT - startT).toBeLessThanOrEqual(MovementConfig.wallRunMaxTime + 2 * DT);
    expect(s.position.y).toBeLessThan(-5);
  });

  it('wall jump goes up and away and keeps the along-wall speed', () => {
    const boxes = [floor(-40, 0), box([40, 2, 1.5], [120, 10, 1], { wallRun: true })];
    const { pc, s, events } = spawn(boxes, [-15, 0, 1 - R - 0.1]);
    let jumped = false;
    run(pc, 2.2, () => {
      const jump = !jumped && s.position.x >= -0.4;
      if (jump) jumped = true;
      return inp({ ...SPRINT, jumpHeld: jumped, jumpPressed: jump });
    });
    expect(s.state).toBe('wallrun');
    expect(s.wallSide).toBe(1);
    const along = s.velocity.x;
    pc.step(DT, inp({ ...SPRINT, jumpPressed: true, jumpHeld: true }));
    expect(events).toContain('wallJump');
    expect(s.state).toBe('air');
    expect(s.velocity.y).toBeGreaterThan(MovementConfig.wallJumpUp - 0.5);
    expect(s.velocity.z).toBeLessThan(-MovementConfig.wallJumpAway + 0.5);
    expect(s.velocity.x).toBeGreaterThan(along - 0.1);
  });

  it('cannot be re-attached to the same wall to gain height indefinitely', () => {
    // Endless wall, nothing below: spam wall jumps while steering back into the wall.
    const boxes = [floor(-40, 0), box([1000, 0, 1.5], [2100, 400, 1], { wallRun: true })];
    const { pc, s, events } = spawn(boxes, [-15, 0, 1 - R - 0.1]);
    let jumped = false;
    let maxY = 0;
    let attachedFor = 0;
    run(pc, 40, () => {
      maxY = Math.max(maxY, s.position.y);
      attachedFor = s.state === 'wallrun' ? attachedFor + DT : 0;
      const first = !jumped && s.position.x >= -0.4;
      if (first) jumped = true;
      const wallJump = attachedFor > 0.25;
      // Forward + strafe right (toward the wall) to steer back onto it after every jump.
      return inp({ ...SPRINT, moveX: 1, jumpHeld: jumped, jumpPressed: first || wallJump });
    });
    const starts = events.filter((e) => e === 'wallRunStart').length;
    expect(events).toContain('wallJump');
    expect(starts).toBeGreaterThan(1); // it did re-attach...
    expect(maxY).toBeLessThan(5); // ...but never climbed
    expect(s.position.y).toBeLessThan(-30); // and lost height overall
  });

  it('cannot climb by bouncing between two facing walls', () => {
    const boxes = [
      floor(-40, 0),
      box([1000, 0, 2.5], [2100, 400, 1], { wallRun: true }), // face at z = 2
      box([1000, 0, -2.5], [2100, 400, 1], { wallRun: true }), // face at z = -2
    ];
    const { pc, s } = spawn(boxes, [-15, 0, 2 - R - 0.1]);
    let jumped = false;
    let maxY = 0;
    let attachedFor = 0;
    run(pc, 40, () => {
      maxY = Math.max(maxY, s.position.y);
      attachedFor = s.state === 'wallrun' ? attachedFor + DT : 0;
      const first = !jumped && s.position.x >= -0.4;
      if (first) jumped = true;
      return inp({ ...SPRINT, jumpHeld: jumped, jumpPressed: first || attachedFor > 0.2 });
    });
    expect(maxY).toBeLessThan(9);
    expect(s.position.y).toBeLessThan(-30);
  });
});

describe('vault and mantle', () => {
  it('vaults over a 1.0 m high, 0.6 m deep box with E', () => {
    const boxes = [floor(-10, 60), box([8, 0.5, 0], [0.6, 1, 6])];

    const blocked = spawn(boxes);
    run(blocked.pc, 3, () => inp(SPRINT));
    expect(blocked.events).not.toContain('vault');
    expect(blocked.s.position.x).toBeLessThanOrEqual(7.7 - R + 1e-6);

    const { pc, s, events, world } = spawn(boxes);
    let pressed = false;
    let exitSpeed = -1;
    let wasVaulting = false;
    let maxProgress = 0;
    run(pc, 3, () => {
      if (s.state === 'vault') {
        wasVaulting = true;
        maxProgress = Math.max(maxProgress, s.actionProgress);
      } else if (wasVaulting && exitSpeed < 0) {
        exitSpeed = s.speed;
        expect(world.isBodyFree(s.position.x, s.position.y, s.position.z, R, s.height)).toBe(true);
      }
      const press = !pressed && s.position.x >= 6.6;
      if (press) pressed = true;
      return inp({ ...SPRINT, interactPressed: press });
    });
    expect(events).toContain('vault');
    expect(maxProgress).toBeGreaterThan(0.8);
    expect(exitSpeed).toBeGreaterThanOrEqual(MovementConfig.vaultExitSpeedMin - 0.2);
    expect(s.position.x).toBeGreaterThan(12);
    expect(s.position.y).toBe(0);
    expect(s.onGround).toBe(true);
  });

  it('vaults from a standstill with at least vaultExitSpeedMin', () => {
    const { pc, s, events } = spawn([floor(-10, 60), box([1.2, 0.5, 0], [0.6, 1, 6])]);
    let exit = -1;
    run(pc, 1, (i) => {
      if (exit < 0 && i > 0 && s.state !== 'vault') exit = s.speed;
      return inp({ interactPressed: i === 0 });
    });
    expect(events).toContain('vault');
    expect(exit).toBeGreaterThan(MovementConfig.vaultExitSpeedMin - 0.5);
    expect(s.position.x).toBeGreaterThan(1.5 + R);
  });

  it('E does not vault (or climb) a 3 m wall', () => {
    const { pc, s, events } = spawn([floor(-10, 60), box([8.5, 1.5, 0], [1, 3, 6])]);
    run(pc, 3, (i) => inp({ ...SPRINT, interactPressed: i % 6 === 0 }));
    expect(events).not.toContain('vault');
    expect(events).not.toContain('mantle');
    expect(s.position.x).toBeLessThanOrEqual(8 - R + 1e-6);
    expect(s.position.y).toBe(0);
  });

  it('E does not vault an obstacle that is too deep or has no landing room', () => {
    const deep = spawn([floor(-10, 60), box([3, 0.5, 0], [4, 1, 6], { noMantle: true })]);
    run(deep.pc, 1, (i) => inp({ moveZ: 1, interactPressed: i % 6 === 0 }));
    expect(deep.events).not.toContain('vault');

    // Low box with a tall wall right behind it.
    const walled = spawn([floor(-10, 60), box([1.2, 0.5, 0], [0.6, 1, 6], { noMantle: true }), box([2, 2, 0], [1, 4, 6])]);
    run(walled.pc, 1, (i) => inp({ moveZ: 1, interactPressed: i % 6 === 0 }));
    expect(walled.events).not.toContain('vault');
    expect(walled.s.position.x).toBeLessThanOrEqual(0.9 - R + 1e-6);
  });

  it('mantles onto a ledge 1.8 m above the feet', () => {
    // Platform top at 1.8 m: higher than a jump (apex ~1.29 m), so only a mantle gets up there.
    const { pc, s, events, world } = spawn([floor(-10, 60), box([8, 0.9, 0], [6, 1.8, 10])]);
    let jumped = false;
    let sawMantle = false;
    run(pc, 3, () => {
      if (s.state === 'mantle') sawMantle = true;
      else expect(world.isBodyFree(s.position.x, s.position.y, s.position.z, R, s.height)).toBe(true);
      const jump = !jumped && s.position.x >= 4.2;
      if (jump) jumped = true;
      return inp({ moveZ: s.position.x < 7 ? 1 : 0, jumpPressed: jump, jumpHeld: jumped });
    });
    expect(events).toContain('mantle');
    expect(sawMantle).toBe(true);
    expect(s.onGround).toBe(true);
    expect(s.position.y).toBeCloseTo(1.8, 9);
    expect(s.position.x).toBeGreaterThan(5 + R);
  });

  it('E mantles a ledge from the ground, but not a noMantle box and not without headroom', () => {
    const ok = spawn([floor(-10, 60), box([4, 0.9, 0], [6, 1.8, 10])], [1 - R, 0, 0]);
    run(ok.pc, 1, (i) => inp({ interactPressed: i === 0 }));
    expect(ok.events).toContain('mantle');
    expect(ok.s.position.y).toBeCloseTo(1.8, 9);
    expect(ok.s.onGround).toBe(true);

    const flagged = spawn([floor(-10, 60), box([4, 0.9, 0], [6, 1.8, 10], { noMantle: true })], [1 - R, 0, 0]);
    run(flagged.pc, 1, (i) => inp({ interactPressed: i === 0 }));
    expect(flagged.events).not.toContain('mantle');
    expect(flagged.s.position.y).toBe(0);

    // Ceiling 1 m above the ledge: no standing room on top.
    const low = spawn([floor(-10, 60), box([4, 0.9, 0], [6, 1.8, 10]), box([4, 3.3, 0], [6, 1, 10])], [1 - R, 0, 0]);
    run(low.pc, 1, (i) => inp({ moveZ: 1, interactPressed: i === 0, jumpPressed: i === 20, jumpHeld: i >= 20 }));
    expect(low.events).not.toContain('mantle');
    expect(low.s.position.y).toBe(0);
  });

  it('a sprint jump that just misses an edge is recovered by the mantle', () => {
    // 6.3 m gap: slightly further than a flat sprint jump carries.
    const ctx = spawn([floor(-40, 0), floor(6.3, 40)], [-20, 0, 0]);
    let jumped = false;
    run(ctx.pc, 5, () => {
      const jump = !jumped && ctx.s.position.x >= -0.1;
      if (jump) jumped = true;
      return inp({ ...SPRINT, jumpHeld: jumped, jumpPressed: jump });
    });
    expect(ctx.s.onGround).toBe(true);
    expect(ctx.s.position.y).toBe(0);
    expect(ctx.s.position.x).toBeGreaterThan(6.3);
  });
});

describe('controller', () => {
  it('respawn zeroes velocity and state', () => {
    const { pc, s, events } = spawn([floor(-10, 200)]);
    run(pc, 1.5, () => inp(SPRINT));
    run(pc, 0.2, (i) => inp({ ...SPRINT, slidePressed: i === 0, slideHeld: true }));
    expect(s.state).toBe('slide');
    pc.addLook(0.4, 0.3);
    events.length = 0;
    pc.respawn([2, 0, 3], 1.25);
    expect(events).toEqual(['respawn']);
    expect(s.position).toEqual({ x: 2, y: 0, z: 3 });
    expect(s.velocity).toEqual({ x: 0, y: 0, z: 0 });
    expect(s.speed).toBe(0);
    expect(s.state).toBe('ground');
    expect(s.onGround).toBe(true);
    expect(s.height).toBe(MovementConfig.standHeight);
    expect(s.eyeHeight).toBe(MovementConfig.standEye);
    expect(s.yaw).toBe(1.25);
    expect(s.pitch).toBe(0);
    expect(s.wallSide).toBe(0);
    expect(s.actionProgress).toBe(0);
    // A jump buffered before the respawn must not fire afterwards.
    run(pc, 0.5, () => inp());
    expect(events).toEqual(['respawn']);
    expect(s.position).toEqual({ x: 2, y: 0, z: 3 });

    // Respawning mid-air (mid wall run / vault) also clears everything.
    pc.respawn([0, 30, 0], 0);
    expect(s.state).toBe('air');
    expect(s.velocity.y).toBe(0);
  });

  it('clamps pitch', () => {
    const { pc, s } = spawn([floor(-10, 10)]);
    pc.addLook(0, 10);
    expect(s.pitch).toBeLessThan(Math.PI / 2);
    pc.addLook(0, -20);
    expect(s.pitch).toBeGreaterThan(-Math.PI / 2);
  });

  it('gives identical results regardless of how the caller batches steps', () => {
    const boxes = [
      floor(-40, 0),
      floor(4.5, 40),
      box([14, 0.5, 0], [0.6, 1, 6]),
      box([24, 1.6, 0], [3, 1, 20]),
      floor(44.5, 90),
    ];
    const total = 120 * 8;
    const script = (i: number): InputState => {
      const t = i * DT;
      return inp({
        ...SPRINT,
        moveX: t > 6.5 && t < 7 ? 1 : 0,
        jumpPressed: i === 255 || i === 700,
        jumpHeld: (i >= 255 && i < 330) || (i >= 700 && i < 710),
        interactPressed: i % 9 === 0 && t > 3 && t < 4.5,
        slidePressed: i === 560,
        slideHeld: i >= 560 && i < 600,
      });
    };
    // Simulates a render loop: variable frame times feed an accumulator that emits fixed steps.
    const simulate = (frameTimes: () => number) => {
      const { pc, s } = spawn(boxes, [-20, 0, 0]);
      let acc = 0;
      let i = 0;
      while (i < total) {
        acc += frameTimes();
        while (acc >= DT - 1e-12 && i < total) {
          pc.step(DT, script(i++));
          acc -= DT;
        }
      }
      return { ...s.position, vx: s.velocity.x, vy: s.velocity.y, state: s.state };
    };
    const at120 = simulate(() => DT);
    const at30 = simulate(() => 1 / 30);
    let seed = 7;
    const jittery = simulate(() => {
      seed = (seed * 16807) % 2147483647;
      return 0.002 + (seed / 2147483647) * 0.05;
    });
    expect(at30).toEqual(at120);
    expect(jittery).toEqual(at120);
    // The scripted run actually went somewhere.
    expect(at120.x).toBeGreaterThan(20);
  });
});
