# ROOFTOP FLOW — Vertical District

**ROOFTOP FLOW** is a complete first-person 3D parkour game for the desktop browser, built with **Three.js**, **TypeScript** and **Vite**. Sprint, slide, vault, wall-run and mantle across an original six-sector rooftop course high above the bright white-and-glass city of Meridian.

Everything you see and hear is generated in code: procedural canvas textures, shared/instanced geometry, a shader sky dome, a deterministic city skyline, a stylised first-person body, and Web Audio sound effects. There are no external models, textures, audio files, APIs or paid assets.

---

## Quick start

Requirements: **Node.js 20.19+** (or 22.12+) and a modern desktop browser with WebGL 2.

```bash
npm install
npm run dev
```

Open the URL printed by Vite (default `http://localhost:5173`). Click **Start Game** to capture the mouse and begin the run.

Other scripts:

```bash
npm run build      # type-check with tsc and produce a production bundle in dist/
npm run preview    # serve the production build locally
npm run typecheck  # TypeScript only
npm run test:e2e   # build, start a local preview server, run all headless test suites
```

---

## The game

You are a Runner crossing the rooftops of Meridian, District 07 — **442 m of route**, six sectors and five checkpoints. The clock starts on your first movement and keeps running through checkpoint restarts. Cross the red finish arch with all five checkpoints cleared to complete the level.

### Controls

| Input | Action |
|---|---|
| `W` `A` `S` `D` | Move |
| Mouse | Look around (pointer lock) |
| `Shift` | Sprint — top speed, wider FOV, momentum |
| `Space` | Jump (hold for a higher jump), wall kick, jump out of a slide |
| `Ctrl` / `C` | Slide — lowers the camera and collision height, preserves momentum under low ducts |
| `E` | Vault a low red barrier in front of you |
| `R` | Restart from the latest checkpoint |
| `Esc` | Pause / release the mouse |
| `M` | Mute / unmute procedural audio |

### Movement and parkour systems

- **Fixed 120 Hz simulation** with an accumulator and sub-stepped collision resolution, independent of render frame rate. Frame delta is clamped so tab switches never teleport the player.
- **Momentum-based running** — crisp ground acceleration, sideways-slip grip, limited air steering, gentle decay of earned over-speed (slides, slide-jumps, vaults, wall kicks), and no speed cut when landing.
- **Jumping** — variable jump height (taller while `Space` is held), **coyote time** (0.12 s), and **jump buffering** (0.14 s).
- **Sliding** — needs speed, gives a small burst, decays with friction, drops the camera and collider to 0.88 m, can clear full-width low ducts, and pops back up only when there is headroom. Jumping out of a slide keeps momentum.
- **Wall running** — airborne, fast, beside a red wall. The camera and body ease onto the wall plane, gravity is strongly reduced, speed is sustained, and the camera tilts toward the wall. `Space` kicks off away from the wall. Each wall can only be run once per airtime, and a run lasts at most 1.45 s, so there is no infinite wall-run exploit.
- **Vaulting (`E`)** — finds low obstacles in front of the player with a 2D ray vs. expanded AABB test, rejects tall walls/boxes and blocked landings, follows an arc that clears the obstacle top, and exits with preserved forward speed. The HUD crosshair and a `VAULT READY` badge light up when a vault is possible.
- **Ledge recovery** — if you fall just short of a rooftop, a rooftop edge between 0.28 m and 1.75 m above your feet catches you and lifts you smoothly onto the deck.
- **Respawn** — falling below the rooftops fades, resets velocity and movement state, and puts you at the latest checkpoint (or start). `R` does the same on demand. The clock never stops.
- **First-person camera** — smooth mouse look with adjustable sensitivity, speed-dependent FOV, subtle walk/sprint head bob, strafe roll, wall-run tilt, landing spring and jump kick, smooth slide height, and vault/mantle envelopes. **Camera motion: Reduced** scales these effects to 25% (and FOV kick to 40%).
- **Body feedback** — low-poly hands/sleeves are rendered as a dedicated first-person overlay pass (sprint pump, wall-side reach, vault push, mantle pull), and a waist-down rig with jacket hem, dark trousers and red trainers appears when you look steeply down.
- **Procedural audio** — footsteps, jump/land, slide loop and whoosh, wall-run and wall-kick, vault/mantle, wind by speed, checkpoint chime, finish arpeggio and UI clicks, all synthesised with Web Audio. No audio downloads.

### Level — six sectors, 442 m

