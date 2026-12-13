# ROOFTOP FLOW

A first-person rooftop parkour game for the browser, inspired by the flow and look of *Mirror's Edge*:
bright white architecture, a blue sky, a glass-and-concrete skyline - and a few bold red marks that show you where to go.
Everything is procedural (geometry, textures, sky, sound): there are no asset files and no backend.

**Stack:** Vite + TypeScript + Three.js, a custom fixed-timestep physics / collision layer, Web Audio synthesis.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 - open it in a desktop browser
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

Needs a desktop browser with WebGL 2 (current Chrome, Edge or Firefox). Click **START GAME**: the mouse is captured
(pointer lock). If the browser refuses pointer lock the game still works - hold the left mouse button to look around.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look (sensitivity is adjustable in the menu) |
| `Shift` (hold) | Sprint - keep sprinting to build momentum (top speed rises while you run) |
| `Space` | Jump - hold for a high jump, tap for a hop. Coyote time and jump buffering make it forgiving |
| `Ctrl` or `C` | Slide (while running). Slide under low ducts, jump out of a slide to keep speed. Prefer `C`: browsers reserve `Ctrl+W` (close tab) and a few other `Ctrl` combinations |
| `E` | Vault low obstacles (0.5 - 1.4 m) or climb a ledge in reach. Pressing slightly early still works |
| `R` | Restart from the last checkpoint (before the first checkpoint: restart the run) |
| `Esc` | Pause (releases the mouse) |

Moves that happen automatically: stepping over low curbs, grabbing a ledge you nearly reached
(hold `W` while jumping at it) and pulling yourself up, and **wall running** - jump along a red wall at speed (aim a
little toward it; it catches you from up to about 1.5 m away, but not head-on) and run along it. Wall runs are time
limited and you can not re-attach to the same wall; press `Space` to kick off the wall.

Contextual hints appear at the bottom of the screen as you reach each new move. Each one stays up for at least ~1.6 s, and
after a respawn the hints of the section you restart in show again.

Settings (main menu: **QUICK SETTINGS**, and the **SETTINGS** screen): mouse sensitivity, *reduce camera motion*
(quarters head bob, roll, FOV change and landing/vault motion), field of view and volume. They are saved in `localStorage`.

## The level

One continuous rooftop route across six sections, with a checkpoint after each of the first five. The clock starts when
you first move. A clean run takes roughly 65 - 100 seconds; your best time is stored in the browser.

1. **Movement tutorial** - run, sprint, vault a red block, slide under a red bar, first jump.
2. **Rooftop jumps** - gaps of increasing difficulty, a ledge climb, a drop, a narrow bridge.
3. **Sliding challenge** - a long alley of low ducts to slide under; keep your speed between them.
4. **Wall run** - a 14 m gap that can only be crossed by running along the red wall.
5. **Combination** - jump, vault, wall run on the other side, slide, jump.
6. **Final sprint** - a chain of falling rooftops ending in a huge red gate: the finish.

**Runner Vision:** red marks the things you can use - vault blocks, slide ducts, wall-run walls, take-off edges,
checkpoint gates and the finish. If it is red, you can probably run on it, over it or under it. The exceptions are the
red doors on the rooftop huts: they are scenery (the huts are too tall to climb).
Falling off respawns you at the last checkpoint.

## How it is built

```
src/
  main.ts                    entry: boot the Game, show errors
  config.ts                  every tunable number (speeds, jump, slide, wall run, camera ...)
  types.ts                   shared data contracts (level data, player state, events, settings)
  game/
    Game.ts                  renderer, loop, state machine (menu / playing / paused / finished), pointer lock
    GameState.ts             RunTracker: clock, checkpoint order, finish rule (pure, no rendering)
    InputManager.ts          keyboard + mouse, latched edge presses, drag-look fallback
    Settings.ts              settings store + best time (localStorage)
  player/
    PlayerController.ts      movement state machine: ground / air / slide / wall run / vault / mantle
    PlayerPhysics.ts         swept AABB body (X, Z, step-up, Y), ground probing
    ParkourSystem.ts         wall detection, vault and mantle planning (validated paths - no clipping)
    FirstPersonCamera.ts     head bob, speed FOV, strafe roll, wall-run tilt, landing dip, slide / vault motion
    PlayerBody.ts (+ view*)  first-person arms and legs (separate pass, never blocks the view)
  world/
    Level.ts, LevelBuilder.ts   the course, written as a route description (turtle-style DSL)
    LevelValidation.ts          checks used in development (spawns, gap limits, ordering ...)
    CollisionWorld.ts           grid broad phase, sweeps, ray casts
    Atmosphere.ts, Materials.ts, LevelMeshes.ts, Props.ts, gfx*.ts   sky, light, shadows, materials, merged meshes
    CityGenerator.ts, city*.ts  the skyline: ~2,300 buildings merged into ~40 meshes, plus 12 InstancedMeshes
                                (cityInstances.ts) for ~9,000 repeated rooftop boxes: AC units, huts, antenna masts
    Checkpoints.ts              checkpoint gates and the finish gate
  ui/        HUD.ts, Menu.ts, dom.ts      DOM overlays (timer, hints, checkpoint toast, menus)
  audio/     AudioManager.ts              synthesised wind, footsteps, slide, wall run, chimes, fanfare
  styles/    main.css
```

Design notes:

- **Physics** runs at a fixed 120 Hz with interpolated rendering, so behaviour does not depend on the frame rate.
  Collision is swept per axis against axis-aligned boxes (no tunnelling at terminal speed). Vault and ledge climbs plan
  their whole path up front and check clearance, so they never push you into geometry.
- **The level is verified, not just drawn.** During development a headless bot drove the real controller along the
  intended route (all five checkpoints and the finish), and the same course was re-run with take-offs up to 2 m early,
  1.2 m late and short jump holds to make sure the jumps are forgiving. Gap sizes follow the measured jump reach.
- **Camera effects** are all in `FirstPersonCamera.ts`; the *reduce camera motion* option scales them to 25 %.
- **Performance:** static geometry is merged by material and area, and the repeated background clutter on the skyline's
  roofs is drawn with `InstancedMesh` (one shared unit-box geometry, per-instance matrix and colour, one draw call per
  skyline chunk). That is about 170 draw calls at most for level, props and skyline (frustum culling usually trims it),
  roughly 90 more in the shadow pass, one shadow-casting sun with a texel-snapped, player-following shadow frustum,
  pixel ratio capped at 1.75, and no per-frame allocations in the hot paths. Everything is disposed with the game.

## Debug hook

`window.game` (optional, nothing depends on it): `phase()`, `start()` (start a run without the menu), `state()`
(position, speed, mode, clock, checkpoints, fps), `teleport(x, y, z, yaw?)` and `level()`.
