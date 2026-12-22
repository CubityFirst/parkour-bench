import { describe, expect, it } from 'vitest';
import type { PlayerStateName } from '../src/player/PlayerController';
import { TUNING } from '../src/player/tuning';
import type { Zipline } from '../src/world/types';
import { FLOOR, Sandbox, STEP, type BoxSpec } from './harness';

const DEG = Math.PI / 180;
/** Two roofs with a gap in front of z = -10. */
const roof = (from: number, to: number, y1 = 0): BoxSpec => ({ z: (from + to) / 2, y0: y1 - 30, y1, w: 40, d: from - to });

const running = (specs: BoxSpec[], seconds = 1.5): Sandbox => new Sandbox([FLOOR, ...specs]).sprint().run(seconds);

describe('jump', () => {
  function apex(holdSeconds: number): number {
    const box = running([]).hold({ jumpHeld: true });
    let peak = 0;
    box.run(1, () => {
      peak = Math.max(peak, box.player.position.y);
      if (box.player.stateTime >= holdSeconds) box.hold({ jumpHeld: false });
    });
    return peak;
  }

  it('gets higher the longer the key is held', () => {
    const heights = [0, 0.06, 0.12, 0.2, 0.4].map(apex);
    for (let i = 1; i < heights.length; i++) expect(heights[i]).toBeGreaterThan(heights[i - 1] + 0.04);
    expect(heights[0]).toBeGreaterThan(0.55);
    expect(heights.at(-1)).toBeLessThan(1.6);
  });

  it('keeps the horizontal speed', () => {
    const box = running([]);
    const { speed } = box.player;
    box.hold({ jumpHeld: true }).run(0.3);
    expect(box.player.speed).toBeCloseTo(speed);
  });

  it('still works shortly after running off an edge, but not later', () => {
    const jumpAfter = (delay: number): boolean => {
      const box = new Sandbox([roof(12, -10)]).sprint();
      box.until(() => box.player.state === 'air');
      box.run(delay).hold({ jumpHeld: true }).step();
      return box.count('jump') === 1 && box.player.velocity.y > 7;
    };
    expect(jumpAfter(TUNING.jump.coyoteTime - 0.02)).toBe(true);
    expect(jumpAfter(TUNING.jump.coyoteTime + 0.04)).toBe(false);
  });

  it('keeps the push of a ramp for the coyote time', () => {
    const box = running([{ z: -20, y1: 1.15, yLow: 0, w: 5, d: 4.8 }]);
    box.until(() => box.player.state === 'air');
    box.run(0.05).hold({ jumpHeld: true }).step();
    expect(box.player.velocity.y).toBeGreaterThan(TUNING.jump.speed + 1);
  });

  it('is remembered when pressed just before landing', () => {
    const box = running([]).hold({ jumpHeld: true }).step().hold({ jumpHeld: false });
    box.until(() => box.player.velocity.y < 0 && box.player.position.y < 0.3);
    box.hold({ jumpHeld: true }).run(0.25);
    expect(box.count('jump')).toBe(2);
  });

  it('does not repeat while the key stays down', () => {
    const box = running([]).hold({ jumpHeld: true }).run(3);
    expect(box.count('jump')).toBe(1);
  });
});

