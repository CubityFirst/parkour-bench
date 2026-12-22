import { PlayerController } from '../src/player/PlayerController';
import type { PlayerEvent, PlayerIntent } from '../src/player/PlayerState';
import { TUNING } from '../src/player/tuning';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { arena, check, drive, level, random, STEP, test } from './harness';
import { describeBody, describeSolid, isOnFoot, RADIUS, worstOverlap } from './measure';
import { RestlessHands, simulate } from './play';

const { body: BODY, run: RUN, jump: JUMP, slide: SLIDE, wallRun: WALL, vault: VAULT, mantle: MANTLE, zipline: ZIP } = TUNING;

const sprint = (intent: PlayerIntent, yaw = 0): void => {
  intent.yaw = yaw;
  intent.forward = 1;
  intent.sprint = true;
};

/** Seconds of holding the keys down until something becomes true, or Infinity. */
function timeUntil(player: PlayerController, limit: number, control: (intent: PlayerIntent) => void, reached: () => boolean): number {
  let time = Infinity;
  simulate(player, limit, control, (step) => {
    if (reached()) time = (step + 1) * STEP;
    return time < Infinity;
  });
  return time;
}

function has(events: readonly PlayerEvent[], type: PlayerEvent['type']): boolean {
  return events.some((event) => event.type === type);
}

// --- Running ---------------------------------------------------------------------

test('running responds at once and tops out where it should', () => {
  const { player } = arena();
  const { body } = player;
  const jog = timeUntil(player, 2, (intent) => sprint(intent), () => body.speed > RUN.jogSpeed * 0.95);
  const full = jog + timeUntil(player, 3, (intent) => sprint(intent), () => body.speed > RUN.sprintSpeed * 0.99);
  const flow = full + timeUntil(player, 30, (intent) => sprint(intent), () => body.speed > RUN.flowSpeed - 0.05);
  check(jog < 0.25, `a jog takes ${jog.toFixed(2)} s`);
  check(full > 0.3 && full < 0.9, `a sprint takes ${full.toFixed(2)} s`);
  check(flow > 5 && flow < 15, `full flow takes ${flow.toFixed(1)} s`);
  drive(player, 5, (intent) => sprint(intent));
  check(body.speed <= RUN.flowSpeed + 1e-6, `runs at ${body.speed.toFixed(2)} m/s`);
  return `jog ${jog.toFixed(2)} s, sprint ${full.toFixed(2)} s, flow ${flow.toFixed(1)} s`;
});

test('letting go of the keys stops a sprint within two metres', () => {
  const { player } = arena();
  const { body } = player;
  drive(player, 1.2, (intent) => sprint(intent));
  const from = body.z;
  const time = timeUntil(player, 2, () => {}, () => body.speed === 0);
  const distance = from - body.z;
  check(time < 0.5 && distance > 0.8 && distance < 2, `stopped after ${distance.toFixed(2)} m and ${time.toFixed(2)} s`);
  return `${distance.toFixed(2)} m, ${time.toFixed(2)} s`;
});

test('a right-angled turn at a sprint is quick and keeps the pace', () => {
  const { player } = arena();
  const { body } = player;
  drive(player, 1.2, (intent) => sprint(intent));
  const before = body.speed;
  const time = timeUntil(player, 2, (intent) => sprint(intent, Math.PI / 2), () => Math.abs(body.vz) < 0.3);
  check(time < 0.35, `took ${time.toFixed(2)} s`);
  check(body.speed > before * 0.9, `fell from ${before.toFixed(1)} to ${body.speed.toFixed(1)} m/s`);
});

test('brushing along a wall costs no speed, pushing into it does', () => {
  /** Speed after two seconds of sprinting into a wall at this many degrees to it. */
  const speedAt = (degrees: number): number => {
    const { player } = arena((w) => { w.addBox(-1.34, 0, 2, 390, 0, 1, { wallRun: false }); });
    drive(player, 2, (intent) => sprint(intent, degrees * (Math.PI / 180)));
    return player.body.speed;
  };
  for (const degrees of [1, 5, 10, 20, 35]) {
    check(speedAt(degrees) > RUN.sprintSpeed * 0.98, `${degrees} degrees into a wall: ${speedAt(degrees).toFixed(1)} m/s`);
  }
  check(speedAt(60) < 6.5 && speedAt(80) < 2.5, `runs sideways along the wall it is pushing against at ${speedAt(80).toFixed(1)} m/s`);
  check(speedAt(90) < 0.01, 'runs on the spot');
});

test('walking, backing up and ducking are slower than running', () => {
  const paces = ([
    ['jog', (intent) => { intent.forward = 1; }, RUN.jogSpeed],
    ['backwards, even with sprint held', (intent) => { intent.forward = -1; intent.sprint = true; }, RUN.jogSpeed * 0.75],
    ['ducking', (intent) => { intent.forward = 1; intent.sprint = true; intent.slideHeld = true; }, RUN.crouchSpeed],
  ] satisfies [string, (intent: PlayerIntent) => void, number][]);
  for (const [name, control, expected] of paces) {
    const { player } = arena();
    drive(player, 2, (intent, time) => {
      control(intent);
      intent.slidePressed = intent.slideHeld && time === 0;
    });
    check(Math.abs(player.body.speed - expected) < 0.05, `${name}: ${player.body.speed.toFixed(2)} m/s instead of ${expected}`);
  }
});

// --- Jumping -----------------------------------------------------------------------

test('a pause in the middle of a jump does not cut it short', () => {
  const { player } = arena();
  const { body } = player;
  const jump = (heldFor: number, pausedAt: number): number => {
    player.spawn(0, 0, 0);
    let highest = 0;
    simulate(player, 1.2, (intent, step) => {
      if (step * STEP >= pausedAt && step * STEP < pausedAt + STEP) player.commitJump();
      intent.jumpPressed = step === 0;
      intent.jumpHeld = step * STEP < heldFor;
    }, () => { highest = Math.max(highest, body.y); });
    return highest;
  };
  for (const at of [0.05, 0.1, 0.2]) {
    check(jump(at, at) > jump(1, Infinity) - 0.02, `paused after ${at} s: ${jump(at, at).toFixed(2)} m high`);
  }
});

/** Height of the highest point of a jump with the button held for this long. */
function apex(hold: number, build?: (world: CollisionWorld) => void): number {
  const { player } = arena(build);
  let highest = 0;
  drive(player, 1.2, (intent, time) => {
    intent.jumpPressed = time === 0;
    intent.jumpHeld = time < hold;
    highest = Math.max(highest, player.body.y);
  });
  return highest;
}