| Sector | Rooftop(s) | What it teaches / tests |
|---|---|---|
| 01 — First Steps | Start roof → roof B | Sprint, vault barrier, slide under the first duct, short jump. **Checkpoint 01** waits on roof B. |
| 02 — Rooftop Jumps | B → C → D → E → F | Four sprint jumps with red take-off strips, lane shifts and a long sprint across roof F. **Checkpoint 02**. |
| 03 — Low Clearance | Roof G | Three full-width red ventilation ducts requiring timed slides. **Checkpoint 03**. |
| 04 — Wall Run | Roof G → roof H | A 14.5 m gap crossed by wall-running the long red fin on the right, with an optional kick-off. **Checkpoint 04**. |
| 05 — Flow State | Roof H → roof I | Vault → left-wall run across a second wide gap → vault → slide under a final duct → gap jump. **Checkpoint 05** on roof J. |
| 06 — Final Sprint | J → K → L → M | Three rooftop jumps at rising and falling heights, finishing under the large red finish arch. |

Every checkpoint has a numbered gate with a sign, floor strip and beacon lights. Gates arm **in sequence** and switch from red to cool white and a "CLEARED" sign when crossed; the HUD tracks progress and chapter names.

### Runner Vision

Red is reserved for traversal guidance rather than decoration:

- dashed route lines and triple-chevron floor arrows trace the intended line;
- take-off strips mark every jump edge;
- vent ducts, vault barriers, wall-run fins, checkpoint gates and the finish arch are red;
- rooftop access doors, pipes, roof flags and skyline masts repeat the accent;
- in-world signs label the action at each new mechanic, while the **Runner Vision** hint strip at the bottom of the HUD gives short contextual key prompts.

---

## Interface

- **Main menu** — original title lockup, start/controls buttons, **Mouse sensitivity** slider (`0.40× – 2.40×`), **Camera motion** toggle (Full / Reduced), personal-best time, animated 3D fly-by backdrop of the live level and city.
- **HUD** — minimal crosshair (turns red when a vault is available), run timer with six-node progress strip, sector label, checkpoint counter and best time, thumbed checkpoint banner, contextual hint strip, movement-state badge (`SLIDE`, `VAULT`, `WALL RUN`, `LEDGE MANTLE`, `LOW CROUCH`), speed readout and subtle speed vignette.
- **Pause menu** (`Esc`) — Resume, Restart checkpoint, Restart run, Controls, Main menu, plus live time/chapter/checkpoint readout and the same sensitivity & camera-motion settings. Opening Controls from pause and closing it with `Esc` returns to the pause menu.
- **Controls sheet** — key map plus three short tips (momentum, wall running, ledges).
- **Finish screen** — **LEVEL COMPLETE**, completion time, locally saved best time, "New personal best" badge when earned, checkpoint-by-checkpoint splits, top speed, respawn count, Restart Run and Main menu.
- **Persistence** — settings (`rooftop-flow.settings.v1`) and best time (`rooftop-flow.best-time.v1`) are saved in `localStorage` (with graceful fallbacks if storage is blocked).

---

## Visual and audio direction

- Bright procedural **sky dome shader**: blue zenith-to-horizon gradient, animated layered value-noise clouds, horizon mist and a soft sun glow; exponential fog blends the distance.
- Strong warm **directional sunlight** with dynamically-following shadow frustum (2048 PCF shadows) plus hemisphere fill and a procedural equirectangular environment map for glass/metal reflections; ACES tone mapping and sRGB output.
- Procedural canvas textures for **tiled rooftop concrete**, **office facades with reflective window bands**, blue/dark curtain-wall glass, white ribbon-window offices, roof-street ground, corrugated red ventilation metal, hazard stripes and every sign/floor stencil.
- **Procedural city**: deterministic PRNG places hundreds of instanced mid-rise and tower blocks in a corridor around the playable rooftops, with roof caps, mechanical units, red masts, landmark supertalls, hero billboards and two red lattice cranes. Playable buildings are distinct, textured, full-height towers so the course reads as real architecture above the city.
- Playable rooftop dressing: glass railings with bollards, louvred AC units with fans, glass skylights, red-door roof access bulkheads, red pipe runs, flags, a narrow red-truss skybridge and annex beside roof F, finish banners, checker trim and flags.
- **Performance**: shared unit geometries, instanced meshes for city blocks and all static level boxes/cylinders (grouped by material and shadow flag), billboarded signs as single planes, pixel ratio capped at 1.75, shadow-casting limited to the playable corridor, and no post-processing pass. Static production bundle is roughly 170 kB gzip.

---

## Project structure

