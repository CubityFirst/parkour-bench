# ROOFTOP FLOW

A first-person parkour game for the browser, built with **Three.js**, **TypeScript**
and **Vite**. Sprint, slide, vault, wall-run and mantle your way across a bright
white rooftop city — six sections, six checkpoints, one finish line, and a clock.

Original environment, original level, original title. Inspired by the movement
and art direction of the first-person parkour genre; no copyrighted assets are
used or reproduced.

---

## Running it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default <http://localhost:5190>) and click **START**.

Production build:

```bash
npm run build     # -> dist/, relative asset URLs, hostable from any sub-path
npm run preview
```

Requires Node 20+ (developed on Node 24) and a desktop browser with WebGL 2 —
Chrome, Edge and Firefox are all supported.

---

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump (hold for height) |
| `Ctrl` / `C` | Slide |
| `E` | Vault / mantle |
| `R` | Restart from the last checkpoint |
| `Esc` | Pause / release the mouse |

Click the canvas to capture the mouse. The game never requests fullscreen and
never locks your keyboard — `Esc` always gets you out.

**Movement notes**

- Sprinting is what makes the long gaps clearable; a standing jump will not do it.
- Sliding keeps (and briefly boosts) your momentum. Jump out of a slide to carry
  that speed into the next gap.
- To wall-run, jump towards a red-striped wall while moving fast and keep `W`
  held. Press `Space` to launch off it.
- Running into a ledge at chest height mantles automatically; press `E` to vault
  the low red obstacles without breaking stride.

---

## The level

One continuous route, roughly 600 m long, designed for a **60–120 second** run.

1. **The Deck** — a wide starting rooftop: run, sprint, vault, slide, and a short gap.
2. **Skyline Leap** — four rooftops separated by 5–6.5 m gaps. Sprint or fall.
3. **Vents** — a corridor of low red ducts to slide under without losing speed.
4. **The Span** — a gap too wide to jump. A red wall beside it is the only way across.
5. **The Combination** — vault, gap, slide, a second wall-run, and a mantle, chained.
6. **Final Sprint** — fast descending rooftops and a red finish gate.

Falling respawns you at the last checkpoint with the clock still running. Your
best time is saved locally.

---

## Architecture

```
src/
  core/
    Constants.ts        every tuning value; the single source of truth
    Types.ts            shared data contracts (brushes, level, snapshots)
    MathUtils.ts        clamp/lerp/damp/smoothstep, seeded RNG
    Input.ts            keyboard + pointer-lock mouse, edge-accurate sampling
  player/
    PlayerPhysics.ts    Quake-style acceleration, friction, gravity, integration
    ParkourSystem.ts    slide / wall-run / vault / mantle state machine
    PlayerController.ts orchestration, look, snapshots, interpolation
    FirstPersonCamera.ts FOV, stride-locked bob, roll, lurches, step smoothing
    PlayerBody.ts       low-poly arms and shoes, procedural animation
  world/
    CollisionWorld.ts   cylinder vs yaw-rotated boxes, spatial hash, probes
    Props.ts            reusable rooftop prop kits (pure data)
    LevelData.ts        the level, composed from prop kits
    Level.ts            brushes -> merged meshes (a handful of draw calls)
    Materials.ts        shared materials + procedural canvas textures
    Sky.ts              gradient sky, clouds, PMREM env map for the glass
    CityGenerator.ts    instanced background skyline
    Checkpoints.ts      triggers, hints, respawn points
  game/
    Game.ts             composition root and the fixed-timestep loop
    GameState.ts        phase, run clock, best time
    Settings.ts         persisted settings
  ui/
    HUD.ts, Menu.ts     crosshair, timer, banners; menus and settings
  audio/
    AudioManager.ts     everything synthesised with the Web Audio API
  main.ts
```

Two deliberate architectural choices do most of the work:

**The level is data, not meshes.** `LevelData.ts` is an array of `Brush` objects
that is consumed by *both* the mesh builder and the collision world, so what you
see is exactly what you collide with. There is no second, hand-maintained
collision model to drift out of sync.

**Physics never imports Three.js.** `CollisionWorld`, `PlayerPhysics`,
`ParkourSystem`, `PlayerController` and the level data are plain TypeScript with
no renderer and no DOM. That keeps the simulation deterministic and — more
usefully — means the whole game can be *run headlessly in Node*, which is how the
level's completability is proven (below).

Simulation runs at a fixed 120 Hz with an accumulator; rendering interpolates
between the last two physics states, so movement is identical at 60, 144 or 30 FPS.

---

## Tests

```bash
npm test              # audit + typecheck + physics + camera + level
npm run test:browser  # headless Chromium end-to-end (needs a build first)
npm run test:shots    # the same, writing screenshots/
```

| Suite | What it proves |
| --- | --- |
| `tests/audit.mjs` | Architectural rules: no stray dependencies, physics stays Three-free and deterministic, no `requestFullscreen` / keyboard lock, no leftover TODOs, relative asset URLs in the build. |
| `tests/physics.test.mjs` | The real collision and movement code: landing, wall blocking, no tunnelling at 40 m/s, step-up, ceilings, jump apex, coyote time, jump buffering, slide headroom, wall-run exploit lockout, vault, mantle, frame-rate independence, and no NaN under 6 000 steps of random input. |
| `tests/camera.test.mjs` | The camera rig, driven by the real controller over real geometry: the single-frame step-up is smoothed below a bob-sized jolt without swallowing a genuine climb, the head dips exactly once per footstep *on* the footstep, the gait phase freezes in the air, the landing dip eases in instead of popping, take-off gets its own lurch, and camera-motion 0 removes the bob but keeps the step smoothing. |
| `tests/level.test.mjs` | The level: data integrity, red used only for traversal, every jump inside the analytic movement budget, both wall-run gaps genuinely unjumpable — and an **autopilot that drives the real physics from start to finish**, which is what "the level is completable" actually means. |
| `tests/browser.test.mjs` | The shipping build in headless Chromium: no page or console errors, the menu and settings work, synthetic `WASD` moves the player, pause/resume, respawn, and the autopilot reaching **LEVEL COMPLETE**. |

The browser suite is headless-only and never takes desktop focus. Pointer lock is
simulated by an init script injected before navigation; fullscreen and the
Keyboard Lock API are stubbed out so the game can never grab the screen or the
keyboard during a test. The game itself keeps ordinary pointer-lock controls.

---

## Performance

- The whole level merges into roughly a dozen draw calls, grouped by material and
  split into shadow casters and non-casters.
- The background city is instanced (a few `InstancedMesh`es, ~1 000 instances).
- One shared `BoxGeometry` and one shared material per surface type; all textures
  are generated procedurally at startup, so there are no network requests.
- Pixel ratio is clamped, the shadow camera is fitted to the playable bounds, and
  bloom is only enabled on the **High quality** setting.

## Settings

Mouse sensitivity, **camera motion** (set it to 0 to remove head bob, strafe roll,
wall-run tilt and landing dip entirely), volume, high quality and an FPS/speed
readout. Everything persists to `localStorage`.

Camera motion 0 deliberately does **not** disable step smoothing: running up a
kerb moves the feet by up to `STEP_HEIGHT` inside a single physics step, and the
rig spreads that over ~0.2 s. That removes a jolt rather than adding motion, so
switching it off would make the comfort setting less comfortable.
