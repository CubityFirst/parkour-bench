import { CollisionWorld } from '../world/CollisionWorld';
import {
  PHYSICS_CONSTANTS as C,
  type PlayerEvents,
  type PlayerInputState,
  type PlayerState,
} from './PlayerPhysics';

function moveToward(cur: number, target: number, maxDelta: number): number {
  if (Math.abs(target - cur) <= maxDelta) return target;
  return cur + Math.sign(target - cur) * maxDelta;
}

/**
 * Pure simulation step for all player movement and parkour mechanics.
 * Independent of rendering and DOM so it runs identically at any frame rate
 * and can be directly verified by headless physics simulations.
 */
export function stepParkour(
  state: PlayerState,
  input: PlayerInputState,
  world: CollisionWorld,
  dt: number,
  events: PlayerEvents
): void {
  // Update cooldowns and input buffers
  if (state.wallRunCooldown > 0) state.wallRunCooldown = Math.max(0, state.wallRunCooldown - dt);
  if (state.ziplineCooldown > 0) state.ziplineCooldown = Math.max(0, state.ziplineCooldown - dt);

  if (input.jumpPressed) state.jumpBufferTimer = C.JUMP_BUFFER;
  else if (state.jumpBufferTimer > 0) state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);

  if (input.slidePressed) state.slideBufferTimer = 0.14;
  else if (state.slideBufferTimer > 0) state.slideBufferTimer = Math.max(0, state.slideBufferTimer - dt);

  // Compute facing basis (yaw = 0 faces -Z)
  const forwardX = -Math.sin(state.yaw);
  const forwardZ = -Math.cos(state.yaw);
  const rightX = Math.cos(state.yaw);
  const rightZ = -Math.sin(state.yaw);

  // Desired horizontal input vector
  const moveF = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
  const moveR = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let wishX = forwardX * moveF + rightX * moveR;
  let wishZ = forwardZ * moveF + rightZ * moveR;
  const wishLen = Math.hypot(wishX, wishZ);
  if (wishLen > 1e-4) {
    wishX /= wishLen;
    wishZ /= wishLen;
  }

  // --- 1. Active Vault / Mantle curved transition ---
  if (state.transition?.active) {
    const tr = state.transition;
    tr.timer += dt;
    const rawT = Math.min(1, tr.timer / tr.duration);
    // Smooth athletic ease-out curve
    const easeT = 1 - Math.pow(1 - rawT, 2.2);

    state.pos.x = tr.startPos.x + (tr.endPos.x - tr.startPos.x) * easeT;
    state.pos.z = tr.startPos.z + (tr.endPos.z - tr.startPos.z) * easeT;

    // Quadratic Bezier arc over obstacle top
    const inv = 1 - rawT;
    const ctrlY = Math.max(tr.apexY, tr.startPos.y, tr.endPos.y);
    state.pos.y = inv * inv * tr.startPos.y + 2 * inv * rawT * ctrlY + rawT * rawT * tr.endPos.y;

    state.height = C.STAND_HEIGHT;
    state.eyeHeight = C.STAND_EYE;
    state.action = tr.kind;
    state.grounded = false;
    state.vel.x = tr.exitVel.x;
    state.vel.y = 0;
    state.vel.z = tr.exitVel.z;

    if (rawT >= 1) {
      state.transition = null;
      state.vel.x = tr.exitVel.x;
      state.vel.y = tr.exitVel.y;
      state.vel.z = tr.exitVel.z;
      state.grounded = true;
      state.coyoteTimer = C.COYOTE_TIME;
    }
    return;
  }

  // --- 2. Active Zipline Ride ---
  if (state.activeZipline) {
    const cable = state.activeZipline;
    // Accelerate smoothly down the cable
    state.ziplineSpeed = Math.min(cable.speedMax, state.ziplineSpeed + 8.5 * dt);
    state.ziplineProgress += state.ziplineSpeed * dt;

    const clamped = Math.min(cable.length, state.ziplineProgress);
    const cableX = cable.start.x + cable.dirX * clamped;
    const cableY = cable.start.y + cable.dirY * clamped;
    const cableZ = cable.start.z + cable.dirZ * clamped;

    // Subtle catenary sag in the middle for realism
    const ratio = clamped / cable.length;
    const sag = Math.sin(ratio * Math.PI) * 0.48;

    // Hang player hands right at cable, body suspended beneath
    state.pos.x = cableX;
    state.pos.y = cableY - sag - (C.STAND_EYE + 0.34);
    state.pos.z = cableZ;
    state.vel.x = cable.dirX * state.ziplineSpeed;
    state.vel.y = cable.dirY * state.ziplineSpeed;
    state.vel.z = cable.dirZ * state.ziplineSpeed;
    state.height = C.STAND_HEIGHT;
    state.eyeHeight = moveToward(state.eyeHeight, C.STAND_EYE, 8 * dt);
    state.grounded = false;
    state.action = 'zipline';
    state.contextHint = '[SPACE] RELEASE';

    // Early jump-off or reaching the end anchor
    if (input.jumpPressed || state.ziplineProgress >= cable.length - 0.5) {
      state.lastZiplineId = cable.id;
      state.ziplineCooldown = 0.6;
      state.activeZipline = null;
      state.vel.x = cable.dirX * Math.max(12.2, state.ziplineSpeed * 0.72);
      state.vel.z = cable.dirZ * Math.max(12.2, state.ziplineSpeed * 0.72);
      state.vel.y = input.jumpPressed ? 6.8 : 2.6;
      state.coyoteTimer = 0.1;
      events.ziplineEnded = true;
      if (input.jumpPressed) events.jumped = true;
    }
    return;
  }

  // Check zipline grab (auto-grab while airborne near cable, or press E near start ramp)
  if (state.ziplineCooldown <= 0) {
    const canAutoGrab = !state.grounded;
    const zipHit = world.findZiplineGrab(
      state.pos,
      state.eyeHeight,
      !canAutoGrab,
      state.lastZiplineId
    );
    if (zipHit && (canAutoGrab || input.vaultPressed)) {
      const cable = zipHit.cable;
      state.activeZipline = cable;
      state.ziplineProgress = zipHit.t * cable.length;
      const curSpd = Math.hypot(state.vel.x, state.vel.z);
      state.ziplineSpeed = Math.max(cable.speedStart, Math.min(cable.speedMax, curSpd + 1.5));
      state.wallRunSide = null;
      state.wallRunPanelId = null;
      state.isSliding = false;
      state.action = 'zipline';
      events.ziplineStarted = true;
      return;
    }
  }

  // --- 3. Contextual hints + Vault detection ---
  state.contextHint = null;
  const speedHoriz = Math.hypot(state.vel.x, state.vel.z);
  const probeDirX = wishLen > 0.2 ? wishX : forwardX;
  const probeDirZ = wishLen > 0.2 ? wishZ : forwardZ;

  const vaultTarget = world.findVaultTarget(
    state.pos,
    forwardX,
    forwardZ,
    C.VAULT_REACH,
    C.RADIUS
  );
  if (vaultTarget && !state.isSliding) {
    state.contextHint = '[E] VAULT';
    const autoSpeedVault =
      input.jumpPressed &&
      state.grounded &&
      input.forward &&
      vaultTarget.dist < 1.15 &&
      speedHoriz > 3.5;

    if (input.vaultPressed || autoSpeedVault) {
      const exitSpeed = Math.max(C.VAULT_MIN_EXIT_SPEED, Math.min(C.MAX_MOMENTUM_SPEED, speedHoriz + 0.9));
      const vDirX = vaultTarget.endPos.x - state.pos.x;
      const vDirZ = vaultTarget.endPos.z - state.pos.z;
      const vLen = Math.hypot(vDirX, vDirZ) || 1;
      state.transition = {
        active: true,
        kind: 'vault',
        timer: 0,
        duration: C.VAULT_DURATION,
        startPos: { ...state.pos },
        endPos: { ...vaultTarget.endPos },
        apexY: vaultTarget.apexY,
        exitVel: {
          x: (vDirX / vLen) * exitSpeed,
          y: 0.4,
          z: (vDirZ / vLen) * exitSpeed,
        },
        handSide: Math.random() > 0.5 ? 'left' : 'right',
      };
      state.jumpBufferTimer = 0;
      state.wallRunSide = null;
      state.isSliding = false;
      events.vaulted = true;
      return;
    }
  }

  // Hint near zipline start
  const nearZipStart = world.findZiplineGrab(state.pos, state.eyeHeight, true, null);
  if (nearZipStart && state.grounded) {
    state.contextHint = 'SPRINT RAMP -> ZIPLINE';
  }

  // --- 4. Wall Running State ---
  if (state.wallRunSide) {
    state.wallRunTimer += dt;
    // Verify we're still beside the wall and moving fast enough
    const stillNear = world.findWallRunPanel(state.pos, C.RADIUS, state.height, C.WALLRUN_REACH + 0.15, null);
    const keepRunning =
      stillNear &&
      stillNear.panel.id === state.wallRunPanelId &&
      state.wallRunTimer < C.WALLRUN_MAX_TIME &&
      speedHoriz > 3.2 &&
      !input.slidePressed;

    if (!keepRunning) {
      state.lastWallRunId = state.wallRunPanelId;
      state.wallRunCooldown = C.WALLRUN_COOLDOWN;
      state.wallRunSide = null;
      state.wallRunPanelId = null;
    } else {
      // Gently hug wall at exact offset
      const p = stillNear.panel;
      const targetOffset = C.RADIUS + 0.08;
      if (Math.abs(p.normalX) > 0.5) {
        state.pos.x = p.planeCoord + p.normalX * targetOffset;
      } else {
        state.pos.z = p.planeCoord + p.normalZ * targetOffset;
      }

      // Cruise along wall tangent
      const currentAlong = state.vel.x * state.wallRunTangentX + state.vel.z * state.wallRunTangentZ;
      const targetAlong = Math.max(C.WALLRUN_CRUISE_SPEED, currentAlong);
      state.vel.x = state.wallRunTangentX * targetAlong;
      state.vel.z = state.wallRunTangentZ * targetAlong;

      // Reduced gravity with subtle initial rise
      state.vel.y -= C.WALLRUN_GRAVITY * dt;
      if (state.vel.y < -2.6) state.vel.y = -2.6;

      // Wall Jump!
      if (state.jumpBufferTimer > 0) {
        state.jumpBufferTimer = 0;
        state.lastWallRunId = state.wallRunPanelId;
        state.wallRunCooldown = 0.22;
        state.vel.x = state.wallRunTangentX * C.WALLRUN_JUMP_FORWARD + state.wallRunNormalX * C.WALLRUN_JUMP_AWAY;
        state.vel.z = state.wallRunTangentZ * C.WALLRUN_JUMP_FORWARD + state.wallRunNormalZ * C.WALLRUN_JUMP_AWAY;
        state.vel.y = C.WALLRUN_JUMP_UP;
        state.wallRunSide = null;
        state.wallRunPanelId = null;
        state.airTime = 0;
        events.wallJumped = true;
        events.jumped = true;
      } else {
        // Move along wall
        state.pos.x += state.vel.x * dt;
        state.pos.y += state.vel.y * dt;
        state.pos.z += state.vel.z * dt;
        world.resolveHorizontal(state.pos, C.RADIUS, state.height, 0.12);

        // Rhythmic footsteps on wall
        state.stepDistance += targetAlong * dt;
        if (state.stepDistance >= 2.2) {
          state.stepDistance = 0;
          events.footstep = 'metal';
        }
        state.action = state.wallRunSide === 'left' ? 'wallrun-left' : 'wallrun-right';
        state.contextHint = '[SPACE] WALL JUMP';
        return;
      }
    }
  }

  // --- 5. Grounded Slide Entry / Exit ---
  const wantsSlide = input.slideHeld || state.slideBufferTimer > 0;
  const headroomStand = world.hasHeadroom(state.pos.x, state.pos.z, state.pos.y, C.RADIUS, C.STAND_HEIGHT);

  if (state.grounded && !state.isSliding && wantsSlide && speedHoriz >= C.SLIDE_MIN_START_SPEED) {
    state.isSliding = true;
    state.slideBufferTimer = 0;
    const boostTarget = Math.min(C.MAX_MOMENTUM_SPEED, speedHoriz + C.SLIDE_BOOST);
    const scale = speedHoriz > 0.01 ? boostTarget / speedHoriz : 1;
    state.vel.x *= scale;
    state.vel.z *= scale;
    events.slideStarted = true;
  } else if (state.isSliding) {
    if (!state.grounded && headroomStand) {
      state.isSliding = false;
    } else if ((!input.slideHeld || speedHoriz < C.SLIDE_END_SPEED) && headroomStand) {
      state.isSliding = false;
    } else if (!headroomStand) {
      state.isForcedCrouch = true;
    } else {
      state.isForcedCrouch = false;
    }
  } else {
    state.isForcedCrouch = !headroomStand;
  }

  const targetHeight = state.isSliding || state.isForcedCrouch ? C.SLIDE_HEIGHT : C.STAND_HEIGHT;
  const targetEye = state.isSliding || state.isForcedCrouch ? C.SLIDE_EYE : C.STAND_EYE;
  state.height = targetHeight; // instant collider safety for ducking under ducts
  state.eyeHeight = moveToward(state.eyeHeight, targetEye, 9.5 * dt);

  // --- 6. Horizontal Acceleration & Friction ---
  const targetMaxSpeed = input.sprint ? C.SPRINT_SPEED : C.WALK_SPEED;

  if (state.grounded) {
    if (state.isSliding) {
      // Preserve initial slide vector, gradually lose speed to low slide friction
      const curSpd = Math.hypot(state.vel.x, state.vel.z);
      if (state.isForcedCrouch && curSpd < C.CROUCH_SPEED && wishLen > 0.1) {
        // Never allow player to stall underneath a low ventilation duct!
        state.vel.x = moveToward(state.vel.x, wishX * C.CROUCH_SPEED, 36 * dt);
        state.vel.z = moveToward(state.vel.z, wishZ * C.CROUCH_SPEED, 36 * dt);
      } else if (curSpd > 0.01) {
        const drop = C.SLIDE_FRICTION * dt;
        const nextSpd = Math.max(0, curSpd - drop);
        state.vel.x *= nextSpd / curSpd;
        state.vel.z *= nextSpd / curSpd;
        // Very mild directional steer during slide
        state.vel.x += wishX * 3.8 * dt;
        state.vel.z += wishZ * 3.8 * dt;
      }
    } else {
      // Responsive athletic running/sprinting with smooth speed preservation
      const curSpd = Math.hypot(state.vel.x, state.vel.z);
      if (wishLen > 0.05) {
        const wishSpeed = targetMaxSpeed * (state.isForcedCrouch ? 0.58 : 1);
        const dot = curSpd > 0.1 ? (state.vel.x * wishX + state.vel.z * wishZ) / curSpd : 1;
        // Turning sharply uses ground accel; running straight smoothly preserves momentum above sprint cap
        const accel = dot < 0.2 ? C.GROUND_ACCEL * 1.4 : C.GROUND_ACCEL;
        const preservedMax = curSpd > wishSpeed && dot > 0.7 ? Math.max(wishSpeed, curSpd - 6.5 * dt) : wishSpeed;
        state.vel.x = moveToward(state.vel.x, wishX * preservedMax, accel * dt);
        state.vel.z = moveToward(state.vel.z, wishZ * preservedMax, accel * dt);
      } else {
        const drop = curSpd * C.GROUND_FRICTION * dt + 2.5 * dt;
        const nextSpd = Math.max(0, curSpd - drop);
        if (curSpd > 0.001) {
          state.vel.x *= nextSpd / curSpd;
          state.vel.z *= nextSpd / curSpd;
        }
      }
    }
  } else {
    // Airborne: light air steering that preserves sprint momentum!
    if (wishLen > 0.05) {
      const addSpeed = C.AIR_ACCEL * dt;
      const curAlong = state.vel.x * wishX + state.vel.z * wishZ;
      const cap = Math.max(targetMaxSpeed, Math.min(C.MAX_MOMENTUM_SPEED, speedHoriz));
      if (curAlong < cap) {
        const gain = Math.min(addSpeed, cap - curAlong);
        state.vel.x += wishX * gain;
        state.vel.z += wishZ * gain;
      }
    }
    // Very slight air drag
    state.vel.x *= Math.max(0, 1 - C.AIR_DRAG * dt);
    state.vel.z *= Math.max(0, 1 - C.AIR_DRAG * dt);
  }

  // --- 7. Coyote Time & Buffered Jump ---
  if (state.grounded) {
    state.coyoteTimer = C.COYOTE_TIME;
    state.lastWallRunId = null;
  } else if (state.coyoteTimer > 0) {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0) {
    state.jumpBufferTimer = 0;
    state.coyoteTimer = 0;
    state.grounded = false;

    // Jumping off a red launch ramp grants a big athletic springboard arc!
    if (state.onLaunchRamp) {
      state.vel.y = 11.4;
      const curSpd = Math.hypot(state.vel.x, state.vel.z);
      if (curSpd < 13.6 && curSpd > 0.1) {
        const scale = 13.6 / curSpd;
        state.vel.x *= scale;
        state.vel.z *= scale;
      }
      events.launchRampBoosted = true;
    } else {
      state.vel.y = C.JUMP_VELOCITY;
      // Slide-jump kick preserves exhilarating speed!
      if (state.isSliding && speedHoriz > 5.0) {
        const boosted = Math.min(C.MAX_MOMENTUM_SPEED, speedHoriz + 0.8);
        state.vel.x *= boosted / speedHoriz;
        state.vel.z *= boosted / speedHoriz;
      }
    }

    if (headroomStand) {
      state.isSliding = false;
    }
    state.airTime = 0;
    events.jumped = true;
  }

  // Variable jump height when releasing Space early
  if (!input.jumpHeld && state.vel.y > 4.2) {
    state.vel.y -= C.GRAVITY * 1.15 * dt;
  }

  // Apply gravity when airborne
  if (!state.grounded) {
    state.vel.y -= C.GRAVITY * dt;
    if (state.vel.y < -42) state.vel.y = -42;
  }

  // --- 8. Integrate Position & Resolve Collisions ---
  const prevY = state.pos.y;
  const wasGrounded = state.grounded;
  const preLandVy = state.vel.y;

  state.pos.x += state.vel.x * dt;
  state.pos.z += state.vel.z * dt;
  const hHits = world.resolveHorizontal(state.pos, C.RADIUS, state.height, 0.12);

  // Stop velocity component into hit walls
  for (const h of hHits) {
    const vn = state.vel.x * h.normalX + state.vel.z * h.normalZ;
    if (vn < 0) {
      state.vel.x -= h.normalX * vn;
      state.vel.z -= h.normalZ * vn;
    }
  }

  // Integrate Y
  state.pos.y += state.vel.y * dt;

  // Ceiling check while rising
  if (state.vel.y > 0) {
    if (world.resolveCeiling(state.pos, C.RADIUS, state.height)) {
      state.vel.y = -0.5;
    }
  }

  // Ground & ramp snap check
  const snapDown = wasGrounded ? 0.34 : 0.08;
  const snapUp = wasGrounded ? 0.24 : Math.max(0.08, prevY - state.pos.y + 0.06);
  const ground = world.findGround(state.pos.x, state.pos.z, state.pos.y, C.RADIUS, snapDown, snapUp);

  if (ground && state.vel.y <= 0.1) {
    state.pos.y = ground.y;
    state.grounded = true;
    state.groundSurface = ground.surface;
    state.vel.y = 0;

    // Auto launch when sprinting cleanly off the lip of a red launch ramp!
    if (ground.ramp?.isLaunchRamp) {
      state.onLaunchRamp = true;
      state.lastLaunchRampId = ground.ramp.id;
    } else if (wasGrounded && state.onLaunchRamp && state.lastLaunchRampId) {
      // Just ran off the top edge of the red launch ramp without pressing Space -> auto boost!
      const spd = Math.hypot(state.vel.x, state.vel.z);
      if (spd > 6.5) {
        state.grounded = false;
        state.vel.y = 10.6;
        const targetSpd = Math.max(13.4, Math.min(C.MAX_MOMENTUM_SPEED, spd + 1.2));
        state.vel.x *= targetSpd / spd;
        state.vel.z *= targetSpd / spd;
        state.onLaunchRamp = false;
        state.lastLaunchRampId = null;
        events.launchRampBoosted = true;
      } else {
        state.onLaunchRamp = false;
        state.lastLaunchRampId = null;
      }
    } else {
      state.onLaunchRamp = false;
      state.lastLaunchRampId = null;
    }

    if (!wasGrounded && preLandVy < -2.2) {
      events.landed = Math.abs(preLandVy);
    }
    state.airTime = 0;
  } else {
    state.grounded = false;
    // Check if player just ran straight off the lip of a launch ramp into air
    if (wasGrounded && state.onLaunchRamp) {
      const spd = Math.hypot(state.vel.x, state.vel.z);
      if (spd > 6.5) {
        state.vel.y = Math.max(state.vel.y, 10.6);
        const targetSpd = Math.max(13.4, Math.min(C.MAX_MOMENTUM_SPEED, spd + 1.4));
        state.vel.x *= targetSpd / spd;
        state.vel.z *= targetSpd / spd;
        events.launchRampBoosted = true;
      }
      state.onLaunchRamp = false;
      state.lastLaunchRampId = null;
    }
    state.airTime += dt;
  }

  // --- 9. Airborne Parkour Checks: Wall Run & Ledge Recovery ---
  if (!state.grounded) {
    // Check runnable wall panels on left/right side
    if (state.wallRunCooldown <= 0 && speedHoriz >= C.WALLRUN_MIN_SPEED && state.vel.y > -12.5) {
      const panelHit = world.findWallRunPanel(
        state.pos,
        C.RADIUS,
        state.height,
        C.WALLRUN_REACH,
        state.lastWallRunId
      );
      if (panelHit) {
        const p = panelHit.panel;
        // Determine tangent direction aligned with player velocity/facing
        const dotVel = state.vel.x * p.forwardX + state.vel.z * p.forwardZ;
        const dotLook = forwardX * p.forwardX + forwardZ * p.forwardZ;
        if (dotVel > 2.2 || (dotLook > 0.35 && input.forward)) {
          // Cross product (forward x up) gives right vector; dot with wall normal tells side!
          // If normal points RIGHT relative to travel direction, wall is on the LEFT side.
          const travelRightX = -p.forwardZ;
          const travelRightZ = p.forwardX;
          const sideDot = p.normalX * travelRightX + p.normalZ * travelRightZ;
          const side: 'left' | 'right' = sideDot > 0 ? 'left' : 'right';

          state.wallRunSide = side;
          state.wallRunPanelId = p.id;
          state.wallRunNormalX = p.normalX;
          state.wallRunNormalZ = p.normalZ;
          state.wallRunTangentX = p.forwardX;
          state.wallRunTangentZ = p.forwardZ;
          state.wallRunTimer = 0;
          // Smooth Mirror's Edge wall-run arc: don't rocket above the top of the panel
          // when attaching right at the start of a sprint jump.
          state.vel.y = Math.max(2.0, Math.min(state.vel.y, 4.2));
          state.stepDistance = 0;
          events.wallRunStarted = side;
          return;
        }
      }
    }

    // Ledge recovery / mantle when reaching near rooftop edge while moving toward it
    if (state.vel.y <= 5.5 && (input.forward || input.jumpHeld || state.jumpBufferTimer > 0)) {
      const mantle = world.findLedgeMantle(state.pos, probeDirX, probeDirZ, C.RADIUS);
      if (mantle) {
        state.transition = {
          active: true,
          kind: 'mantle',
          timer: 0,
          duration: C.MANTLE_DURATION,
          startPos: { ...state.pos },
          endPos: { ...mantle.endPos },
          apexY: mantle.endPos.y + 0.35,
          exitVel: {
            x: probeDirX * C.MANTLE_EXIT_SPEED,
            y: 0,
            z: probeDirZ * C.MANTLE_EXIT_SPEED,
          },
          handSide: 'both',
        };
        state.wallRunSide = null;
        state.jumpBufferTimer = 0;
        events.mantled = true;
        return;
      }
    }
  }

  // --- 10. Footstep Audio Cadence & Action Label ---
  const finalSpeed = Math.hypot(state.vel.x, state.vel.z);
  if (state.grounded && !state.isSliding && finalSpeed > 1.2) {
    state.stepDistance += finalSpeed * dt;
    const stride = input.sprint ? 2.85 : 2.25;
    if (state.stepDistance >= stride) {
      state.stepDistance = 0;
      events.footstep = state.groundSurface;
    }
  } else {
    state.stepDistance = 0.6; // quick first footstep on resume
  }

  if (state.isSliding) state.action = 'slide';
  else if (!state.grounded) state.action = 'airborne';
  else if (finalSpeed < 0.7) state.action = 'idle';
  else if (finalSpeed > C.WALK_SPEED + 1.0) state.action = 'sprint';
  else state.action = 'walk';

  // --- 11. Fall Out-of-Bounds Check ---
  if (state.pos.y < state.fallFloorY) {
    events.fell = true;
  }
}