describe('slide', () => {
  it('lowers the body, starts fast and slows down', () => {
    const box = running([]);
    const { speed } = box.player;
    box.hold({ crouchHeld: true }).step(2);
    expect(box.player.state).toBe('slide');
    expect(box.player.physics.height).toBe(TUNING.body.slideHeight);
    expect(box.player.speed).toBeGreaterThan(speed);
    box.run(0.9);
    expect(box.player.speed).toBeLessThan(speed);
    box.until(() => box.player.state === 'ground', 3);
    expect(box.count('slideEnd')).toBe(1);
  });

  it('cannot be chained for free speed', () => {
    const box = running([]);
    let fastest = 0;
    box.run(6, () => {
      box.hold({ crouchHeld: Math.floor(box.time * 5) % 2 === 0 });
      fastest = Math.max(fastest, box.player.speed);
    });
    expect(fastest).toBeLessThanOrEqual(TUNING.slide.boostCap);
  });

  it('can be jumped out of, with the slide key still down', () => {
    const box = running([]).hold({ crouchHeld: true }).run(0.2).hold({ jumpHeld: true }).step();
    expect(box.player.state).toBe('air');
    expect(box.player.velocity.y).toBeGreaterThan(7);
    expect(box.player.physics.height).toBe(TUNING.body.standHeight);
    expect(box.count('slideEnd')).toBe(1);
  });

  it('does not stand up into a ceiling and never gets stuck in a tunnel', () => {
    const tunnel: BoxSpec = { z: -28, y0: 1.2, y1: 2.4, w: 12, d: 16 };
    for (const hold of [0.1, 0.5, 1.2]) {
      const box = running([tunnel], 1.6);
      box.until(() => box.player.position.z < -17);
      box.hold({ crouchHeld: true }).run(hold).hold({ crouchHeld: false });
      expect(box.until(() => box.player.position.z < -37, 6)).toBe(true);
      expect(box.player.physics.height).toBe(TUNING.body.standHeight);
    }
  });

  it('starts on landing when the key is pressed in the air', () => {
    const box = running([]).hold({ jumpHeld: true }).run(0.3).hold({ crouchHeld: true });
    box.until(() => box.count('land') > 0);
    expect(box.player.state).toBe('slide');
  });
});

