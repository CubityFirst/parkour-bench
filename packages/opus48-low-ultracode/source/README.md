# ROOFTOP FLOW

A fast, first-person **parkour sprint** across a bright, minimalist futuristic
city — inspired by the movement and art direction of the Mirror's Edge genre.
Built with **Three.js + TypeScript + Vite**, no external assets or backend.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (usually `http://localhost:5173`), click
**Start Game**, and move the mouse to look around.

Build / type-check:

```bash
npm run build
```

## Controls

| Key | Action |
|---|---|
| **WASD** | Move |
| **Mouse** | Look |
| **Shift** | Sprint |
| **Space** | Jump / Wall-jump |
| **Ctrl / C** | Slide |
| **E** | Vault / interact |
| **R** | Restart from checkpoint |
| **Esc** | Pause / unlock mouse |

## The level

One continuous rooftop course in six sections — tutorial, rooftop jumps, a
sliding corridor, a wall-run gap, a parkour combination, and a final sprint to
the red finish gate. Checkpoints auto-activate between sections; falling
respawns you at the latest one. A successful run takes roughly **60–120s**.
Best time is saved locally.

## Architecture

```
src/
  main.ts                  bootstrap
  game/Game.ts             renderer, scene, lights, fixed-timestep loop, phases
  game/GameState.ts        phase, timer, settings, best-time persistence
  input/Input.ts           keyboard + pointer-lock mouse
  player/PlayerController.ts  player state + movement update + arms
  player/PlayerPhysics.ts  tuned constants + accel/friction helpers
  player/ParkourSystem.ts  slide / wall-run / vault / ledge-mantle state machine
  player/FirstPersonCamera.ts  look + head-bob, FOV, roll, tilt, landing dip
  world/CollisionWorld.ts  AABB colliders + swept resolution + parkour probes
  world/Level.ts           the six-section course, checkpoints, finish
  world/CityGenerator.ts   gradient sky + instanced skyline backdrop
  world/Checkpoints.ts     checkpoint tracking
  ui/HUD.ts                crosshair, timer, speed, hints, toasts
  ui/Menu.ts               menu / controls / pause / finish overlays
  audio/AudioManager.ts    procedural Web Audio SFX + wind
  styles/main.css          HUD + menu styling
```

Movement runs on a **fixed 120 Hz timestep** independent of render rate, with
axis-separated AABB collision for robust, tunnel-free handling.