test('a tap makes a useful hop, a held button a clearly higher jump', () => {
  const tap = apex(0.05);
  const held = apex(1);
  check(tap > 0.75 && tap < 1.1, `a tap reaches ${tap.toFixed(2)} m`);
  check(held > 1.55 && held < 1.8, `a held jump reaches ${held.toFixed(2)} m, tuning.ts says about 1.7`);
  let last = 0;
  for (let hold = 0; hold < 0.45; hold += STEP) {
    const height = apex(hold);
    check(height >= last - 1e-9, `holding for ${hold.toFixed(3)} s reaches less than holding for a shorter time`);
    last = height;
  }
  return `tap ${tap.toFixed(2)} m, held ${held.toFixed(2)} m`;
});

/** Runs off a roof edge at a given speed, jumping right at the edge. Returns time and distance in the air. */
function longJump(speed: number, drop: number): { time: number; distance: number } {
  const world = new CollisionWorld();
  world.addBox(0, 50, 60, 100, -20, 0);
  world.addBox(0, -50, 60, 100, -20, -drop);
  const player = new PlayerController(world, []);
  player.spawn(0, 0, 0.1);
  const { body } = player;
  body.vz = -speed;
  const from = body.z;
  let steps = 0;
  simulate(player, 3, (intent, step) => {
    sprint(intent);
    intent.jumpPressed = step === 0;
    intent.jumpHeld = true;
  }, () => {
    steps++;
    return body.mode === 'ground';
  });
  return { time: steps * STEP, distance: from - body.z };
}

test('sprint jumps go as far as the figures the course was laid out with', () => {
  // The comment at the top of tuning.ts, which Level.ts is measured against.
  for (const [drop, time, distance] of [[0, 0.75, 6.6], [2, 0.92, 8.1]] as const) {
    const jump = longJump(RUN.sprintSpeed, drop);
    const what = `with a drop of ${drop} m: ${jump.time.toFixed(2)} s and ${jump.distance.toFixed(2)} m, expected about ${time} s and ${distance} m`;
    check(Math.abs(jump.time - time) < 0.03 && Math.abs(jump.distance - distance) < 0.2, what);
  }
});

test('a jump still works just after running off an edge, but not much later', () => {
  /** Whether a jump pressed this long after losing the ground takes off. */
  const jumpsAfter = (delay: number): boolean => {
    const world = new CollisionWorld();
    world.addBox(0, 5, 20, 10, -20, 0);
    const player = new PlayerController(world, []);
    player.spawn(0, 0, 1);
    player.body.vz = -8;
    let since = -1;
    let jumped = false;
    simulate(player, 1, (intent) => {
      sprint(intent);
      if (player.body.mode === 'air') since += 1;
      intent.jumpPressed = since === Math.round(delay / STEP);
      intent.jumpHeld = true;
    }, () => {
      jumped ||= has(player.events, 'jump');
    });
    return jumped;
  };
  check(jumpsAfter(0) && jumpsAfter(0.05) && jumpsAfter(JUMP.coyoteTime - 0.015), 'refused a jump within the grace period');
  check(!jumpsAfter(JUMP.coyoteTime + 0.02) && !jumpsAfter(0.3), 'allowed a jump long after the edge');
});

test('a jump pressed just before landing happens on landing', () => {
  const falling = arena().player;
  falling.spawn(0, 3, 0);
  const landing = timeUntil(falling, 2, () => {}, () => falling.body.mode === 'ground');
  const jumpsWhenPressed = (early: number): boolean => {
    const { player } = arena();
    player.spawn(0, 3, 0);
    const press = Math.round((landing - early) / STEP);
    const events = drive(player, landing + 0.4, (intent, time) => {
      intent.jumpPressed = Math.round(time / STEP) === press;
      intent.jumpHeld = true;
    });
    return has(events, 'jump');
  };
  check(jumpsWhenPressed(0.02) && jumpsWhenPressed(0.1) && jumpsWhenPressed(JUMP.bufferTime - 0.01), 'forgot a jump pressed just before landing');
  check(!jumpsWhenPressed(JUMP.bufferTime + 0.03) && !jumpsWhenPressed(0.4), 'remembered a jump for too long');
});

test('there is no second jump in the air', () => {
  // Standing on a roof, running off one, and jumping late off its edge.
  for (const late of [false, true]) {
    const world = new CollisionWorld();
    world.addBox(0, 5, 20, 10, -20, 0);
    const player = new PlayerController(world, []);
    player.spawn(0, 0, 0.5);
    player.body.vz = -8;
    let airborne = 0;
    const events = drive(player, 1.2, (intent) => {
      sprint(intent);
      if (player.body.mode === 'air') airborne++;
      // Hammering the button, every other step a fresh press.
      intent.jumpPressed = (!late || airborne > 8) && Math.round(airborne) % 2 === 0;
      intent.jumpHeld = true;
    });
    const jumps = events.filter((event) => event.type === 'jump').length;
    check(jumps === 1, `${late ? 'after a late jump' : 'after a jump'} the button worked ${jumps} times`);
  }
});

test('in the air, speed carries on by itself and steering can bend it but never add to it', () => {
  const next = random(11);
  for (let i = 0; i < 40; i++) {
    const { player } = arena();
    const { body } = player;
    const speed = next() * 13;
    const heading = next() * 6.28;
    player.spawn(0, 30, 0);
    body.vx = Math.cos(heading) * speed;
    body.vz = Math.sin(heading) * speed;
    const { vx, vz } = body;
    drive(player, 0.3, () => {});
    check(body.vx === vx && body.vz === vz, `drifted from (${vx}, ${vz}) to (${body.vx}, ${body.vz}) with no key pressed`);
    const limit = Math.max(speed, TUNING.air.freeSpeed) + 1e-9;
    const swing = (next() - 0.5) * 20;
    simulate(player, 0.8, (intent, step) => {
      intent.yaw = step * STEP * swing;
      intent.forward = 1;
      intent.strafe = Math.sign(next() - 0.5);
      intent.sprint = true;
    }, () => {
      check(body.speed <= limit, `steered from ${speed.toFixed(2)} up to ${body.speed.toFixed(2)} m/s`);
    });
  }
  // Enough to correct a jump, not enough to turn round in it.
  const { player } = arena();
  player.body.vz = -8.8;
  drive(player, 0.74, (intent, time) => {
    intent.jumpPressed = time === 0;
    intent.jumpHeld = true;
    intent.forward = 1;
    intent.strafe = 1;
  });
  check(player.body.x > 1 && player.body.x < 4, `strafing moved a sprint jump ${player.body.x.toFixed(2)} m aside`);
});

// --- Landing ---------------------------------------------------------------------------

/** Speed kept and what was reported after coming down from a height at 9 m/s. */
function landFrom(height: number, slide: boolean): { kept: number; hard: boolean; sliding: boolean } {
  const { player } = arena();
  const { body } = player;
  player.spawn(0, height, 0);
  body.vz = -8.8;
  let kept = 0;
  let hard = false;
  let sliding = false;
  simulate(player, 3, (intent) => {
    sprint(intent);
    intent.slideHeld = slide;
  }, () => {
    const landing = player.events.find((event) => event.type === 'land');
    if (!landing) return false;
    kept = body.speed / 8.8;
    hard = landing.hard;
    sliding = body.mode === 'slide';
    return true;
  });
  return { kept, hard, sliding };
}

