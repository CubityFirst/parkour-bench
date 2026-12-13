# ROOFTOP FLOW

A first-person rooftop parkour game for the browser — Three.js, TypeScript, Vite.
Sprint, slide, vault and wall-run across **SKYLINE DISTRICT**: one continuous
620-metre route over a bright white city, from the warm-up roof to the red
finish gate.

![The wall-run corridor](tests/shot-4-wallrun.png)

---

## Running it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (http://localhost:5173 by default) and click
**START GAME**. Click the canvas if the mouse is ever released.

```bash
npm run build     # type-check + production bundle into dist/
npm run preview   # serve the production bundle
```

Requires a desktop browser with WebGL 2 (Chrome, Firefox, Edge).
There are no external assets — every texture, mesh and sound is generated at
runtime, so the whole game is one ~540 kB bundle.

---

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump — hold for height, tap for a short hop. Also wall-jumps. |
| `C` / `Ctrl` | Slide (while running) · crouch (while still). Prefer `C`: browsers claim `Ctrl`+`W`. |
| `E` | Vault / mantle |
| `R` | Restart from the last checkpoint |
| `Esc` | Pause |

Two things happen automatically so a run never stalls on a key press:
sprinting straight into a low obstacle **vaults** it, and falling into a
reachable ledge **mantles** onto it. `E` does both on demand.

---

## The movement model

All tuning lives in one object, `MOVE` in
[src/player/PlayerPhysics.ts](src/player/PlayerPhysics.ts). The numbers the
level was designed against:

| | |
|---|---|
| Sprint speed | 11.0 m/s (walk 6.2, slide launch 13.6) |
| Jump | 9.0 m/s → **1.56 m apex, 0.69 s airtime, ~7.6 m of flat reach** |
| Gravity | 26 m/s² |
| Coyote time / jump buffer | 0.13 s / 0.16 s |
| Wall run | 1.55 s max, gravity ×0.16 rising to ×0.41 |
| Slide | 1.45 s max, 5.6 m/s² friction, body height 1.80 → 0.95 m |

Acceleration uses the Quake model: input only ever adds speed *along* the wish
direction and never pushes its projection past the wish speed. Momentum earned
from a slide or a wall jump therefore survives — you can leave a slide at
13.6 m/s and keep it through the next three jumps, which is the whole point of
the scoring. Friction is heavy (11) when you let go of the stick and light
(1.2) while you are steering, so stops are crisp without the top speed being
set by drag.

The simulation runs at a **fixed 120 Hz** step with sub-stepping inside each
step, independent of the display refresh rate.

### Parkour

* **Slide** — launches at 13.6 m/s from a sprint, bleeds speed, and can be
  jumped out of to convert it into distance. If the slide ends under a duct
  the player keeps crawling instead of getting stuck; they stand up the moment
  there is headroom.
* **Wall run** — attaches to red `wallrun` surfaces when airborne above
  6.4 m/s, holds you against the wall, cuts gravity, tilts the camera, and
  ends on a wall jump or after 1.55 s. You cannot re-attach to the *same* wall
  without touching the ground first, so there is no infinite ladder.
* **Vault / mantle** — scripted interpolated moves. The destination is
  validated with a body-sized fit test *before* the move starts, which is why
  the player can never end up inside geometry. Vaults only trigger on props
  and crates, never on parapets or building walls, so sprinting into a roof
  edge will not throw you off it.

---

## The level

Six sections, ~620 m, all axis-aligned boxes so what you see is exactly what
you collide with. Required gaps are 6.0 m or under (flat reach is 7.6 m); the
three wall-run gaps are 11–12 m, past what any normal jump covers.

| Section | What it teaches |
|---|---|
| 1 — Warm up | Run, sprint, vault a crate, slide under a duct, first gap |
| 2 — Rooftop jumps | 6 m flat, 5 m with a 1 m rise, 6 m dropping 2.5 m |
| 3 — Vent field | Four ducts in a row — chain the slides to keep speed |
| 4 — Wall run | A 12 m gap. The red wall beside the runway is the only way across |
| 5 — Combination | Vault, gap, slide, and a second wall run on the *left* |
| 6 — Final sprint | A long descending chain, a third wall run, the finish gate |

Eleven checkpoints; falling respawns you at the last one, about a second of
lost ground rather than a long drop. A clean optimal line is **~60 s**; a
first playthrough is usually 90–150 s.

**Runner vision.** Red marks only what you can act on: vault crates, duct
beams, wall-run surfaces, the thin rails and dashes painted along the racing
line, and the finish gate. Everything else is white, grey or glass.

---

## Architecture

```
src/
  main.ts                     entry point + WebGL failure message
  game/
    Game.ts                   renderer, scene, lights, fixed-step loop, glue
    GameState.ts              timer, best time, settings persistence
    Input.ts                  keyboard + relative mouse, edge-triggered keys
  player/
    PlayerController.ts       input -> intent -> movement model
    PlayerPhysics.ts          the body: AABB, integration, collide-and-slide
    ParkourSystem.ts          slide, wall run, vault, mantle
    FirstPersonCamera.ts      yaw/pitch, bob, roll, tilt, dip, speed FOV
    PlayerBody.ts             procedural forearms and feet
  world/
    Level.ts                  SKYLINE DISTRICT, built from boxes
    CollisionWorld.ts         AABB broadphase, swept moves, raycasts
    CityGenerator.ts          instanced background skyline
    Checkpoints.ts            progress + respawn poses
    Materials.ts              procedural textures, sky dome, environment map
  ui/
    HUD.ts                    crosshair, timer, speed, hints, toasts
    Menu.ts                   main menu, settings, pause, finish
  audio/
    AudioManager.ts           Web Audio synthesis — no files
  styles/main.css
```

**Collision.** The world is a flat list of axis-aligned boxes in a uniform XZ
grid. Movement is resolved one axis at a time, sub-stepped so a single move
never exceeds 0.22 m — that is what stops high-speed tunnelling. Small lips
are stepped over automatically (0.42 m), with a fit test before the step so
the player never climbs into a ceiling.

**Rendering.** Level geometry is merged per material, so the whole level is
about a dozen draw calls; the background city is three `InstancedMesh`es and
the street is one plane. Per-box UVs are rescaled at build time so textures
tile at constant density regardless of surface size. Shadows are a single
2048² cascade that follows the player.

---

## Settings

Mouse sensitivity, invert Y, master volume, shadows on/off, visible hands, and
**reduce camera motion** (scales head bob, roll, wall tilt, landing dip and
speed FOV down to 25%). All persisted to `localStorage`, along with your best
time.

---

## Tests

A headless harness drives the real game — real `KeyboardEvent`s, real physics,
no shortcuts — through the whole level and asserts it completes:

```bash
npm run build
node tests/smoke.mjs
```

It launches headless Chrome with software WebGL, **simulates pointer lock
before navigation** and leaves fullscreen and keyboard lock disabled, so it
never takes desktop focus or captures real input. It checks boot, rendering,
ground contact, jump height, wall solidity, high-speed tunnelling, then runs a
waypoint bot through all six sections and verifies the finish, the best-time
save and every checkpoint. `node tests/shots.mjs` writes gameplay stills.

The only test-facing hook in the game is `debug.advance(seconds)`, which steps
the simulation without waiting on frames — the software renderer runs at about
6 fps, which would otherwise make a 60-second run take five minutes.
