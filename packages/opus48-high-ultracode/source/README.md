# ROOFTOP FLOW

A fast, momentum-based **first-person parkour game** for the browser, inspired by the
movement and visual language of *Mirror's Edge*. Sprint, jump, slide, vault and
wall-run across a bright white rooftop city under a blue sky, chasing the red
runner-vision markers to the finish line.

Built with **Three.js + TypeScript + Vite**. No game engine, no external assets —
all geometry, materials, sky and sound are procedural.

![menu](tests/shots/menu.png)

## Quick start

```bash
npm install
npm run dev      # opens http://localhost:5173
```

Build a production bundle:

```bash
npm run build    # type-checks, then bundles to dist/
npm run preview  # serve the built bundle
```

## Controls

| Key | Action |
|---|---|
| **W A S D** | Move |
| **Mouse** | Look |
| **Shift** | Sprint |
| **Space** | Jump (hold for a higher jump) |
| **Ctrl / C** | Slide |
| **E** | Vault / interact |
| **R** | Restart from last checkpoint |
| **Esc** | Pause / release mouse |

Click **START**, then move the mouse to look around (pointer lock engages).

## The level

One continuous ~60–120 s rooftop route in six sections:

1. **Tutorial** — run, sprint, jump, vault a red duct.
2. **Rooftop jumps** — sprint-jump widening gaps between buildings.
3. **Sliding** — slide under red ventilation beams without losing momentum.
4. **Wall-run** — a gap too wide to jump; run the red wall across it.
5. **Combination** — vault → slide → wall-run chained together.
6. **Final sprint** — descending jumps to the red finish gate.

Checkpoints activate after each major section. Falling respawns you at the last
checkpoint with movement state reset. Best time is saved locally.

## Movement feel

- Fixed-timestep physics (120 Hz) with render interpolation — frame-rate
  independent.
- Source-style ground acceleration + friction for responsive, momentum-preserving
  control; limited air control; variable jump height; coyote time; jump buffering.
- Parkour: sliding (crouch + boost, persists through brief airtime), wall-running
  (reduced gravity, capped duration, wall-jump), vaulting and auto-mantle onto
  reachable ledges.
- First-person camera feedback: speed FOV, head bob, strafe roll, wall-run tilt,
  landing dip, smooth slide-height transition — all mutable via **Reduce camera
  motion**.

## Architecture

```
src/
  main.ts                  boot + WebGL check
  config.ts                all movement/camera tuning constants
  types.ts                 shared interfaces
  core/Input.ts            keyboard + pointer-lock input
  game/Game.ts             renderer, fixed-step loop, phase management, wiring
  game/GameState.ts        phase, timer, best-time + settings persistence
  player/PlayerController.ts   kinematic state + ground/air movement
  player/PlayerPhysics.ts      stateless movement-physics helpers
  player/ParkourSystem.ts      slide / wall-run / vault / mantle state machines
  player/FirstPersonCamera.ts  look + camera-feel effects
  player/PlayerBody.ts         subtle first-person arms
  world/CollisionWorld.ts  AABB collision + wall/vault/mantle queries
  world/Level.ts           hand-designed level geometry + collision + checkpoints
  world/CityGenerator.ts   instanced background skyline
  world/Checkpoints.ts     checkpoint tracking + kill plane
  world/Sky.ts             gradient sky dome
  ui/HUD.ts                crosshair, timer, speed, hints, toasts
  ui/Menu.ts               main / controls / pause / finish overlays
  audio/AudioManager.ts    procedural Web Audio SFX + wind
  styles/main.css          HUD + menu styling
```

## Tests

Two headless suites (no real desktop input, no focus capture):

```bash
# Pure physics / collision / completability (Node, bundled with esbuild)
npx esbuild tests/physics.test.ts --bundle --platform=node --format=esm --outfile=tests/physics.bundle.mjs
node tests/physics.bundle.mjs

# Browser smoke test (needs a local Chrome; pointer lock is stubbed pre-navigation,
# input is injected through the in-game test handle)
npm run build
node tests/smoke.mjs
```

The physics harness covers tunneling, solid walls, every gap's jump
reachability, wall-run crossing, slide clearance, vaulting and respawn resets.
The smoke test boots the built game in headless Chrome (WebGL via SwiftShader),
starts a run, drives movement and asserts zero console errors.