test('long falls cost speed, and landing in a slide avoids it', () => {
  const hop = landFrom(1.7, false);
  const storey = landFrom(4.5, false);
  const deep = landFrom(8, false);
  check(hop.kept > 0.99 && !hop.hard, `an ordinary jump keeps only ${(hop.kept * 100).toFixed(0)}%`);
  check(storey.kept < 0.95 && storey.kept > 0.7 && !storey.hard, `4.5 m keeps ${(storey.kept * 100).toFixed(0)}%, hard ${storey.hard}`);
  check(deep.kept < 0.65 && deep.hard, `8 m keeps ${(deep.kept * 100).toFixed(0)}%, hard ${deep.hard}`);
  for (const height of [1.7, 4.5, 8]) {
    const roll = landFrom(height, true);
    check(roll.sliding && !roll.hard && roll.kept >= 0.99, `sliding out of a ${height} m fall keeps ${(roll.kept * 100).toFixed(0)}%, hard ${roll.hard}`);
  }
});

// --- Sliding ------------------------------------------------------------------------------

/** A room-wide duct hanging 1.16 m above the floor, as low as they get on the course. */
const duct = (length: number, clearance = 1.16) => (world: CollisionWorld): void => {
  world.addBox(0, -12 - length / 2, 30, length, clearance, clearance + 1.5);
};

test('a slide fits under a duct 1.16 m off the floor, and standing up does not', () => {
  for (const slide of [true, false]) {
    const { world, player } = arena(duct(3));
    const { body } = player;
    drive(player, 0.9, (intent) => sprint(intent));
    let lowest: number = BODY.standHeight;
    simulate(player, 1.4, (intent, step) => {
      sprint(intent);
      intent.slidePressed = slide && step === 0;
      intent.slideHeld = slide;
    }, () => {
      lowest = Math.min(lowest, body.height);
      const { depth } = worstOverlap(world, body);
      check(depth < 0.002, `${depth.toFixed(3)} m into the duct, ${describeBody(body)}`);
    });
    if (slide) check(lowest === BODY.lowHeight && body.z < -15.5, `did not get through: ${describeBody(body)}`);
    else check(body.z > -12 + RADIUS - 0.002, `walked under it upright: ${describeBody(body)}`);
  }
});

test('a slide starts with a push, glides, and then runs out', () => {
  const { player } = arena();
  const { body } = player;
  drive(player, 1.2, (intent) => sprint(intent));
  const before = body.speed;
  const speeds: number[] = [];
  simulate(player, 3, (intent, step) => {
    sprint(intent);
    intent.slidePressed = step === 0;
    intent.slideHeld = true;
  }, () => { speeds.push(body.speed); });
  const at = (time: number): number => speeds[Math.round(time / STEP)]!;
  check(at(0.05) > before && at(0.05) <= SLIDE.maxBoostSpeed, `starts at ${at(0.05).toFixed(1)} m/s after running ${before.toFixed(1)}`);
  check(at(0.6) > at(0.05) * 0.95, `already down to ${at(0.6).toFixed(1)} m/s after 0.6 s`);
  check(at(1.4) < at(0.05) * 0.7, `still doing ${at(1.4).toFixed(1)} m/s after 1.4 s`);
  check(body.mode === 'crouch' && Math.abs(body.speed - RUN.crouchSpeed) < 0.05, `ends up ${describeBody(body)}`);
});

test('sliding needs a run-up: from a standstill the key only ducks', () => {
  const { player } = arena();
  const events = drive(player, 0.5, (intent, time) => {
    intent.slidePressed = time === 0;
    intent.slideHeld = true;
  });
  const isLow = () => player.body.height === BODY.lowHeight;
  check(!has(events, 'slideStart') && isLow(), `a standing slide gave ${describeBody(player.body)}`);
  drive(player, 0.1, () => {});
  check(!isLow(), 'did not stand up again');
});

test('jumping out of a slide is as high as any jump and keeps the speed', () => {
  const { player } = arena();
  const { body } = player;
  drive(player, 1.2, (intent) => sprint(intent));
  let highest = 0;
  let takeOff = 0;
  simulate(player, 1.5, (intent, step) => {
    sprint(intent);
    intent.slidePressed = step === 0;
    intent.slideHeld = step < 40;
    intent.jumpPressed = step === 40;
    intent.jumpHeld = step >= 40;
  }, (step) => {
    if (step === 40) takeOff = body.speed;
    highest = Math.max(highest, body.y);
  });
  check(highest > apex(1) - 0.05, `only ${highest.toFixed(2)} m high`);
  check(takeOff > RUN.sprintSpeed, `took off at ${takeOff.toFixed(1)} m/s`);
  check(body.height === BODY.standHeight, 'still folded up after the jump');
});

test('the slide key held down through a hop or a climb still counts at the end of it', () => {
  const { player: hopper } = arena();
  drive(hopper, 1.2, (intent, time) => {
    intent.slidePressed = time === 0;
    intent.slideHeld = true;
    intent.jumpPressed = Math.abs(time - 0.2) < STEP / 2;
    intent.jumpHeld = true;
  });
  check(hopper.body.mode === 'crouch', `after a hop: ${describeBody(hopper.body)}`);

  const { player } = arena((w) => { w.addBox(0, -30, 40, 40, 0, 2.5, { wallRun: false }); });
  player.spawn(0, 0, -5);
  const events = drive(player, 1.6, (intent, time) => {
    sprint(intent);
    intent.jumpPressed = Math.abs(time - 0.35) < STEP / 2;
    intent.jumpHeld = true;
    intent.slideHeld = time > 0.5;
    intent.slidePressed = Math.abs(time - 0.5) < STEP / 2;
  }).map(({ type }) => type).filter((type) => type !== 'footstep').join(' ');
  check(events === 'jump mantle slideStart' || events === 'jump mantle slideStart slideEnd', `after a climb: ${events}`);
});

test('under something low nobody stands up until there is room, and then at once', () => {
  const { world, player } = arena(duct(6));
  const { body } = player;
  drive(player, 1.35, (intent) => sprint(intent));
  let stoodAt = Infinity;
  simulate(player, 3.5, (intent, step) => {
    sprint(intent);
    intent.slidePressed = step === 0;
    // The key is let go long before the far side.
    intent.slideHeld = step < 40;
  }, () => {
    const { depth } = worstOverlap(world, body);
    check(depth < 0.002, `${depth.toFixed(3)} m into the duct, ${describeBody(body)}`);
    if (body.z < -13 && body.height === BODY.standHeight) stoodAt = body.z;
    return stoodAt < Infinity;
  });
  const clear = -18 - RADIUS;
  check(stoodAt < clear + 0.05 && stoodAt > clear - 0.2, `stood up at z ${stoodAt.toFixed(2)}, the duct ends at -18`);
});

