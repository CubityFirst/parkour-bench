# ROOFTOP FLOW

A fast, momentum-based **first-person parkour game** inspired by the movement and
visual language of *Mirror's Edge*, built with **Three.js + TypeScript + Vite**.
Sprint, jump, slide, wall-run, vault and mantle across a bright white rooftop
city toward the red finish line.

> Original environment and level design inspired by the genre — no copyrighted
> game assets are used. All geometry and materials are procedural.

## Quick start

```bash
npm install
npm run dev
```

Then open the printed local URL (defaults to `http://127.0.0.1:5180`), click
**START GAME**, and move the mouse to look.

Production build:

```bash
npm run build     # type-checks (tsc --noEmit) then bundles with Vite
npm run preview   # serve the production build
```

## Controls

| Key | Action |
|---|---|
| **WASD** | Move |
| **Mouse** | Look |
| **Shift** | Sprint |
| **Space** | Jump (hold for a higher jump) |
| **Ctrl / C** | Slide |
| **E** | Vault / interact |
| **R** | Restart from last checkpoint |
| **Esc** | Pause / unlock mouse |

Wall-running is automatic: sprint toward a **red-striped wall** while airborne
and you'll run along it — press **Space** to leap off. Ledges are mantled
automatically when you're just below an edge.

## The level

A single continuous route (~60–120 s for a good run) across six sections:

1. **Movement tutorial** — a wide rooftop with a vault obstacle and a first gap.
2. **Rooftop jumps** — sprint-jump between buildings; red pads mark the landings.
3. **Sliding challenge** — slide under low red ventilation ducts.
4. **The wall** — a gap too wide to jump, crossed by wall-running a red wall.
5. **Combination** — vault, slide, jump and a second wall-run chained together.
6. **Final sprint** — quick platforms to an obvious red finish gate.

Checkpoints activate after each section; falling off respawns you at the last
one. Your best time is saved locally in the browser.

## Architecture

```
src/
  main.ts                     app entry
  core/constants.ts           movement tuning (single source of truth)
  core/types.ts               shared interfaces
  game/Game.ts                renderer, scene, lights, fixed-step loop, wiring
  game/GameState.ts           run timer, phases, best time (localStorage)
  game/Input.ts               keyboard + pointer input (+ headless test hooks)
  player/PlayerController.ts   orchestrates physics + parkour + camera + body
  player/PlayerPhysics.ts      integration, AABB collision, step-up, ground snap
  player/ParkourSystem.ts      modes: ground/air/slide/wallrun/vault/mantle
  player/FirstPersonCamera.ts  mouse look + head-bob, FOV, roll, wall-tilt, dip
  world/CollisionWorld.ts      static AABB collision + parkour probes
  world/Level.ts               builds all geometry, colliders, checkpoints, finish
  world/CityGenerator.ts       instanced background skyline
  world/Checkpoints.ts         ordered checkpoint triggers + respawn
  world/materials.ts           shared materials + geometry
  ui/HUD.ts                    crosshair, timer, speed, hints, toasts
  ui/Menu.ts                   main menu, controls, settings, pause, finish
  audio/AudioManager.ts        procedural Web Audio SFX (no external assets)
  styles/main.css              HUD + menu styling
```

Physics runs on a **fixed 120 Hz timestep** (frame-rate independent) with
sub-stepping, so jumping, landing and high-speed collision behave consistently.

## Settings

- **Mouse sensitivity** and **Reduce camera motion** (less head-bob / tilt) are
  available from the main menu and the pause menu, plus an audio mute toggle.

## Smoke test (optional)

An isolated headless test lives in `smoketest/` (its own `package.json`, not a
dependency of the game). It drives the game through its test API with pointer
lock simulated — it never takes desktop focus or captures real input.

```bash
# in one shell, serve the build
npm run build && npm run preview -- --port 5181

# in another, run the test against it
cd smoketest && npm install
SMOKE_URL=http://127.0.0.1:5181 node smoke.mjs
```

It verifies the page loads error-free and that sprint, jump, slide, fall-respawn
and the finish trigger all work.