describe('wall run', () => {
  /** A long gap with a wall on one side; the runner jumps at it with the given view angle. */
  function atWall(side: 1 | -1, degrees = 12, distance = 1.6): Sandbox {
    const wall: BoxSpec = { x: side * (distance + 0.5), z: -60, y0: -20, y1: 12, w: 1, d: 100 };
    // Starts to the side, so that every view angle reaches the edge at the same spot.
    const box = new Sandbox([roof(12, -10), wall]).place(-side * 9 * Math.tan(degrees * DEG), 0, -1);
    box.sprint(-side * degrees * DEG);
    box.until(() => box.player.position.z < -9.6);
    return box.hold({ jumpHeld: true });
  }

  it.each([1, -1] as const)('works on both sides (%i)', (side) => {
    const box = atWall(side);
    expect(box.until(() => box.player.state === 'wallRun', 1)).toBe(true);
    expect(box.player.wallSide).toBe(side);
    const z = box.player.position.z;
    box.sprint(0).until(() => box.player.state !== 'wallRun');
    expect(z - box.player.position.z).toBeGreaterThan(12);
  });

  it('draws a runner who jumps straight past a guide panel towards it, but not to any other wall', () => {
    const jumpPast = (guide: boolean, strafe = 0): Sandbox => {
      const wall: BoxSpec = { x: 2.55 + 0.5, z: -60, y0: -20, y1: 12, w: 1, d: 100, guide };
      const box = new Sandbox([roof(12, -10), wall]).place(0, 0, -1).sprint();
      box.until(() => box.player.position.z < -9.6);
      return box.hold({ jumpHeld: true, strafe }).run(0.9);
    };
    expect(jumpPast(true).player.state).toBe('wallRun');
    expect(jumpPast(false).count('wallRunStart')).toBe(0);
    expect(jumpPast(true, -1).count('wallRunStart')).toBe(0);
  });

  it('never makes the approach to a guide panel too steep or the runner faster', () => {
    for (const degrees of [0, 8, 16]) {
      for (const strafe of [0, 1]) {
        const wall: BoxSpec = { x: 2.7 + 0.5, z: -60, y0: -20, y1: 12, w: 1, d: 100, guide: true };
        // Every run reaches the edge at the same spot.
        const box = new Sandbox([roof(12, -10), wall]).place(-8.6 * Math.tan(degrees * DEG), 0, -1);
        box.hold({ forward: 1, yaw: -degrees * DEG });
        box.until(() => box.player.position.z < -9.6);
        box.hold({ jumpHeld: true, strafe });
        const speed = box.player.speed;
        const caught = box.until(() => box.player.speed > speed + 0.8 || box.player.state === 'wallRun', 1);
        expect(caught && box.player.state, `${degrees} degrees, strafe ${strafe}`).toBe('wallRun');
      }
    }
  });

  it('forgives a view turned up to 40 degrees into the wall', () => {
    for (const degrees of [4, 20, 30, 40]) {
      const box = atWall(1, degrees);
      expect(box.until(() => box.player.state === 'wallRun', 1), `${degrees} degrees`).toBe(true);
    }
  });

  it('ignores a wall that lies across the view, even when approached diagonally', () => {
    const box = new Sandbox([roof(12, -10), { z: -14.5, y0: -20, y1: 12, w: 90, d: 1 }]).place(-9, 0, 0);
    box.sprint(0).hold({ strafe: 1 });
    box.until(() => box.player.position.z < -9.6);
    box.hold({ jumpHeld: true }).run(0.8);
    expect(box.count('wallRunStart')).toBe(0);
  });

  it('ends after a limited time, and the same wall cannot be used again before landing', () => {
    const box = atWall(1);
    box.until(() => box.player.state === 'wallRun', 1);
    const start = box.time;
    box.sprint(0).until(() => box.player.state !== 'wallRun');
    expect(box.time - start).toBeLessThanOrEqual(TUNING.wallRun.maxDuration + 2 * STEP);
    box.sprint(-15 * DEG).run(1.5);
    expect(box.count('wallRunStart')).toBe(1);

    // Jumping off and steering straight back does not help either.
    const again = atWall(1);
    again.until(() => again.player.state === 'wallRun', 1);
    again.sprint(0).hold({ jumpHeld: false }).run(0.3).hold({ jumpHeld: true }).step();
    again.sprint(-40 * DEG).hold({ strafe: 1 }).run(1.2);
    expect(again.player.position.x).toBeGreaterThan(1);
    expect(again.count('wallRunStart')).toBe(1);
  });

  it('jumps away from the wall, also shortly after it has ended', () => {
    const box = atWall(1);
    box.until(() => box.player.state === 'wallRun', 1);
    box.sprint(0).hold({ jumpHeld: false }).run(0.5).hold({ jumpHeld: true }).step();
    expect(box.count('wallJump')).toBe(1);
    expect(box.player.velocity.x).toBeLessThan(-2);
    expect(box.player.velocity.y).toBeGreaterThan(6);

    const late = atWall(1);
    late.until(() => late.player.state === 'wallRun', 1);
    late.sprint(0).hold({ jumpHeld: false }).until(() => late.player.state !== 'wallRun');
    late.run(0.1).hold({ jumpHeld: true }).step();
    expect(late.count('wallJump')).toBe(1);
  });

  it('lets go when the player pulls back', () => {
    const box = atWall(1);
    box.until(() => box.player.state === 'wallRun', 1);
    box.hold({ forward: -1 }).step();
    expect(box.player.state).toBe('air');
  });

  it('does not allow climbing between two walls', () => {
    const shaft: BoxSpec[] = [-1, 1].map((side) => ({ x: side * 2.4, z: -200, y0: -20, y1: 80, w: 1, d: 400 }));
    let highest = 0;
    for (const wait of [0.05, 0.15, 0.3, 0.6]) {
      for (const swing of [15, 30, 45]) {
        const box = new Sandbox([FLOOR, ...shaft]).sprint(-14 * DEG).run(0.6).hold({ jumpHeld: true });
        box.run(12, () => {
          const { player } = box;
          box.hold({ jumpHeld: false });
          if (player.state === 'wallRun' && player.stateTime > wait) {
            box.hold({ jumpHeld: true, yaw: player.wallSide * swing * DEG });
          }
          highest = Math.max(highest, player.position.y);
        });
      }
    }
    expect(highest).toBeGreaterThan(3);
    expect(highest).toBeLessThan(5.6);
  });
});