test('from anywhere under a wide, low deck a player can crawl out in any direction', () => {
  const next = random(5);
  const { world } = arena((w) => { w.addBox(0, 0, 12, 12, 1.16, 3); });
  for (let i = 0; i < 60; i++) {
    const player = new PlayerController(world, []);
    player.spawn((next() - 0.5) * 11, 0, (next() - 0.5) * 11);
    const { body } = player;
    body.height = BODY.lowHeight;
    body.mode = 'crouch';
    const yaw = next() * 6.28;
    // With or without holding the key, and nudging into a jump that cannot happen down there.
    const hold = next() < 0.5;
    const time = timeUntil(player, 8, (intent) => {
      sprint(intent, yaw);
      intent.slideHeld = hold;
      intent.jumpPressed = next() < 0.02;
      intent.jumpHeld = true;
    }, () => Math.max(Math.abs(body.x), Math.abs(body.z)) > 6 + RADIUS);
    check(time < 7, `stuck under the deck: ${describeBody(body)}`);
  }
});

// --- Wall running ------------------------------------------------------------------------------

interface WallTry {
  side: -1 | 1;
  speed: number;
  /** Take off from the edge of the roof first, or stay on the floor beside the wall. */
  jump?: boolean;
  forward?: number;
  kickAt?: number;
  /** Radians the runner looks away from the wall when kicking off. */
  lookAway?: number;
  leaveBy?: (intent: PlayerIntent, side: -1 | 1) => void;
  wall?: { wallRun?: boolean; top?: number };
  /** How far the wall is from the middle of the roof. */
  face?: number;
  /** Extends the roof all the way along the wall. */
  floor?: boolean;
  /** One more press of Space, this many seconds after the start. */
  pressAt?: number;
}

/** Runs off a roof beside a long wall and reports what the wall run was like. */
function tryWall(options: WallTry) {
  const { side, speed } = options;
  const world = new CollisionWorld();
  world.addBox(0, options.floor ? -60 : 10, 20, options.floor ? 160 : 20, -20, 0);
  world.addBox(side * ((options.face ?? 0.9) + 5), -40, 10, 120, -40, options.wall?.top ?? 20, { wallRun: options.wall?.wallRun });
  const player = new PlayerController(world, []);
  player.spawn(0, 0, 0.3);
  const { body } = player;
  body.vz = -speed;
  const result = {
    starts: 0, startedAt: 0, side: 0, time: 0, distance: 0, highest: 0, kick: null as null | { out: number; up: number; along: number },
    /** Furthest from the wall after kicking off, counted from the middle of the roof. */
    furthest: 0,
  };
  let steps = 0;
  let from = 0;
  simulate(player, 3, (intent, step) => {
    intent.forward = options.forward ?? 1;
    intent.sprint = speed > RUN.jogSpeed;
    // Drifting towards the wall, as a player does to catch it.
    intent.strafe = body.mode === 'wallrun' ? 0 : side * 0.35;
    intent.jumpPressed = ((options.jump ?? true) && step === 0) || step === Math.round((options.pressAt ?? -1) / STEP);
    intent.jumpHeld = true;
    if (body.mode === 'wallrun') {
      if (options.kickAt !== undefined && body.modeTime >= options.kickAt) {
        intent.jumpPressed = true;
        intent.yaw = side * (options.lookAway ?? 0);
      }
      if (body.modeTime > 0.3) options.leaveBy?.(intent, side);
    }
  }, (step) => {
    for (const event of player.events) {
      if (event.type === 'wallRunStart') {
        result.starts++;
        if (result.starts === 1) result.startedAt = step * STEP;
        result.side = event.side;
        from = body.z;
      }
      if (event.type === 'jump' && event.kind === 'wall') result.kick = { out: -side * body.vx, up: body.vy, along: -body.vz };
    }
    if (body.mode === 'wallrun') {
      steps++;
      result.distance = from - body.z;
      result.highest = Math.max(result.highest, body.y);
    } else if (result.kick) {
      result.furthest = Math.max(result.furthest, -side * body.x);
    }
  });
  result.time = steps * STEP;
  return result;
}

test('walls can be run on either side, for a limited time', () => {
  const notes: string[] = [];
  for (const side of [-1, 1] as const) {
    for (const speed of [6, 8.8, 10.2]) {
      const run = tryWall({ side, speed });
      const label = `side ${side} at ${speed} m/s`;
      check(run.starts === 1, `${label}: ${run.starts} wall runs`);
      check(run.side === side, `${label}: reported on side ${run.side}`);
      check(run.time > 1.2 && run.time <= WALL.maxTime + 0.02, `${label}: lasted ${run.time.toFixed(2)} s`);
      check(run.distance > 10, `${label}: carried ${run.distance.toFixed(1)} m`);
      check(run.highest < 3, `${label}: climbed to ${run.highest.toFixed(1)} m`);
      if (side === 1) notes.push(`${run.distance.toFixed(1)} m`);
    }
  }
  return notes.join(', ');
});

test('a wall run needs speed, air under the feet, the forward key and a wall meant for it', () => {
  check(tryWall({ side: 1, speed: 3 }).starts === 0, 'started at a walking pace');
  check(tryWall({ side: 1, speed: 8.8, jump: false, floor: true }).starts === 0, 'started with the feet on the ground');
  check(tryWall({ side: 1, speed: 8.8, floor: true }).starts <= 1, 'started more than once beside a floor');
  check(tryWall({ side: 1, speed: 8.8, forward: 0 }).starts === 0, 'started without pressing forward');
  check(tryWall({ side: 1, speed: 8.8, wall: { wallRun: false } }).starts === 0, 'started on a wall that is not for running');
  check(tryWall({ side: 1, speed: 8.8, wall: { top: 0.9 } }).starts === 0, 'started on a parapet');
});

test('Space hit a moment before the wall does not throw the runner off it', () => {
  for (const early of [0.02, 0.06, 0.1, JUMP.bufferTime - 0.01]) {
    // First find out when the wall is reached, then press just before that.
    const reached = tryWall({ side: 1, speed: 8.8 }).startedAt;
    const run = tryWall({ side: 1, speed: 8.8, pressAt: reached - early });
    check(run.kick === null && run.time > 1.2, `pressed ${early} s early: ${run.time.toFixed(2)} s on the wall`);
  }
});

