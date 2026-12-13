# ROOFTOP FLOW

A fast, fluid, **first-person parkour game** that runs in the browser — inspired by the movement, level design, and bright minimalist aesthetic of *Mirror's Edge*. Sprint, jump, slide, vault, and wall-run across a sunlit rooftop city of white architecture, blue glass, and striking red "runner-vision" accents.

Built with **Three.js + TypeScript + Vite**. No backend, no paid assets, no external models — all geometry and materials are procedural.

---

## Quick start

```bash
npm install
npm run dev
```

Then open the printed local URL (default <http://127.0.0.1:5319>) in a modern desktop browser (Chrome, Firefox, or Edge). Click **START** and then click the viewport to lock the mouse.

### Build / preview a production bundle

```bash
npm run build     # type-checks (tsc --noEmit) then builds to dist/
npm run preview   # serves the production build locally
```

---

## Controls

| Key | Action |
|---|---|
| **W A S D** | Move |
| **Mouse** | Look |
| **Shift** | Sprint |
| **Space** | Jump (hold for a higher jump) |
| **Ctrl / C** | Slide |
| **E** | Vault / mantle a ledge |
| **R** | Restart from last checkpoint |
| **Esc** | Pause / release mouse |

Momentum is everything: sprint into jumps for distance, slide under low vents without losing speed, and run along the red walls to cross gaps a normal jump can't.

## The level

One continuous rooftop course in six sections — tutorial → rooftop jumps → sliding challenge → wall-run gap → parkour combination → final sprint to the red finish line. Checkpoints save your progress after each major section; falling off respawns you at the latest one. Your run is timed and your best time is saved locally.

## Settings

The main menu exposes **mouse sensitivity** and a **reduced camera motion** toggle (minimizes head-bob, FOV kick, and camera roll). Both persist in `localStorage`.

## Project structure

```
src/
  main.ts                     # entry point, bootstraps the game
  game/Game.ts                # renderer, scene, main loop, orchestration
  game/GameState.ts           # run state, timer, best time, phases
  game/Input.ts               # keyboard + pointer-lock input
  player/PlayerController.ts   # ties input + physics + parkour + camera together
  player/PlayerPhysics.ts      # fixed-timestep movement & collision response
  player/ParkourSystem.ts      # slide, wall-run, vault, mantle state machine
  player/FirstPersonCamera.ts  # smoothed look, head-bob, FOV, roll, landing kick
  player/PlayerBody.ts         # subtle first-person arms/legs
  world/Level.ts               # the six-section course (procedural geometry)
  world/CityGenerator.ts       # instanced background skyline
  world/CollisionWorld.ts      # broadphase + AABB collision queries
  world/Checkpoints.ts         # checkpoint + finish triggers
  world/Materials.ts           # shared procedural materials & palette
  world/Sky.ts                 # gradient sky dome + sun
  ui/HUD.ts                    # crosshair, timer, hints, checkpoint toast
  ui/Menu.ts                   # main menu, pause, finish screen, settings
  audio/AudioManager.ts        # Web Audio sound effects (procedural)
  core/mathUtils.ts            # small math helpers
  styles/main.css              # HUD + menu styling
```

## Performance notes

Shared geometries/materials, instanced background buildings, a single shadow-casting sun with a tight frustum, a capped pixel ratio, and distance fog that hides the far draw distance. Targets 60 FPS on an average modern laptop.