describe('vault', () => {
  const crate = (height = 1.05, depth = 0.95): BoxSpec => ({ z: -20, y1: height, w: 8, d: depth });

  function vaultFrom(distance: number, specs: BoxSpec[]): { box: Sandbox; fastestRise: number; slowest: number } {
    const box = running(specs, 1);
    box.until(() => box.player.position.z <= -19.5 + distance);
    let fastestRise = 0;
    let slowest = Infinity;
    box.hold({ interactHeld: true }).step().hold({ interactHeld: false });
    box.run(1, () => {
      fastestRise = Math.max(fastestRise, box.player.velocity.y);
      if (box.player.position.z > -22) slowest = Math.min(slowest, box.player.speed);
    });
    return { box, fastestRise, slowest };
  }

  it('carries the speed over the obstacle', () => {
    for (const distance of [2, 3, 4, 5]) {
      const { box, slowest } = vaultFrom(distance, [crate()]);
      expect(box.count('vault'), `from ${distance} m`).toBe(1);
      expect(slowest).toBeGreaterThan(9);
      expect(box.player.position.z).toBeLessThan(-22);
    }
  });

  it('works in the last moment and even after bumping into the obstacle, without a jolt', () => {
    for (const distance of [0.36, 0.6, 1]) {
      const { box, fastestRise } = vaultFrom(distance, [crate()]);
      expect(box.player.position.z).toBeLessThan(-22);
      expect(fastestRise).toBeLessThan(12);
    }
  });

  it('works at an angle', () => {
    for (const degrees of [15, 30, 45, 55]) {
      const box = new Sandbox([FLOOR, { z: -10, y1: 1.05, w: 60, d: 0.95 }]).sprint(degrees * DEG);
      box.until(() => box.player.position.z < -8);
      box.hold({ interactHeld: true }).run(0.8);
      expect(box.count('vault'), `${degrees} degrees`).toBe(1);
      expect(box.player.position.z).toBeLessThan(-10.8);
    }
  });

  it('refuses walls, blocked exits, low ceilings and jumps into the street', () => {
    const blocked: Record<string, BoxSpec[]> = {
      'tall wall': [crate(1.8)],
      'wall right behind': [crate(), { z: -21, y1: 4, w: 8, d: 0.6 }],
      'low ceiling': [crate(), { z: -20, y0: 1.7, y1: 4, w: 8, d: 3 }],
    };
    for (const [name, specs] of Object.entries(blocked)) {
      const { box } = vaultFrom(1.5, specs);
      expect(box.count('vault'), name).toBe(0);
      expect(box.player.position.z, name).toBeGreaterThan(-19.5);
    }
    const parapet = new Sandbox([roof(12, -10), { z: -9.8, y1: 0.9, w: 40, d: 0.4 }]).sprint();
    parapet.until(() => parapet.player.position.z < -8);
    parapet.hold({ interactHeld: true }).run(1);
    expect(parapet.count('vault')).toBe(0);
  });

  it('ends on top of an obstacle that is too deep to clear', () => {
    const { box } = vaultFrom(1.5, [crate(1.05, 8)]);
    expect(box.count('vault')).toBe(1);
    expect(box.player.position.y).toBeCloseTo(1.05);
  });
});

