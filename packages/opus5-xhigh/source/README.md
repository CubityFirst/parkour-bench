# ROOFTOP FLOW

A first-person parkour game for the browser, built with **Three.js + TypeScript + Vite**.
Sprint, slide, wall-run and vault your way across a bright white rooftop skyline and beat
your best time to the red finish gate.

No engine, no frameworks, no external assets — every mesh, texture and sound is generated
procedurally at runtime, and the physics/collision system is hand-written.

---

## Quick start

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default <http://localhost:5173>) and click **START RUN**.
The game asks for pointer lock on start; click the canvas if the browser blocks it.

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | `tsc --noEmit` type-check, then a production bundle into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check only |

Requires Node 20.19+ (Vite 7) and a WebGL2-capable browser (Chrome, Edge, Firefox, Safari 16+).

---

## Controls

| Action | Key |
| --- | --- |
| Move | `W` `A` `S` `D` |
| Look | Mouse |
| Sprint | `Shift` (hold) |
| Jump | `Space` (hold longer = higher) |
| Slide / crouch | `Ctrl` or `C` (hold) |
| Vault / mantle / interact | `E` |
| Restart from last checkpoint | `R` |
| Pause | `Esc` |

Vaults and mantles also trigger automatically when you run into a chest-high obstacle with
enough speed — `E` is there for when you want to force one.

**Settings** (main menu → `SETTINGS`, also reachable from the pause menu): mouse
sensitivity, camera-motion amount (`FULL` / `REDUCED` / `OFF` for head-bob, roll, FOV kick
and landing dip), field of view, bloom, audio volume and an FPS counter. Settings and your
best time persist in `localStorage`.

---

## The level

One continuous rooftop route, roughly **55–75 seconds** for a clean run, descending across
six signposted sections:

1. **First steps** — walk, sprint, jump, and your first auto-vault and slide.
2. **Rooftop jumps** — a chain of gaps that need a sprinting running jump.
3. **Slide gauntlet** — four low beams spaced so you have to slide, stand, re-accelerate and slide again.
4. **Wall run** — a gap far too wide to jump; the hazard-striped wall on your right is the only way across.
5. **Combination** — vault, wall run, mantle a ledge, and a descending chain of hops.
6. **Final sprint** — downhill roof-hopping into the red finish gate.

Five checkpoints are placed along the way. Falling off the city respawns you instantly at the
last one with velocity, slide state and wall-run budget cleared — the run clock keeps going,
so a fall costs time rather than a life, and your fall count is shown on the finish screen.
`R` does the same thing on demand.

**Runner Vision**: anything painted red is traversable — ducts and crates to vault, beams to
slide under, striped walls to run along, ledges to mantle, arrow decals pointing the way, and
the finish gate itself. Everything white or grey is just architecture.

---

## Movement model

Momentum is the whole game, so the movement is tuned like a Quake/Source-family controller
rather than a character controller:

- **Fixed 120 Hz timestep** with an accumulator (max 8 steps per frame) and interpolated
  rendering — identical physics at 30, 60, 144 or 240 FPS.
- **Ground acceleration + friction** curves, plus a separate air-acceleration clamp so you
  keep air control without gaining free speed.
- **Coyote time** (0.13 s), **jump buffering** (0.16 s) and **variable jump height** (release
  `Space` early to cut the arc).
- **Sliding** gives a forward boost, shrinks the collider to 0.95 m, decelerates linearly
  (so a slide actually carries ~7 m) and can be jumped out of. If you are too slow to slide,
  you crouch instead — you can never get stuck under a beam.
- **Wall running** latches when you are fast enough and parallel to a flagged surface;
  gravity is scaled to 16 %, the camera rolls 13°, and each jump is limited to three wall
  contacts with a relatch delay, so you cannot ping-pong up a corner forever.
- **Vaulting and mantling** are scripted moves over deterministic box probes: the landing
  point is computed from the far edge of the obstacle, so you always end up *past* it with
  your approach speed preserved.

Collision is a swept AABB against a "box soup" stored in a 2D spatial hash over XZ.
Movement is resolved axis-by-axis (X, Z, then Y) with a 0.13 m sub-step cap, step-up for
curbs and parapets, ground snapping across roof seams, and a depenetration safety net.
There are no invisible walls anywhere on the route.

---

## Visual + audio direction

- Custom sky-dome shader (zenith→horizon gradient, in-shader sun disc and halo) with a
  sparse procedural cloud dome, distance fog, and a PMREM environment map generated from
  the sky itself.
- ACES filmic tone mapping, soft directional shadows from a sun that follows the player on a
  snapped grid, subtle bloom via `EffectComposer`.
- All textures are drawn to `<canvas>` at load (concrete, window facades, glass, steel
  grating, hazard stripes, signage) and reused across shared materials.
- Props are merged per-material into batched geometry, and the background city is a handful
  of `InstancedMesh` draws from a seeded PRNG — the whole scene is ~90 draw calls and
  ~20 k triangles.
- Sound is 100 % Web Audio: a noise buffer plus filters and oscillator envelopes for
  footsteps, jumps, landings, slides, wall runs, vaults, checkpoints, wind (mapped to speed)
  and the finish chime.

---

## Project layout

```
index.html              HUD + overlay markup, canvas
src/
  main.ts               entry point, boots Game
  styles/main.css       design system (white / grey / #e2231a red)
  game/
    Game.ts             renderer, composer, lights, fixed-timestep loop, pointer lock, run flow
    GameState.ts        run clock, falls, best time, time formatting
    Input.ts            keyboard/mouse state, semantic getters
    Settings.ts         persisted settings + best time
  player/
    PlayerController.ts per-frame + per-step glue between input, parkour and physics
    PlayerPhysics.ts    collide-and-slide movement, friction/acceleration, modes
    ParkourSystem.ts    slide / wall run / vault / mantle state machine and probes
    FirstPersonCamera.ts yaw-pitch-roll, head bob, FOV kick, landing dip
    PlayerBody.ts       view-model arms + world-space legs
    Tuning.ts           every physics constant in one place
  world/
    Level.ts            the actual route: roofs, gaps, props, checkpoints, hints
    CollisionWorld.ts   AABB box soup + spatial hash + surface flags
    Props.ts            batched prop builder (roofs, ducts, beams, railings, signs, gate)
    Materials.ts        procedural canvas textures and shared materials
    Sky.ts              sky dome, clouds, fog, environment map
    CityGenerator.ts    instanced background skyline
    Checkpoints.ts      checkpoint + hint trigger volumes
  ui/
    HUD.ts              timer, speed bar, section progress, hints, toasts
    Menu.ts             screen stack and settings binding
  audio/
    AudioManager.ts     procedural Web Audio SFX
```

`src/player/Tuning.ts` is the file to edit if you want to change how the game feels — every
speed, acceleration, timing window and parkour threshold lives there, and the level sizes its
gaps from the derived `JUMP_REACH` constant so the route stays physically possible.

---

## Debug console API

While the page is open, `window.ROOFTOP_FLOW` exposes `snapshot()`, `startRun()`,
`teleport(x, y, z, yaw)`, `look(yaw, pitch)`, `setSetting(key, value)`, `hideUi(bool)` and
`freeCam(...)` for inspecting the level or scripting test runs.
