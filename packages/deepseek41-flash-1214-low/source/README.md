# ROOFTOP FLOW

A bright, fast, first-person rooftop parkour game built with **Three.js**, **TypeScript** and **Vite**. Sprint across white rooftops above the sunlit city of Meridian Heights, vault red barriers, slide under ventilation ducts, run red walls and finish through the gantry at Sector 07.

Everything you see and hear is generated at runtime: procedural canvas textures, shared primitive geometry, an instanced skyline, a shader sky and synthesized Web Audio effects. There are no external models, textures, fonts, audio files or APIs.

## Run it

Requires Node.js 20.19+ (or 22.12+) and a desktop browser with WebGL 2.

```bash
npm install
npm run dev
```

Open the printed URL (by default `http://127.0.0.1:5173`) and click **Start Run**. Click the game view once if the browser asks to capture your mouse.

Production build and local preview:

```bash
npm run build
npm run preview
```

## Controls

| Input | Action |
|---|---|
| `W` `A` `S` `D` | Move (arrows also work) |
| Mouse | Look around |
| `Shift` | Sprint |
| `Space` | Jump (hold for a higher arc; press again during a wall run to wall-jump) |
| `Ctrl` / `C` | Slide while running; jump out of a slide to keep the speed |
| `E` | Vault red barriers (also optional red-topped AC units) |
| `R` | Restart from the latest checkpoint |
| `Esc` | Pause / release the mouse |

Missing a roof, falling below the skyline or resting in the void fades to black and respawns you at the latest checkpoint with velocity and movement state reset. The timer keeps running across respawns.

## The run

One continuous course, 14 rooftops plus a red-sided glass bridge and about 290 m of route, grouped into six readable sections. Red floor chevrons, launch pads, signs and walls act as **Runner Vision**; white architecture and object placement carry the route when red is absent.

1. **Movement tutorial** — a large starting roof with a red vault barrier, a low red duct to slide under, and a short gap into the first rooftop jump.
2. **Rooftop jumps** — four offset roofs separated by gaps of 4.6 m with gentle height changes and veer-left/right guidance.
3. **Slide district** — a narrow red-sided glass bridge leads to three staggered low ventilation ducts (five in the whole course including the tutorial and combo duct).
4. **Wall run** — a 15.5 m gap that cannot be cleared by a normal sprint jump. A long red wall runs beside it on the right; jump alongside it at speed and the run attaches automatically.
5. **Parkour combo** — vault a red barrier, cut left onto a second red wall to clear a 9.5 m gap, land and immediately slide under another low duct.
6. **Final sprint** — four rooftops with gaps up to 5.2 m, including a step up, ending at a large red **FINISH** gantry.

There are five checkpoint gates after the start (tutorial, rooftops, slides, wall run, combo). Each trigger spans the full rooftop, and gates/bridge/challenge layouts are built so the next instruction is always visible on approach. A first clean run is intended to take roughly a minute; practiced runs can dip under it.

## Movement & parkour system

The simulation runs at a fixed **120 Hz** independent of rendering frame rate. The player is an upright AABB collider resolved axis-by-axis in short substeps to prevent tunnelling at slide/wall-jump speeds.

- **Running & sprinting** — 5.6 m/s walk, 9.3 m/s sprint, vector-based acceleration for snappy starts and smooth carving. Excess momentum from slides and wall jumps is preserved with a gentle steer rate instead of being clipped to sprint speed.
- **Jumping** — 1.41 m held apex, 0.51 m tap apex (variable jump cut), ~6.2 m sprint-jump air distance, 0.13 s coyote time, 0.14 s jump buffer and limited air control.
- **Sliding** — starts from 4.6 m/s and boosts a little, lowers both the collision height (1.82 m → 0.95 m) and camera eye height (1.64 m → 0.86 m), decays on a controlled drag and rises only when there is headroom. If a slide slows down under a low duct, a crouched shuffle prevents the player from ever getting stuck.
- **Wall running** — detected geometrically on red wall-run surfaces within reach on either side. It preserves tangent speed, caps upward speed, uses reduced gravity, lasts at most 2.15 s, tilts and steers the camera, and peels off cleanly at the end of the wall. `Space` kicks away from the wall. Wall-jumping exhausts the airtime wall-run budget and blocks the same wall until landing, so no infinite climbing or chaining exploit exists.
- **Vaulting** — `E` ray-tests vaultable obstacles in front, rejects tall walls, validates the landing floor and headroom, clears the barrier top on a procedural arc and carries forward speed out. Camera and both arms brace through the vault.
- **Ledge recovery** — while falling just below a rooftop edge (0.34–1.28 m), facing into it, the player automatically mantles up and over, rising before moving inward so the body never clips through the ledge.
- **Camera feedback** — smoothed mouse look, speed-based FOV boost (+8.5°), subtle head bob, strafe roll, wall-run tilt, landing spring and pitch kick, sliding eye-height transition and vault/mantle body language. **Reduced** camera motion scales decorative bob/roll/FOV/kick while keeping functional eye-height changes.
- **First-person body** — low-poly white-sleeved forearms that rest in the bottom corners and react to sprinting, sliding, vaulting, mantling and wall-running. They never cover the crosshair.

## Interface & audio