describe('stumble', () => {
  const pipe = (y1: number): BoxSpec => ({ z: -12, y1, w: 20, d: 0.55 });

  it('gets the runner over something knee-high, but costs speed', () => {
    const box = running([pipe(0.55)], 0).sprint();
    expect(box.until(() => box.player.position.z < -13)).toBe(true);
    expect(box.count('vault')).toBe(1);
    expect(box.player.speed).toBeLessThan(6);
    expect(box.player.speed).toBeGreaterThan(3);
  });

  it('does not help with a waist-high obstacle or at the edge of a roof', () => {
    expect(running([pipe(0.9)], 3).player.position.z).toBeGreaterThan(-12);
    const parapet: BoxSpec = { z: -9.8, y0: 0, y1: 0.5, w: 40, d: 0.4 };
    expect(new Sandbox([roof(12, -10), parapet]).sprint().run(3).player.position.z).toBeGreaterThan(-10);
  });

  it('only starts at the obstacle itself and never leads over the parapet beside it', () => {
    const scene = [{ y0: -5, y1: 0, w: 16, d: 80 }, { ...pipe(0.55), w: 15.4 }, { x: 7.85, y1: 0.5, w: 0.3, d: 80 }];
    // The pipe begins at z = -11.725.
    const contact = -11.725 + TUNING.body.radius;
    let crossed = 0;
    for (let degrees = 0; degrees <= 60; degrees += 5) {
      for (let x = 1; x <= 7.25; x += 0.25) {
        const box = new Sandbox(scene).place(x, 0, -6).sprint(-degrees * DEG);
        const run = `${degrees} degrees from x ${x}`;
        if (box.until(() => box.player.state === 'vault', 1.5)) {
          crossed++;
          expect(box.player.position.z, run).toBeLessThan(contact + 0.2);
        }
        box.run(0.15).hold({ forward: 0, sprint: false }).run(1.5);
        expect(box.player.position.y, run).toBeGreaterThan(-1);
      }
    }
    expect(crossed).toBeGreaterThan(100);
  });

  it('tells which move gets past an obstacle', () => {
    const ahead = (spec: BoxSpec): string | null => {
      const box = new Sandbox([FLOOR, spec]);
      box.input.forward = 1;
      return box.run(3).player.obstacleAhead();
    };
    expect(ahead(pipe(1.05))).toBe('vault');
    expect(ahead(pipe(2.5))).toBe('climb');
    expect(ahead(pipe(6))).toBe(null);
    // Beyond the parapet of a roof there is only the street.
    for (const y1 of [0.55, 1.05]) {
      const box = new Sandbox([roof(12, -10), { z: -9.8, y1, w: 40, d: 0.4 }]);
      expect(box.hold({ forward: 1 }).run(3).player.obstacleAhead()).toBe(null);
    }
    expect(ahead({ ...pipe(2.4), y0: 1.2 })).toBe('slide');
  });
});

describe('mantle', () => {
  function reachRoof(below: number, keys: Parameters<Sandbox['hold']>[0] = {}): Sandbox {
    const box = new Sandbox([roof(12, -10), roof(-15, -40)]).sprint();
    box.until(() => box.player.position.z < -9.8);
    box.hold({ jumpHeld: true }).step();
    box.until(() => box.player.position.z < -14.2);
    box.player.position.y = -below;
    box.player.velocity.y = -6;
    return box.hold(keys).run(0.8);
  }

  it('pulls the runner up onto a roof edge he nearly reached', () => {
    for (const below of [0.1, 0.5, 1, 1.8]) {
      const box = reachRoof(below);
      expect(box.count('mantle'), `${below} m below`).toBe(1);
      expect(box.player.position.y).toBe(0);
      expect(box.player.speed).toBeGreaterThan(5);
    }
  });

  it('does not need any key, but respects pulling back', () => {
    expect(reachRoof(0.5, { forward: 0, sprint: false }).player.position.y).toBe(0);
    expect(reachRoof(0.5, { forward: -1, sprint: false }).player.position.y).toBeLessThan(-2);
  });

  it('only helps a runner who jumped, or at least still reaches for the edge', () => {
    const height = (steps: number): number => {
      const box = new Sandbox([FLOOR, { z: 0, y1: 3, w: 40, d: 20 }, { z: -23, y1: 3, w: 40, d: 18 }]).place(0, 3, 6).sprint();
      box.until(() => box.player.state === 'air');
      if (steps > 0) box.step(steps).hold({ jumpHeld: true });
      return box.run(1.2).player.position.y;
    };
    // Running off without a jump ends in the gap; a jump key pressed too late still counts as reaching.
    expect(height(0)).toBe(0);
    expect(height(30)).toBe(3);
  });

  it('is out of reach further down', () => {
    expect(reachRoof(TUNING.mantle.maxRise + 0.3).count('mantle')).toBe(0);
  });

  it('keeps a jump pressed during the climb', () => {
    const box = new Sandbox([FLOOR, { z: -20, y1: 2.2, w: 8, d: 12 }]).sprint();
    box.until(() => box.player.position.z < -12.6);
    box.hold({ jumpHeld: true });
    box.until(() => box.player.state === 'mantle', 1);
    box.hold({ jumpHeld: false }).step(5).hold({ jumpHeld: true });
    box.run(0.6);
    expect(box.count('jump')).toBe(2);
  });

  it('refuses a ledge without room above it', () => {
    const box = running([
      { z: -20, y1: 1.6, w: 8, d: 8 },
      { z: -20, y0: 2.2, y1: 5, w: 8, d: 8 },
    ]);
    box.until(() => box.player.position.z < -14.6);
    box.hold({ jumpHeld: true }).run(1);
    expect(box.count('mantle')).toBe(0);
  });
});

