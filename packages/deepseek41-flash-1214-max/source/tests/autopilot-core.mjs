/**
 * Self-contained autopilot executed inside the page via page.evaluate().
 * It only uses the game's public testing hooks (synthetic key events, view steering,
 * and the deterministic fixed-step advancer) so the real input + physics pipeline runs.
 */
export function autopilotInPage() {
  const dbg = window.__rooftopFlow;
  const key = (c, d) => dbg.key(c, d);
  const log = [];
  const event = (ev, extra = {}) => {
    const s = dbg.getState();
    log.push({
      ev,
      t: +s.time.toFixed(2),
      x: +s.player.x.toFixed(2),
      y: +s.player.y.toFixed(2),
      z: +s.player.z.toFixed(2),
      speed: +s.player.speed.toFixed(2),
      state: s.player.state,
      grounded: s.player.grounded,
      cp: s.checkpoint,
      sec: s.section,
      ...extra,
    });
  };

  key('KeyW', true);
  key('ShiftLeft', true);

  let spaceDown = false;
  let spaceRelease = 0;
  const jumpsDone = new Set();
  let slide1Done = false;
  let vault1Done = false;
  let vault5Done = false;
  let slide5Done = false;
  const ductSlides = [false, false, false];
  const s3Fronts = [-79.9, -87.7, -94.3];

  let prevState = 'normal';
  let prevCp = 0;
  let prevSec = 1;
  let stillTime = 0;
  let minZ = 999;

  const jumpEdges = [
    ['start-gap', -13.55],
    ['s2a-s2b', -28.55],
    ['s2b-s2c', -41.95],
    ['s2c-s2d', -56.55],
    ['s2d-s3', -70.95],
    ['s3-s4', -104.05],
    ['wall1', -115.05],
    ['s4b-s5a', -143.05],
    ['s5a-s5b', -158.75],
    ['wall2', -169.45],
    ['s5c-f1', -200.65],
    ['f1-f2', -215.95],
    ['f2-f3', -232.75],
    ['f3-finish', -250.25],
  ];

  const dt = 1 / 120;

  for (let iter = 0; iter < 120 * 180; iter++) {
    const s = dbg.getState();
    if (s.phase !== 'playing') break;

    if (spaceDown && s.time >= spaceRelease) {
      key('Space', false);
      spaceDown = false;
    }

    const px = s.player.x;
    const pz = s.player.z;
    const st = s.player.state;

    // Target running lane + look-ahead distance for each part of the course.
    let tx = 0;
    let la = 5.0;
    if (pz > -14.6) tx = 0;
    else if (pz > -29.4) tx = 1.0;
    else if (pz > -42.9) tx = 2.4;
    else if (pz > -57.3) tx = 1.4;
    else if (pz > -72.0) tx = 2.8;
    else if (pz > -104.8) tx = 2.0;
    else if (pz > -115.8) {
      tx = 1.96;
      la = 3.0;
    } else if (pz > -143.7) {
      if (st === 'wallrun' || pz > -134.3) {
        tx = 1.96;
        la = 3.0;
      } else {
        tx = 0.6;
        la = 5.0;
      }
    } else if (pz > -159.4) {
      if (pz > -151.05) {
        tx = 0.5;
        la = 5.0;
      } else if (pz > -156.7 || st === 'vault') {
        tx = 0.3;
        la = 5.0;
      } else {
        tx = -3.55;
        la = 3.3;
      }
    } else if (pz > -170.3) {
      tx = -3.92;
      la = 3.0;
    } else if (pz > -183.3) {
      if (st === 'wallrun') {
        tx = -3.92;
        la = 3.0;
      } else {
        tx = -2.2;
        la = 4.5;
      }
    } else if (pz > -201.5) {
      if (pz > -188.3) {
        tx = -2.0;
        la = 4.5;
      } else {
        tx = -0.6;
        la = 4.5;
      }
    } else if (pz > -255.0) {
      tx = 0.0;
      la = 5.0;
    } else {
      tx = 2.6;
      la = 4.0;
    }

    // PD lateral steering keeps the runner aligned before each gap.
    const u = Math.max(-7, Math.min(7, tx - px - 0.2 * s.player.vx));
    dbg.setView(Math.atan2(-u, la), 0);

    // Start roof slide + vault
    if (!slide1Done && pz <= 4.55 && st === 'normal' && s.player.grounded) {
      dbg.tap('KeyC');
      slide1Done = true;
      event('slide-start');
    }
    if (!vault1Done && pz <= -1.6 && s.player.grounded) {
      dbg.tap('KeyE');
      vault1Done = true;
      event('vault-start-press');
    }

    // Section 3 duct slides
    for (let i = 0; i < 3; i++) {
      const nearFront = pz <= s3Fronts[i] + 0.95 && pz > s3Fronts[i] - 2.85;
      if (!ductSlides[i] && nearFront && st === 'normal' && s.player.grounded) {
        dbg.tap('KeyC');
        ductSlides[i] = true;
        event(`duct-slide-${i + 1}`);
      }
    }

    // Section 5 barrier vault + final duct slide
    if (!vault5Done && pz <= -151.15 && st === 'normal' && s.player.grounded) {
      dbg.tap('KeyE');
      vault5Done = true;
      event('vault5-press');
    }
    if (!slide5Done && pz <= -188.55 && pz > -192.2 && st === 'normal' && s.player.grounded) {
      dbg.tap('KeyC');
      slide5Done = true;
      event('slide5-press');
    }

    // Jumps at red edges
    for (const [id, edgeZ] of jumpEdges) {
      if (!jumpsDone.has(id) && pz <= edgeZ) {
        if (st === 'normal' && s.player.grounded) {
          if (id === 'wall2' && px > -3.35) {
            event('wall2-wait', { px });
            break;
          }
          key('Space', true);
          spaceDown = true;
          spaceRelease = s.time + 0.38;
          jumpsDone.add(id);
          event(`jump:${id}`);
        }
        break;
      }
    }

    if (st !== prevState) {
      event(`state:${prevState}->${st}`);
      prevState = st;
    }
    if (s.checkpoint !== prevCp) {
      event(`checkpoint:${s.checkpoint}`);
      prevCp = s.checkpoint;
    }
    if (s.section !== prevSec) {
      event(`section:${s.section}`);
      prevSec = s.section;
    }
    if (pz < minZ - 0.01) {
      minZ = pz;
      stillTime = 0;
    } else if (Math.abs(s.player.speed) < 0.3) {
      stillTime += dt;
      if (stillTime > 1.6) {
        event('STUCK');
        break;
      }
    }

    dbg.advance(dt);
  }

  if (spaceDown) key('Space', false);
  key('KeyW', false);
  key('ShiftLeft', false);
  const final = dbg.getState();
  event('END');
  return { final, log, jumpsDone: [...jumpsDone], ductSlides };
}