- **Main menu** — live rotating city backdrop, Start Run, Controls manual, mouse sensitivity (0.4–2.0), camera motion (Full / Reduced), sound (On / Off), local best time.
- **HUD** — minimal crosshair, run timer, section label, checkpoint progress, local best, contextual keycap hints, speed readout/bar, checkpoint and respawn toasts, subtle speed vignette.
- **Pause menu** — Resume, Restart Checkpoint, Restart Run, Controls, Main Menu, plus sensitivity/motion/sound settings.
- **Finish screen** — "LEVEL COMPLETE", completion time, local best, NEW LOCAL BEST badge when applicable, five checkpoint tally plus six split times, Run Again and Main Menu.
- **Persistence** — best time and settings are saved in `localStorage` (`rooftop-flow-best-time-v1`, `rooftop-flow-settings-v1`).
- **Audio** — procedural Web Audio: footsteps, jump, landing thump scaled by impact, slide hiss loop, vault/mantle whoosh, wall-run scrape/hum, wall jump, checkpoint chime, respawn swoosh, finish arpeggio, UI clicks and speed-driven wind. No audio downloads.

## Project structure

```text
index.html
public/favicon.svg
src/
  main.ts                     boot & error fallback
  styles/main.css             menus, HUD, overlays, responsive layout
  game/
    Game.ts                   renderer, scene, lighting, phases, frame loop, HUD/audio wiring
    GameState.ts              phases, settings, checkpoint/section types, storage keys
    Input.ts                  keyboard state with edge-triggered press queue
  player/
    PlayerController.ts       fixed-step movement state, slide/jump/wall-run/vault orchestration
    PlayerPhysics.ts          substepped AABB collision, auto-step, ground/ceiling/wall resolution
    ParkourSystem.ts          pure vault / mantle / wall-run geometric detection
    FirstPersonCamera.ts      smoothed look, bob, roll, FOV, landing spring, action poses
    ViewModel.ts              procedural forearms and pose blending
  world/
    CollisionWorld.ts         box collider registry and support/free-space queries
    Level.ts                  hand-built course, props, signs, gates, finish, static geometry batching
    Checkpoints.ts            ordered checkpoint definitions and trigger tracking
    CityGenerator.ts          instanced backdrop city, far skyline, antennas, skylinks, billboards
    Materials.ts              procedural canvas textures and shared materials
    Sky.ts                    shader sky dome, cloud sprites, PMREM reflection environment
  ui/
    Menu.ts                   main menu, pause, controls manual, finish screen
    HUD.ts                    in-run HUD, hint keycaps, toasts, timer formatting
  audio/
    AudioManager.ts           synthesized sound effects and continuous movement layers
scripts/                      headless verification tools (see below)
```

### Performance notes

- Background city: 9 facade prototype meshes drawn as `InstancedMesh` (345 buildings) plus 74 far-skyline silhouettes in one more instanced draw.
- Playable level: hundreds of small boxes, rails, pipes and signs are transformed and merged by material after construction, collapsing the main menu render from ~1,600 draw calls to **~260** including the shadow pass at ~30k visible triangles.
- 2048² PCF shadow map with a tight orthographic frustum that follows the runner; pixel ratio capped at 1.75; shared materials/textures; fixed-timestep physics decoupled from render resolution.
- `Level.dispose()`, `Game.dispose()` and supporting classes release geometries, materials, audio context, listeners and renderer resources.

## Verification

The game was verified exclusively with **headless** browser runs. No desktop focus, real mouse or real keyboard input was ever taken.

- Tests launch headless Chrome via `playwright-core`.
- Before any page script runs, `addInitScript` replaces the Pointer Lock API with a synchronous test double, rejects fullscreen requests, disables keyboard lock and disables browser fullscreen/keyboard-lock features in the launch flags.
- UI interactions use Playwright locators in the headless page; gameplay input in the end-to-end test is sent to that page only. The movement and full-course bots drive the real `PlayerController` and `CheckpointSystem` directly inside the page with deterministic fixed steps.

Each command below starts its own Vite dev server on an ephemeral port, so it never collides with another process on 5173:

```bash
npm run test:movement   # deterministic physics/parkour checks (15 assertions)
npm run test:course     # deterministic input bot completes the whole course
npm run test:smoke      # 26-check headless UI + live-input end-to-end test
npm run typecheck
npm run build
```

`test:movement` checks walk/sprint speeds, friction, variable jump height, vault, alternative jump over the barrier, slide clearance and no-stuck behaviour, the first gap jump, both left and right wall runs across their gaps, wall jumps, ledge recovery, coyote time, jump buffering and sprint-jump distance.

`test:course` starts at the start line, follows a position-based input policy through vaults, slides, jumps, both wall runs and the finish gantry, and asserts all six checkpoints plus a zero-fall finish. It records every parkour trigger for inspection.

`test:smoke` checks the menu, controls modal, settings persistence, Start Run, live keyboard tutorial (sprint → vault → slide → jump → checkpoint), Esc pause/resume, controls from pause, all remaining checkpoint gates, fall/respawn, Restart Checkpoint, finish screen with time/best badge/local best, Run Again, slower-run best protection, Main Menu paths and settings/best persistence after reload. It also fails on any console or page error. Screenshots and JSON results are written to `test-output/` (ignored by git).

The tests need a locally installed Chrome or Edge. If it is not found automatically, set `CHROME_PATH` to the browser executable. Tests are for development only; the game itself does not need Playwright.

## Design notes

- Original title, setting, route and landmarks (Meridian Heights, Sector 07, ROOFTOP FLOW gantry, color-blocked rooftop white/red/blue direction) were authored for this project.
- Collision and level geometry are intentionally axis-aligned boxes for predictable, fast parkour; ramps and slopes are not used.
- The level's gap distances are derived from the physics tuning above: a normal sprint jump clears up to ~6.2 m at equal height, while the wall-run gaps (15.5 m and 9.5 m) cannot be crossed without attaching to their walls.
- On very small windows the layout reflows into a single column, but the game is designed for keyboard + mouse on a desktop browser.
