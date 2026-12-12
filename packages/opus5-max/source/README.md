# ROOFTOP FLOW

A first-person parkour runner in the browser — Mirror's Edge by way of WebGL. Sprint,
slide, vault, wall-run and mantle your way across a bright white skyline on a single
hand-built rooftop course, chasing your own best time.

Built with **Three.js + TypeScript + Vite**. No game engine, no external models or
textures, no backend — every surface, sound and skybox is generated at runtime.

---

## Quick start

Requires **Node.js 18+** (20+ recommended).

```bash
npm install
npm run dev
```

Vite prints a local URL (default <http://localhost:5173>). Open it, click **START RUN**,
and click the canvas to capture the mouse.

### Other scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot module replacement |
| `npm run build` | Type-check (`tsc --noEmit`) then build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check only |

The build uses a relative `base`, so `dist/` can be served from any path — a sub-folder,
an S3 bucket, `python -m http.server`, whatever. No server-side code is involved.

---

## Controls

| Input | Action |
| --- | --- |
| **W A S D** | Move |
| **Mouse** | Look |
| **Shift** (hold) | Sprint |
| **Space** | Jump · wall-jump · mantle a ledge you are facing |
| **Ctrl** / **C** (hold) | Slide · roll on a hard landing |
| **E** | Vault (also happens automatically when you hit a low obstacle fast) |
| **R** | Restart from the last checkpoint |
| **Esc** | Pause / release the mouse |

Pointer lock holds the mouse while you run. Esc releases it; clicking the canvas takes
it back. Mouse sensitivity, camera motion, volume, quality and the FPS counter all live
in the menu and persist to `localStorage`.

**Camera motion** scales every piece of view shake at once — head bob, speed FOV, strafe
roll, wall-run tilt, landing kicks. Drag it to 0 for a completely still camera.

---

## The course

Six sections, five checkpoints, roughly **60–120 seconds** on a first clean run (a
perfect line is a lot faster). Falling respawns you at the last checkpoint.

1. **Rooftop basics** — a quiet roof that teaches sprint, jump, slide and vault with
   contextual hints.
2. **The gaps** — three roofs at descending heights, linked by a red ramp.
3. **Slide gauntlet** — four ducts and a crate in a canyon, taken at full speed.
4. **Wall run** — a 12 m gap with no floor. Run the red panel across it.
5. **Combination** — vaults, slides, a second wall run, a mantle and a drop.
6. **Final sprint** — four roofs and a red finish gate.

Red is the only saturated colour in the level and it always means *this way*: paint on
the deck, chevrons into a jump, panels you can wall-run, posts marking a checkpoint.
Everything else is white concrete, grey trim and blue glass.

---

## How it works

```
src/
  main.ts                     bootstrap, error screen, window.game debug handle
  core/
    Input.ts                  keyboard + mouse, pointer lock, 160 ms press buffer
    MathUtils.ts              clamp / lerp / frame-rate-independent damp / PRNG
    Settings.ts               persisted settings + best time
  game/
    Game.ts                   renderer, lighting, post-processing, fixed-step loop
    GameState.ts              phase machine, run timer, best-time storage
  player/
    PlayerController.ts       the state machine: ground, air, slide, wall run, vault, mantle
    PlayerPhysics.ts          swept-AABB capsule movement with step-up
    ParkourSystem.ts          wall / vault / ledge probes against the collision world
    FirstPersonCamera.ts      look, head bob, speed FOV, roll, impact kicks
    PlayerBody.ts             low-poly arms and legs
  world/
    Level.ts                  the hand-authored course
    Builder.ts                batches boxes into merged meshes per section
    CollisionWorld.ts         uniform-grid broadphase over static AABBs
    Materials.ts              procedural canvas textures + shared materials
    Props.ts                  ducts, vents, railings, penthouses, paint, ramps
    CityGenerator.ts          instanced background skyline
    Checkpoints.ts            checkpoint gates and the finish trigger
  ui/
    Menu.ts                   main menu, controls, settings, pause, finish
    HUD.ts                    crosshair, timer, speedometer, hints, toasts
  audio/
    AudioManager.ts           procedural Web Audio SFX
  styles/main.css             all UI styling
```

### Movement

A Quake-style acceleration model (project velocity onto the wish direction, add the
shortfall up to an acceleration budget) with friction cut to 30 % while steering, so
turning costs you very little speed and momentum carries through a whole section. Air
control accelerates you but cannot raise your speed past the air cap, which keeps air
strafing expressive without letting it generate speed.

Jumps get coyote time (130 ms), a press buffer (160 ms), and a gravity multiplier that
rises when you release Space early, so tap and hold give meaningfully different heights.

Sliding multiplies your speed by 1.14 (capped), then bleeds it off — chaining slides
loses speed compared to sprinting, so there is no slide-spam exploit. Wall runs are
limited by time, by a minimum entry speed, and to three per airtime, and only two
buildings in the level are wall-runnable at all, so a wall run never triggers by
accident and never becomes an elevator.

**The simulation runs on a fixed 1/120 s timestep** with an accumulator and up to 12
steps per frame; rendering interpolates the camera between the last two physics states.
Physics are identical at 30, 60 or 240 FPS.

### Collision

Static AABBs in a uniform grid (8 m cells). Movement is swept per axis — Y first, then X
and Z — in sub-steps capped at 0.2 m so nothing tunnels at 14 m/s. Step-up is handled by
retrying a blocked horizontal move 0.46 m higher. Colliders carry flags
(`NoWallRun`, `NoVault`, `NoMantle`), which is how parapets stay unclimbable and the
wall-run panels stay the only runnable surfaces.

### Rendering

- One merged mesh per (section × material), so a 225-collider level draws in ~100–270
  calls at ~50 k triangles.
- The background city is 3 `InstancedMesh`es, ~3300 buildings, tinted bluer with
  distance to fake aerial perspective.
- Sky is a canvas-painted equirectangular texture, also run through `PMREMGenerator` to
  light the glass — so reflections match the sky for free.
- Sunlight is a single directional light with a 2048² PCF-soft shadow map whose camera
  follows the player and snaps to texel boundaries to stop shadow crawl.
- ACES Filmic tone mapping with a mild `UnrealBloomPass`, rendered through a
  multisampled render target so MSAA survives post-processing.
- Textures (concrete, grating, facades, glass, roughness noise) are drawn to canvases at
  startup — nothing is fetched.

**Quality** in the menu drops the pixel-ratio cap for weaker GPUs. Everything shares
geometries and materials, and `Game.dispose()` releases them.

---

## Debugging

`window.game` exposes the live instance in dev — `game.player`, `game.level`,
`game.collision`, `game.state`. Useful pokes:

```js
game.player.position.set(84, 38, 0.6)   // teleport to the gauntlet
game.state.phase                        // 'menu' | 'playing' | 'paused' | 'finished'
game.collision.size                     // collider count
```

Settings and best time are stored under the `rooftop-flow.*` keys in `localStorage`.