test('Space hit a moment after running off the edge on to a wall is still the jump, not a kick', () => {
  const carried = tryWall({ side: 1, speed: 8.8, jump: false });
  check(carried.starts === 1, 'running off the edge beside a wall does not catch it');
  for (const late of [0.02, 0.08, 0.15]) {
    const run = tryWall({ side: 1, speed: 8.8, jump: false, pressAt: carried.startedAt + late });
    check(run.kick === null, `pressed ${late} s late: kicked off`);
    check(run.highest > carried.highest + 0.5, `pressed ${late} s late: ${run.highest.toFixed(2)} m up instead of ${carried.highest.toFixed(2)}`);
  }
  check(tryWall({ side: 1, speed: 8.8, jump: false, pressAt: carried.startedAt + 0.4 }).kick !== null, 'Space never kicks off again');
});

test('Space counts at every moment between the edge of a roof and a wall further off', () => {
  const wall = { side: 1, speed: 8.8, jump: false, face: 1.9 } as const;
  const carried = tryWall(wall);
  check(carried.startedAt > JUMP.coyoteTime + 0.08, `the wall is reached after only ${carried.startedAt.toFixed(2)} s`);
  for (let at = 0.01; at < carried.startedAt + 0.2; at += 0.02) {
    const run = tryWall({ ...wall, pressAt: at });
    const label = `pressed after ${at.toFixed(2)} s, on the wall after ${run.startedAt.toFixed(2)} s`;
    check(run.starts === 1 && run.kick === null, `${label}: ${run.starts} wall runs${run.kick ? ', kicked off' : ''}`);
    check(run.highest > carried.highest + 0.5, `${label}: ${run.highest.toFixed(2)} m up instead of ${carried.highest.toFixed(2)}`);
  }
});

test('kicking off a wall pushes away from it and keeps going forward', () => {
  for (const side of [-1, 1] as const) {
    // Steering takes a little off again within the first step.
    for (const [lookAway, minOut] of [[0, WALL.jumpOut - 0.15], [0.8, WALL.jumpOut + 1.5]] as const) {
      const { kick, furthest } = tryWall({ side, speed: 8.8, kickAt: 0.5, lookAway });
      check(kick !== null, 'no kick');
      check(kick.out > minOut, `leaves the wall at only ${kick.out.toFixed(1)} m/s`);
      check(kick.up > 6 && kick.along > 6, `goes up at ${kick.up.toFixed(1)} and on at ${kick.along.toFixed(1)} m/s`);
      check(furthest > 1, `only gets ${furthest.toFixed(1)} m past the middle`);
    }
  }
});

test('ducking, backing off or steering away lets go of a wall', () => {
  const ways: [string, NonNullable<WallTry['leaveBy']>][] = [
    ['ducking', (intent) => { intent.slidePressed = true; }],
    ['pulling back', (intent) => { intent.forward = -1; }],
    ['steering away', (intent, side) => { intent.yaw = side * 1.4; }],
  ];
  for (const [name, leaveBy] of ways) {
    const run = tryWall({ side: 1, speed: 8.8, leaveBy });
    check(run.starts === 1 && run.time < 0.5, `${name}: ${run.starts} runs, ${run.time.toFixed(2)} s on the wall`);
  }
});

// --- Vaulting and climbing ----------------------------------------------------------------------

interface VaultTry {
  height: number;
  depth: number;
  speed: number;
  /** Metres between the front of the body and the obstacle when E goes down. */
  gap: number;
  /** Underside of something hanging above the obstacle. */
  ceiling?: number;
}

/** Runs straight at a long, low wall and presses E once. */
function tryVault({ height, depth, speed, gap, ceiling }: VaultTry) {
  const { world, player } = arena((w) => {
    w.addBox(0, -10 - depth / 2, 40, depth, 0, height);
    if (ceiling !== undefined) w.addBox(0, -10 - depth / 2, 40, depth, ceiling, ceiling + 2);
  });
  const { body } = player;
  player.spawn(0, 0, -10 + RADIUS + gap);
  body.vz = -speed;
  const result = { vaults: 0, climbs: 0, time: 0, exitSpeed: 0, deepest: 0, passed: false };
  simulate(player, 2, (intent, step) => {
    sprint(intent);
    intent.usePressed = step === 0;
  }, () => {
    if (body.mode === 'vault') result.time += STEP;
    else if (result.vaults && !result.exitSpeed) result.exitSpeed = body.speed;
    result.vaults += Number(has(player.events, 'vault'));
    result.climbs += Number(has(player.events, 'mantle'));
    // Knees and elbows may brush past an edge, the trunk may not.
    result.deepest = Math.max(result.deepest, worstOverlap(world, body, 0.24).depth);
    result.passed = body.z < -10 - depth - RADIUS;
    return result.passed && isOnFoot(body);
  });
  return result;
}

test('E clears anything between knee and chest height without losing pace', () => {
  let slowest = 0;
  for (const height of [0.45, 0.8, 1.05, 1.4]) {
    for (const depth of [0.2, 0.8, 1.6]) {
      for (const speed of [0, 5.6, 8.8, 10.2]) {
        for (const gap of [0.05, 0.5, 1.2]) {
          if (gap > VAULT.reachBase + speed * VAULT.reachPerSpeed) continue;
          const label = `${height} m high, ${depth} m deep, ${gap} m away at ${speed} m/s`;
          const vault = tryVault({ height, depth, speed, gap });
          check(vault.vaults === 1 && vault.passed, `${label}: ${vault.vaults} vaults, ${vault.passed ? 'got over' : 'did not get over'}`);
          check(vault.exitSpeed >= speed - 0.01, `${label}: leaves at ${vault.exitSpeed.toFixed(1)} m/s`);
          check(vault.deepest < 0.02, `${label}: ${vault.deepest.toFixed(2)} m inside something`);
          check(vault.time < 0.75, `${label}: takes ${vault.time.toFixed(2)} s`);
          slowest = Math.max(slowest, vault.time);
        }
      }
    }
  }
  return `${slowest.toFixed(2)} s at the most`;
});

test('E pressed early still counts, E pressed far too early does not', () => {
  const wall = { height: 1.05, depth: 0.8, speed: 8.8 };
  check(tryVault({ ...wall, gap: 4.5 }).vaults === 1, 'forgot an E pressed 4.5 m before the wall');
  check(tryVault({ ...wall, gap: 8 }).vaults === 0, 'vaulted for an E pressed 8 m before the wall');
});

test('E gets over something low even after running into it at an angle', () => {
  for (const degrees of [25, 45, 60, 80, 90]) {
    const { player } = arena((w) => { w.addBox(0, -10.35, 390, 0.7, 0, 1); });
    const { body } = player;
    const yaw = (degrees / 180) * Math.PI - Math.PI / 2;
    let touched = 0;
    let prompted = false;
    let over = false;
    simulate(player, 6, (intent) => {
      sprint(intent, yaw);
      if (touched === 0 && body.z < -10 + RADIUS + 0.03) touched = 1;
      else if (touched > 0) touched++;
      intent.usePressed = touched === 48;
    }, () => {
      if (touched === 47) prompted = player.prompt(yaw) === 'vault';
      over = body.z < -10.7 - RADIUS;
      return over;
    });
    check(prompted && over, `${degrees} degrees into it: ${prompted ? '' : 'no prompt, '}${over ? 'got over' : describeBody(body)}`);
  }
});