describe('zip line', () => {
  const line: Zipline = { from: { x: 0, y: 3, z: -8 }, to: { x: 0, y: -9, z: -70 } };
  const world: BoxSpec[] = [roof(12, -10), { z: -75, y0: -40, y1: -12, w: 20, d: 40 }];

  function ride(offset = 0): Sandbox {
    const box = new Sandbox(world, [line]).place(offset, 0, 0).sprint();
    box.until(() => box.player.position.z < -9.6);
    box.hold({ jumpHeld: true }).step().hold({ jumpHeld: false });
    expect(box.until(() => box.player.state === 'zip', 1), `offset ${offset}`).toBe(true);
    return box;
  }

  it('catches the runner anywhere across the deck and carries him to the end', () => {
    for (const offset of [0, -1.8, 1.8]) {
      const box = ride(offset);
      let fastest = 0;
      expect(box.until(() => {
        fastest = Math.max(fastest, box.player.speed);
        return box.player.state !== 'zip';
      }, 8)).toBe(true);
      expect(fastest).toBeGreaterThan(14);
      expect(box.player.position.z).toBeLessThan(-66);
      box.until(() => box.player.state === 'ground', 2);
      expect(box.player.position.y).toBeCloseTo(-12);
      expect(box.count('zipEnd')).toBe(1);
    }
  });

  it('does not let go over the street, whatever the player hammers', () => {
    const box = ride();
    const hammer = (): unknown => box.hold({ jumpHeld: Math.floor(box.time * 12) % 2 === 0 });
    box.run(1.5, hammer);
    expect(box.player.state).toBe('zip');
  });

  it('can be left early once there is a roof below', () => {
    const box = ride();
    box.until(() => box.player.position.z < -60, 8);
    box.hold({ jumpHeld: true }).step(2);
    expect(box.player.state).toBe('air');
  });
});

describe('respawn', () => {
  it('clears speed and every movement state, and closes open moves', () => {
    const scenes: [PlayerStateName, () => Sandbox][] = [
      ['slide', () => running([]).hold({ crouchHeld: true }).run(0.1)],
      ['air', () => running([]).hold({ jumpHeld: true }).run(0.1)],
      ['vault', () => {
        const box = running([{ z: -20, y1: 1, w: 8, d: 1 }], 1);
        box.until(() => box.player.position.z < -17.5);
        return box.hold({ interactHeld: true }).run(0.1);
      }],
    ];
    for (const [state, create] of scenes) {
      const box = create();
      expect(box.player.state).toBe(state);
      box.player.respawn({ x: 3, y: 0, z: 4 }, 1);
      const { player } = box;
      expect(box.count('slideStart')).toBe(box.count('slideEnd'));
      expect(player.state).toBe('ground');
      expect(player.speed).toBe(0);
      expect(player.velocity.y).toBe(0);
      expect(player.crouched).toBe(false);
      expect(player.physics.height).toBe(TUNING.body.standHeight);
      expect(player.position).toEqual({ x: 3, y: 0, z: 4 });
      expect(player.previousPosition).toEqual({ x: 3, y: 0, z: 4 });
    }
  });
});
