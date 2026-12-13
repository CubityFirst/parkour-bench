# ROOFTOP FLOW

A first-person parkour run across a bright, minimalist city, built with
**Three.js + TypeScript + Vite**. Sprint, slide, vault, wall-run and ledge-climb
your way across twenty-two rooftops to a red finish gate.

No external models, no textures on disk, no backend, no paid assets — every
mesh is procedural geometry and every texture is drawn into a canvas at load
time. Sound is synthesised with the Web Audio API.

---

## Running it

```bash
npm install
npm run dev
```

Then open the printed URL (usually <http://localhost:5173>) in a desktop
browser, click **START RUN**, and click the page once more if the mouse is not
captured.

```bash
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
npm run test       # both headless checks below
npm run test:route # proof that the level is completable
npm run test:physics # collider integrity + frame-rate independence
```

Requires a desktop browser with WebGL 2 (Chrome, Edge, Firefox or Safari 15+).

---

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump — hold for height, tap for a short hop |
| `Ctrl` / `C` | Slide (at speed) / crouch (when slow) |
| `E` | Vault the obstacle in front of you |
| `Space` during a wall run | Jump off the wall |
| `R` | Restart from the last checkpoint |
| `Esc` | Pause and release the mouse |

Sprinting into a low red obstacle vaults it automatically. Falling just short
of a ledge grabs it: hold forward and you pull yourself up.

---

## The level

One continuous course, six sections, eight checkpoints. A good run takes about
**70–110 seconds**; the theoretical best line is ~55 s.

| # | Section | What it teaches / tests |
| --- | --- | --- |
| 1 | Tutorial | Running, sprinting, vaulting, sliding, a first short gap, a ledge climb |
| 2 | Rooftop jumps | Five sprinting gaps from 5.4 m to 6.8 m |
| 3 | Sliding challenge | Six full-width vent ducts — you cannot jump them, only slide |
| 4 | Wall run | A 12.5 m gap with a red-painted alley; impossible with a plain jump |
| 5 | Parkour combination | Vault → slide → narrow bridge → wall run → ledge climb |
| 6 | Final sprint | Four fast gaps to the red finish gate |

Falling off respawns you at the last checkpoint with your velocity cleared. The
run timer keeps going, so the fast line is also the clean line.

**Runner vision.** Red is used only where it means something: take-off edges,
landing stripes, vault crates, vent ducts, wall-run faces, checkpoint lines and
the finish gate. Everything else stays white, grey or glass.

---

## Movement model

All of the feel lives in [`src/player/PlayerConfig.ts`](src/player/PlayerConfig.ts).
The headline numbers:

| | |
| --- | --- |
| Sprint speed | 11.0 m/s |
| Jump | 8.4 m/s, gravity 24 m/s² (≈1.47 m high, 0.70 s of air) |
| Flat sprinting jump | ≈7.6 m — so no required gap is wider than 6.8 m |
| Slide | boosts to 13.2 m/s, decays over ≤1.4 s |
| Wall run | 10.6 m/s along the wall, ≤1.9 s, gravity cut to 2.6 m/s² |

Deliberate design decisions:

- **Fixed 120 Hz simulation** with an accumulator and render interpolation, so
  jump height, slide length and wall-run distance are identical at 30 fps and
  at 240 fps.
- **Momentum is protected, never manufactured.** Ground acceleration can
  redirect your velocity but cannot increase it beyond your current speed, so
  weaving left and right cannot be farmed into unlimited acceleration. Running
  above top speed (after a slide or a wall jump) only bleeds off gently.
- **Forgiveness by default**: coyote time (0.12 s), jump buffering (0.16 s),
  automatic step-up over small lips, and ledge recovery that catches a jump
  that lands slightly short.
- **A parkour move is only started once its destination is proven safe** — free
  standing space and supported ground are both checked before a vault or a
  mantle begins, which is why the moves cannot clip you into geometry.
- **Wall runs cannot be abused**: capped duration, a chain limit of four
  attaches before you must touch the ground, decaying wall-jump height, and no
  re-latching onto the wall you just left.

---

## Collision

The whole world is a list of axis-aligned boxes in a uniform XZ grid
([`src/world/CollisionWorld.ts`](src/world/CollisionWorld.ts)). Movement is
resolved one axis at a time with push-outs, which is simple enough to reason
about completely and has no failure modes at speed:

At the 120 Hz step the player advances at most ~0.18 m, while the body itself is
0.72 m across — so an obstacle would have to be skipped by more than 0.9 m in a
single step to be tunnelled through. It cannot happen.

---

## Verifying the level

Two headless checks run the **real** physics, parkour and collision code — no
mocks, no browser, no desktop focus. `npm test` runs both.

### `npm run test:route` — the level is completable

A scripted bot drives the real `PlayerController` along the route under five
timing profiles: jumping on time, late, early, with sloppy aim, and late *and*
sloppy. It fails if any profile cannot reach the finish.

```
ROUTE CHECK --------------------------------------------------
  waypoints: 50   checkpoints: 8   parts: 220
  PASS  on time            54.1s  cp 8/8  top 13.2 m/s
  PASS  jumping late       54.1s  cp 8/8  top 13.2 m/s
  PASS  jumping early      54.2s  cp 8/8  top 13.2 m/s
  PASS  sloppy aim         55.6s  cp 8/8  top 13.2 m/s
  PASS  late + sloppy aim  55.5s  cp 8/8  top 13.2 m/s

  mechanics used: 19 jumps, 6 vaults, 10 slides, 2 wall runs,
                  4 ledge climbs, 29 landings
```

The mechanics tally is the other half of the point: it proves the course
actually *uses* everything that was built, rather than merely being walkable.

### `npm run test:physics` — the simulation holds up

Two invariants the route check cannot see, because it always advances the
simulation by exactly one fixed step per iteration:

* **Collider integrity in low tunnels.** Standing up or jumping while crouched
  under a 1.15 m duct must never grow the capsule into the ceiling. The
  axis-separated solver cannot undo that kind of penetration — every axis
  resolves behind where it started and clamps back — so the body would freeze
  in place and sink below the roof. The probe asserts the feet never drop below
  the roof, never teleport onto the duct, and never intersect solid geometry.

* **Frame-rate independence of input.** The simulation runs at a fixed 120 Hz
  inside a variable-rate render loop, so a 144 Hz or 240 Hz display produces
  rendered frames that advance the simulation by *zero* steps. The probe taps
  jump at twelve different offsets at nine refresh rates from 30 Hz to 360 Hz
  and asserts that every tap registers and that the apex is identical to the
  millimetre.

```
  PASS   30 Hz: every jump tap registers (apex 1.126 m)
  ...
  PASS  360 Hz: every jump tap registers (apex 1.126 m)
  PASS  jump height is frame-rate independent (spread 0.0 cm)
```

### `tools/browser-smoke.mjs` — it runs in a real browser

Optional, and not a dependency of the game. It launches headless Chromium,
drives the tutorial section with synthetic DOM events only, exercises
pause/resume, and screenshots every section.

```
npm run dev -- --port 5191
npm i -D playwright-core && npx playwright install chromium
GAME_URL=http://localhost:5191/ node tools/browser-smoke.mjs
```

It never takes desktop focus and never reads a real mouse or keyboard: pointer
lock is simulated by an init script injected *before* navigation, and the
Fullscreen and Keyboard Lock APIs are stubbed to reject. The game itself uses
only the Pointer Lock API, so normal controls are unaffected.

---

## Project layout

```
src/
  main.ts                    entry point
  game/
    Game.ts                  renderer, loop, triggers, wiring
    GameState.ts             run timer, best time, phases
    Input.ts                 keyboard + pointer lock (no fullscreen/keyboard lock)
    Settings.ts              persisted options
  player/
    PlayerConfig.ts          every tunable movement value
    PlayerState.ts           player state + input/event types
    PlayerPhysics.ts         acceleration, friction, gravity, collision response
    ParkourSystem.ts         slide, wall run, vault, ledge recovery
    PlayerController.ts      fixed-step glue, respawning
    FirstPersonCamera.ts     mouse look + procedural camera motion
    PlayerBody.ts            first-person arms and legs (own render pass)
  world/
    levelData.ts             the entire course, as data
    Level.ts                 merges the course into ~10 draw calls
    CollisionWorld.ts        AABB broad phase + queries
    CityGenerator.ts         background city and skyline
    Checkpoints.ts           swept trigger volumes
    Sky.ts                   sky, sun and clouds in one shader
    Materials.ts             canvas-drawn textures and materials
    Palette.ts               the colour language
  ui/
    HUD.ts                   crosshair, timer, speed, hints, toasts
    Menu.ts                  menus, settings, pause, results
  audio/
    AudioManager.ts          Web Audio synthesis
  styles/main.css
tools/
  route-check.ts             headless completability proof
  physics-probe.ts           collider + frame-rate invariants
  browser-smoke.mjs          optional headless browser check
```

---

## Performance notes

- The level and the whole background city are merged into a handful of static
  meshes — roughly a dozen draw calls for the entire world.
- Shadow casting uses a single 2048² cascade that follows the player, so only
  nearby geometry is ever rendered into it.
- Bloom is subtle and thresholded above the brightness of a sunlit white roof,
  so it highlights the sky rather than washing out the architecture.
- If the frame rate stays below 45 fps for four seconds the game drops bloom,
  the pixel ratio and the shadow resolution once, automatically.

## Settings

Mouse sensitivity, camera motion (down to zero for players who dislike head
bob), field of view, volume, invert look, always-sprint, bloom and the speed
readout — all saved to `localStorage`, along with your best time.