test('E works out of a slide as well, without stopping first', () => {
  for (const gap of [0.8, 1.6, 2.4]) {
    const { player } = arena((w) => { w.addBox(0, -20.4, 390, 0.8, 0, 1.05); });
    const { body } = player;
    let slowest = Infinity;
    let sliding = false;
    let pressed = -1;
    simulate(player, 4, (intent, step) => {
      sprint(intent);
      const left = body.z + 20 - RADIUS;
      intent.slideHeld = left < 4.5;
      intent.slidePressed = intent.slideHeld && !sliding;
      sliding ||= intent.slideHeld;
      if (pressed < 0 && left < gap) {
        check(body.mode === 'slide' && player.prompt(0) === 'vault', `${gap} m away: ${describeBody(body)}, prompt ${player.prompt(0)}`);
        intent.usePressed = true;
        pressed = step;
      }
    }, () => {
      if (pressed >= 0) slowest = Math.min(slowest, body.speed);
      return body.z < -21.5;
    });
    check(body.z < -21.5 && slowest > 3, `${gap} m away: slowed to ${slowest.toFixed(1)} m/s, ${describeBody(body)}`);
  }
});

test('E goes for what lies in the way as well as for what the runner looks at', () => {
  // Going off to the right with W and D held, past one crate and up to another.
  for (const [name, x, z] of [['ahead of the view', 0, -1.7], ['in the way', 1.3, -1.3]] as const) {
    const { player } = arena((w) => { w.addBox(x, z, 0.8, 0.8, 0, 1); });
    player.body.vx = 4;
    player.body.vz = -4;
    check(player.prompt(0) === 'vault', `a crate ${name}: nothing offered`);
    const events = drive(player, 0.1, (intent, time) => {
      intent.forward = 1;
      intent.strafe = 1;
      intent.usePressed = time === 0;
    });
    check(has(events, 'vault'), `a crate ${name}: no vault`);
  }
});

test('E beside a parapet takes nobody over the edge, however they look at it', () => {
  // Along the edge of a roof with W held, the view turned a little or a lot towards the street, up to a duct or past it.
  for (const duct of [false, true]) {
    for (const running of [false, true]) {
      for (const degrees of [1, 4, 8, 12, 16, 20, 25, 30, 45, 60, 90]) {
        const player = atTheEdge(0.95, undefined, (w) => { if (duct) w.addBox(4, 10.3, 1.5, 20, 1.16, 2.6); });
        const { body } = player;
        player.spawn(-16, 0, 0.3 + RADIUS + 0.4);
        const label = `${running ? 'running' : 'jogging'} along it, looking ${degrees} degrees over it`;
        simulate(player, 5, (intent, step) => {
          intent.yaw = ((degrees - 90) * Math.PI) / 180;
          intent.forward = 1;
          intent.sprint = running;
          intent.usePressed = step % 50 === 12;
          check(player.prompt(intent.yaw) === null, `${label}: offered a vault at ${describeBody(body)}`);
        }, () => body.y < -1 || body.x > 15);
        check(body.y > -1, `${label}: ${describeBody(body)}`);
      }
    }
  }
});

test('facing a wall, E does not vault what stands beside it, unless the runner is on the way there', () => {
  const offered = (speed: number) => {
    const { player } = arena((w) => {
      w.addBox(0, -2, 40, 2, 0, 6, { wallRun: false });
      w.addBox(1.3, -0.6, 0.8, 0.8, 0, 1);
    });
    player.spawn(0, 0, -1 + RADIUS + 0.01);
    player.body.vx = speed;
    drive(player, 2 * STEP, (intent) => { intent.yaw = -0.1; });
    return player.prompt(-0.1);
  };
  check(offered(0) === null, 'vaults sideways from a standstill');
  check(offered(5) === 'vault', 'nothing offered to someone running along the wall');
});

test('leaning on a wall, E still gets over whatever stands at the end of it', () => {
  for (const degrees of [0, 10, 30, 50, 70]) {
    for (const gap of [0.1, 0.6, 1.2]) {
      const { player } = arena((w) => {
        w.addBox(3, 0, 2, 60, 0, 6, { wallRun: false });
        w.addBox(-1, -12.35, 6, 0.7, 0, 1);
      });
      const { body } = player;
      player.spawn(1.6, 0, 0);
      let pressed = false;
      simulate(player, 6, (intent) => {
        sprint(intent, -(degrees / 180) * Math.PI);
        intent.usePressed = !pressed && body.z < -12 + RADIUS + gap;
        pressed ||= intent.usePressed;
      }, () => body.z < -13);
      check(body.z < -13, `${degrees} degrees into the wall, E ${gap} m before the obstacle: ${describeBody(body)}`);
    }
  }
});

/** Someone just behind the parapet at the edge of a roof. Beyond it is the street, and maybe another roof. */
function atTheEdge(
  height: number, beyond?: { gap: number; drop: number }, build?: (world: CollisionWorld) => void,
): PlayerController {
  const world = new CollisionWorld();
  world.addBox(0, 20, 40, 40, -30, 0);
  world.addBox(0, 0.15, 40, 0.3, 0, height);
  if (beyond) world.addBox(0, -beyond.gap - 20, 40, 40, -30, -beyond.drop);
  build?.(world);
  const player = new PlayerController(world, []);
  player.spawn(0, 0, 0.3 + RADIUS + 0.4);
  return player;
}

test('E leads over the edge of a roof only if there is another one behind it', () => {
  const street = [undefined, { gap: 9, drop: 2 }, { gap: 0.5, drop: 9 }];
  const roof = [{ gap: 0, drop: 0 }, { gap: 1, drop: 1 }, { gap: 0.5, drop: 4 }];
  for (const beyond of [...street, ...roof]) {
    for (const speed of [0, 5.6, 8.8]) {
      const player = atTheEdge(0.95, beyond);
      const { body } = player;
      body.vz = -speed;
      const offered = player.prompt(0) === 'vault';
      simulate(player, 2, (intent, step) => { intent.usePressed = step === 0; });
      const label = `${beyond ? `a roof ${beyond.gap} m away and ${beyond.drop} m down` : 'nothing'} beyond, at ${speed} m/s`;
      const safe = roof.some((good) => good === beyond);
      check(offered === safe, `${label}: vault ${offered ? '' : 'not '}offered`);
      check(body.ground !== null && (safe ? body.z < 0 : body.y === 0), `${label}: ended up ${describeBody(body)}`);
    }
  }
  // No climbing over the edge either: this one is too high to jump on to, but not out of reach.
  for (const jump of [false, true]) {
    const { body } = simulateEdgeClimb(atTheEdge(2.2), jump);
    check(body.y === 0 && body.z > 0, `climbed over the edge ${jump ? 'out of a jump' : 'with E'}: ${describeBody(body)}`);
    const over = simulateEdgeClimb(atTheEdge(2.2, { gap: 0.2, drop: 0 }), jump);
    check(over.body.z < 0 && over.body.ground !== null, `did not climb over to the next roof: ${describeBody(over.body)}`);
  }
});