```text
.
├─ index.html                  # Canvas + all menus/HUD markup
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
├─ README.md
├─ src/
│  ├─ main.ts                  # Bootstrap, debug hook, fatal-error fallback
│  ├─ vite-env.d.ts
│  ├─ styles/
│  │  └─ main.css              # Design system, menu/HUD/overlay styles, responsive tweaks
│  ├─ game/
│  │  ├─ Game.ts               # Renderer, sky/lights, fixed loop, phases, checkpoints, finish, debug API
│  │  └─ GameState.ts          # Sections, settings & best-time storage, constants
│  ├─ input/
│  │  └─ InputManager.ts       # Keyboard state, one-shot edges, look accumulation, test input injection
│  ├─ player/
│  │  ├─ PlayerController.ts   # Momentum controller: run, jump, slide, wall run, vault/mantle orchestration
│  │  ├─ PlayerPhysics.ts      # Axis-separated AABB collision, swept floors, ceilings, landing speed
│  │  ├─ ParkourSystem.ts      # Vault & ledge detection/plans (ray-AABB, clearance and landing checks)
│  │  ├─ FirstPersonCamera.ts  # Look smoothing, bob, FOV, roll, landing spring, action envelopes
│  │  └─ PlayerBody.ts         # Overlay arms pass + look-down waist/legs rig
│  ├─ world/
│  │  ├─ Level.ts              # All rooftops, props, ducts, walls, gates, finish arch, hints, batching
│  │  ├─ CityGenerator.ts      # Instanced skyline, billboards, cranes, ground, dressing
│  │  ├─ CollisionWorld.ts     # Box collider registry + 2D/3D overlap & ray helpers
│  │  ├─ Checkpoints.ts        # Checkpoint definitions and sequential tracker/splits
│  │  └─ materials.ts          # Procedural textures, material library, sign/floor-decal factories
│  ├─ ui/
│  │  ├─ HUD.ts                # HUD bindings, timer, hints, banners, speed, crosshair
│  │  └─ Menu.ts               # Menu, controls, pause, finish screens & settings widgets
│  ├─ audio/
│  │  └─ AudioManager.ts       # Procedural Web Audio one-shots and continuous noise layers
│  └─ utils/
│     └─ math.ts               # clamp/lerp/damp/easing, time formatting, seeded PRNG
└─ tests/
   ├─ harness.mjs              # Headless Chromium harness with pre-navigation pointer-lock simulation
   ├─ playtest.mjs             # Starts a preview server and runs all suites
   ├─ physics.mjs              # 16 mechanics/collision tests
   ├─ fullrun.mjs              # Autopilot completes the full level start → finish
   ├─ ui.mjs                   # Menu, settings, pause, checkpoint, respawn, finish & persistence flows
   └─ realtime.mjs             # Live-loop keyboard/mouse/mute/restart/pause checks
```

---

## Automated testing

The project includes a headless Playwright test suite (`playwright-core` is a dev dependency; no test framework is bundled into the game itself).

```bash
npm run test:e2e
```

`tests/playtest.mjs` builds the project, starts `vite preview` on a free local port, and runs four suites:

1. **physics** — 16 tests covering sprint/walk caps, timer, vault success and rejection, sliding under/being blocked by ducts, variable jump height, gap jump, both wall runs (with auto-mantle and wall-kick), ledge mantle, slide-jump momentum, coyote time, jump buffering and fall respawn. Tests drive a deterministic 120 Hz input hook (`window.__rooftopFlow.simulate`) so results do not depend on rendering speed.
2. **fullrun** — an in-page autopilot executes the entire six-sector route with real controller inputs, collecting all five checkpoints and crossing the finish line (46–48 s clean run).
3. **ui** — menu/controls, settings apply + persist across reload, mocked pointer-lock start, pause freezing the clock, controls-from-pause, resume, restart run, checkpoint trigger/gate/HUD, fall respawn to latest checkpoint, pause-restart-checkpoint, quit-to-menu, first finish/new best, slower second run keeping the old best, finish restart/menu.
4. **realtime** — unfrozen live render loop with real keyboard events, synthetic pointer-lock mouse look, mute toggle, `R` respawn, and `Esc` pause/resume.

**Headless safety:** the harness launches Chromium with `headless: true`, uses no OS-level input, simulates `requestPointerLock` / `pointerLockElement` / `exitPointerLock` through an init script **before navigation**, and disables fullscreen and keyboard lock. No desktop focus, mouse capture or real keyboard input is used. `CHROME_PATH` can override browser discovery; otherwise the harness uses Playwright's browser or an existing cached Chromium build.

---

## Tips for a clean run

1. Hold `Shift` almost everywhere — speed is your safety margin on every gap.
2. Jump in the last half-metre before an edge, not early. Hold `Space` for full height.
3. Start each slide a stride or two before a duct; stay low through it and sprint out.
4. On a red wall, jump alongside it and keep moving forward; wall-running carries you across even without kicking off, and `Space` near the far side gives a comfortable boost.
5. If a jump looks short, aim for the lip: the ledge mantle will catch you. If you drop off the roof, you will respawn at the latest gate.