/** Runs at the edge, with E pressed all along or with one jump. */
function simulateEdgeClimb(player: PlayerController, jump: boolean): PlayerController {
  simulate(player, 2, (intent, step) => {
    sprint(intent);
    intent.jumpPressed = jump && step === 0;
    intent.jumpHeld = true;
    intent.usePressed = !jump && step % 20 === 0;
  }, () => player.body.z < -3);
  return player;
}

test('nothing too high, and nothing with no room on top, can be vaulted', () => {
  check(tryVault({ height: 1.6, depth: 0.4, speed: 8.8, gap: 1 }).vaults === 0, 'vaulted a wall 1.6 m high');
  const blocked = tryVault({ height: 1, depth: 0.8, speed: 8.8, gap: 1, ceiling: 1.6 });
  check(blocked.vaults === 0 && blocked.deepest < 0.02, 'vaulted through a gap 0.6 m high');
});

/** Jumps at a wall this high and holds forward. */
function tryClimb(top: number, forward = 1, ceiling?: number) {
  const { world, player } = arena((w) => {
    w.addBox(0, -30, 40, 40, 0, top, { wallRun: false });
    if (ceiling !== undefined) w.addBox(0, -30, 40, 40, ceiling, ceiling + 2);
  });
  const { body } = player;
  player.spawn(0, 0, -8);
  let climbs = 0;
  let deepest = 0;
  simulate(player, 2, (intent, step) => {
    sprint(intent);
    if (body.z < -9) intent.forward = forward;
    intent.jumpPressed = step === 12;
    intent.jumpHeld = true;
  }, () => {
    climbs += Number(has(player.events, 'mantle'));
    deepest = Math.max(deepest, worstOverlap(world, body, 0.24).depth);
  });
  return { climbs, deepest, onTop: isOnFoot(body) && Math.abs(body.y - top) < 0.01 };
}

test('a short jump at a ledge is saved by the hands, as long as it is within reach', () => {
  for (const top of [1.8, 2.5, 3.2, 3.8]) {
    const climb = tryClimb(top);
    check(climb.climbs === 1 && climb.onTop, `a ledge ${top} m up: ${climb.climbs} climbs, ${climb.onTop ? 'made it' : 'did not make it'}`);
    check(climb.deepest < 0.02, `a ledge ${top} m up: ${climb.deepest.toFixed(2)} m inside something`);
  }
  check(tryClimb(1.65 + MANTLE.reach + 0.25).climbs === 0, 'climbed a wall that is out of reach');
  check(tryClimb(3, 0).climbs === 0, 'climbed without pressing forward');
  const cramped = tryClimb(3, 1, 3.7);
  check(cramped.climbs === 0 && cramped.deepest < 0.02, 'climbed into a gap 0.7 m high');
});

test('leaning on a wall, the hands still find the ledge at the end of it', () => {
  for (const degrees of [0, 10, 30, 50, 70]) {
    const { player } = arena((w) => {
      w.addBox(3, -10, 2, 60, 0, 9, { wallRun: false });
      w.addBox(0, -20, 30, 20, 0, 2.2);
    });
    const { body } = player;
    player.spawn(1.62, 0, -3);
    let jumped = false;
    simulate(player, 3, (intent) => {
      sprint(intent, -(degrees / 180) * Math.PI);
      intent.jumpPressed = !jumped && body.z < -8;
      intent.jumpHeld = true;
      jumped ||= intent.jumpPressed;
    }, () => isOnFoot(body) && body.y > 2.1);
    check(isOnFoot(body) && body.y > 2.1, `${degrees} degrees into the wall: ${describeBody(body)}`);
  }
});

// --- The cable --------------------------------------------------------------------------------------

const line = level.ziplines[0]!;
const alongCable = Math.atan2(-line.dx, -line.dz);
const nearRoof = level.collision.ground(line.ax, line.az, 0.1, line.ay - 4, line.ay)!.height;

/** Someone standing in the frame at the near end, moved by this much along and across the cable. */
function atTheCable(along = 0, across = 0): PlayerController {
  const player = new PlayerController(level.collision, level.ziplines);
  const flat = Math.hypot(line.dx, line.dz);
  player.spawn(
    line.ax + (line.dx * along - line.dz * across) / flat, nearRoof, line.az + (line.dz * along + line.dx * across) / flat,
  );
  return player;
}

/** Holds forward along the cable, pressing E and Space at these moments (in seconds). */
function ride(player: PlayerController, seconds: number, use: readonly number[], jump: readonly number[] = []): PlayerEvent[] {
  const pressed = (times: readonly number[], step: number) => times.some((time) => Math.round(time / STEP) === step);
  return drive(player, seconds, (intent, time) => {
    const step = Math.round(time / STEP);
    sprint(intent, alongCable);
    intent.usePressed = pressed(use, step);
    intent.jumpPressed = pressed(jump, step);
    intent.jumpHeld = true;
  }).filter(({ type }) => type !== 'footstep');
}

test('the cable carries a rider across, slows them down at the end and sets them down running', () => {
  const player = atTheCable();
  const { body } = player;
  let top = 0;
  let arrival = 0;
  let deepest = 0;
  let landed = 0;
  simulate(player, 9, (intent, step) => {
    sprint(intent, alongCable);
    intent.usePressed = step === 0;
  }, (step) => {
    if (body.mode === 'zipline') {
      top = Math.max(top, Math.hypot(body.vx, body.vy, body.vz));
      arrival = body.speed;
    }
    deepest = Math.max(deepest, worstOverlap(level.collision, body).depth);
    if (has(player.events, 'land')) landed = (step + 1) * STEP;
    return landed > 0;
  });
  check(landed > 0 && Math.abs(body.y + 16.4) < 0.01, `ended up ${describeBody(body)}`);
  check(top > 15 && top <= ZIP.maxSpeed + 1e-9, `rides at ${top.toFixed(1)} m/s`);
  check(arrival > RUN.sprintSpeed && arrival <= ZIP.exitSpeed + 0.1, `arrives at ${arrival.toFixed(1)} m/s`);
  check(deepest < 0.01, `${deepest.toFixed(2)} m inside something on the way`);
  return `${landed.toFixed(1)} s, up to ${top.toFixed(0)} m/s`;
});

test('Space lets go of the cable for good, and E catches it again', () => {
  const kinds = (events: readonly PlayerEvent[]) => events.map(({ type }) => type).join(' ');
  for (const when of [0.4, 1.5, 3]) {
    const events = kinds(ride(atTheCable(), when + 1.2, [0], [when]));
    check(events === 'ziplineStart ziplineEnd jump', `letting go after ${when} s: ${events}`);
    // E does nothing during the ride, and must not come back to life at the end of it.
    const fumbled = kinds(ride(atTheCable(), when + 1.2, [0, when - 0.1], [when]));
    check(fumbled === 'ziplineStart ziplineEnd jump', `letting go after ${when} s, just after pressing E: ${fumbled}`);
  }
  const caught = kinds(ride(atTheCable(), 4, [0, 1.8], [1.5]));
  check(caught === 'ziplineStart ziplineEnd jump ziplineStart', `letting go and pressing E: ${caught}`);
});

test('running or jumping off the roof under the cable catches it without pressing anything', () => {
  for (const jump of [[], [0.1]]) {
    const player = atTheCable(-1.5);
    player.body.vx = line.dx * 8;
    player.body.vz = line.dz * 8;
    const events = ride(player, 1.5, [], jump);
    check(has(events, 'ziplineStart'), `${jump.length ? 'jumping' : 'running'} off: ${describeBody(player.body)}`);
  }
});

test('whoever makes for the red frame ends up on the cable, even without pressing E', () => {
  const { walls } = level.sections;
  for (const running of [false, true]) {
    for (const across of [4.4, 5, 5.7, 6.4, 7]) {
      const player = new PlayerController(level.collision, level.ziplines);
      const { body } = player;
      const foot = walls.at(across, 146);
      player.spawn(foot.x, -6.9, foot.z);
      let yaw = walls.yaw;
      let through = false;
      simulate(player, 6, (intent) => {
        const x = line.ax - body.x;
        const z = line.az - body.z;
        // Straight up the stairs, then through the middle of the frame and on.
        through ||= Math.hypot(x, z) < 0.6;
        if (body.y > -4.6 && !through) yaw = Math.atan2(-x, -z);
        sprint(intent, yaw);
        intent.sprint = running;
      }, () => body.mode === 'zipline');
      check(body.mode === 'zipline', `${running ? 'running' : 'jogging'} up ${across} m across: ${describeBody(body)}`);
    }
  }
});

test('E pressed when the hint says so gets hold of the cable', () => {
  const { walls } = level.sections;
  for (const running of [false, true]) {
    for (const across of [4.4, 5, 5.3, 5.7, 6.4, 7]) {
      for (const after of [0.2, 0.4, 0.6]) {
        const player = new PlayerController(level.collision, level.ziplines);
        const { body } = player;
        const foot = walls.at(across, 146);
        player.spawn(foot.x, -6.9, foot.z);
        let pressAt = Infinity;
        let grabbedAt = Infinity;
        simulate(player, 6, (intent, step) => {
          sprint(intent, walls.yaw);
          intent.sprint = running;
          const hint = level.hints.find(({ zone }) => zone.contains(body.x, body.y, body.z));
          if (hint?.keys.includes('E')) pressAt = Math.min(pressAt, step + Math.round(after / STEP));
          intent.usePressed = step === pressAt;
        }, (step) => {
          if (body.mode === 'zipline') grabbedAt = step;
          return grabbedAt < Infinity;
        });
        const label = `${running ? 'running' : 'jogging'} up ${across} m across, E ${after} s after the hint`;
        // On the edge of the roof the cable is caught without E as well, but that would be later.
        check(grabbedAt - pressAt <= ZIP.bufferTime / STEP, `${label}: grabbed ${((grabbedAt - pressAt) * STEP).toFixed(2)} s after that`);
      }
    }
  }
});

test('nobody is jerked onto the cable or pulled through its frame', () => {
  const next = random(3);
  let grabs = 0;
  let catches = 0;
  for (let i = 0; i < 1400; i++) {
    const leaping = i % 2 === 1;
    const player = atTheCable(next() * 5 - 2.4, next() * 5 - 2.5);
    const { body } = player;
    if (body.mode !== 'ground' || worstOverlap(level.collision, body).depth > 0) continue;
    const heading = next() * 2 * Math.PI;
    const speed = next() * 10;
    body.vx = Math.cos(heading) * speed;
    body.vz = Math.sin(heading) * speed;
    let { x, y, z } = body;
    simulate(player, 1.2, (intent, step) => {
      intent.usePressed = !leaping && step === 0;
      intent.jumpPressed = leaping && step === 0;
      intent.jumpHeld = leaping;
    }, () => {
      const moved = Math.hypot(body.x - x, body.y - y, body.z - z) / STEP;
      ({ x, y, z } = body);
      if (body.mode !== 'zipline') return !leaping || body.mode !== 'air';
      if (body.modeTime === 0) leaping ? catches++ : grabs++;
      check(moved < 24, `moved at ${moved.toFixed(0)} m/s while swinging in, ${describeBody(body)}`);
      const { depth, solid } = worstOverlap(level.collision, body, 0.25);
      check(depth < RADIUS * 0.1, `${depth.toFixed(2)} m into ${describeSolid(solid)} while swinging in`);
      return body.modeTime > 0.6;
    });
  }
  check(grabs > 100 && catches > 100, `only ${grabs} grabs and ${catches} catches`);
  return `${grabs} grabs, ${catches} catches in the air`;
});

// --- Respawning ----------------------------------------------------------------------------------------

test('coming back at a checkpoint leaves nothing of the last life behind', () => {
  const modes = new Set<string>();
  for (let seed = 1; seed <= 250; seed++) {
    const next = random(seed * 77 + 1);
    const { x, y, z } = level.checkpoints[seed % level.checkpoints.length]!;
    let used = new PlayerController(level.collision, level.ziplines);
    if (seed % 5 === 0) used = atTheCable();
    else used.spawn(x, y, z);
    const fumble = new RestlessHands(next);
    simulate(used, next() * 5, (intent, step) => {
      fumble.press(intent);
      if (next() < 0.8) intent.forward = 1;
      if (step === 0) intent.usePressed = true;
    });
    modes.add(used.body.mode);

    // From here on the same keys have to do exactly the same as for someone who has only just arrived.
    const fresh = new PlayerController(level.collision, level.ziplines);
    const twins = [used, fresh].map((player) => {
      player.spawn(x, y, z);
      return { player, hands: new RestlessHands(random(seed)) };
    });
    for (let i = 0; i < 25; i++) {
      for (const { player, hands } of twins) simulate(player, 0.1, (intent) => hands.press(intent));
      const [a, b] = [describeBody(used.body), describeBody(fresh.body)];
      check(a === b, `after a respawn while in mode ${[...modes].at(-1)}: ${a}, someone new: ${b}`);
    }
  }
  check(modes.size >= 5, `only respawned from ${[...modes].join(', ')}`);
  return [...modes].join(', ');
});
