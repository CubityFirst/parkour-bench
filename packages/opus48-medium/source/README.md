# ROOFTOP FLOW

A fast, first-person **rooftop parkour** game for the browser, inspired by the
movement and visual language of Mirror's Edge. Sprint, jump, slide, vault,
wall-run and mantle across a bright white futuristic skyline toward the red
finish gate — as fast as you can.

Built with **Three.js + TypeScript + Vite**. No external models, textures or
audio assets: everything (geometry, materials, sky, sound) is generated
procedurally.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (default `http://localhost:5173`) in Chrome,
Firefox or Edge and click **Start Game** (click the view to lock the mouse).

To type-check and produce a production build:

```bash
npm run build      # tsc --noEmit + vite build
npm run preview    # serve the built app
```

## Controls

| Key | Action |
|-----|--------|
| **WASD** | Move |
| **Mouse** | Look |
| **Shift** | Sprint |
| **Space** | Jump (hold for a higher jump) |
| **Ctrl / C** | Slide |
| **E** | Vault obstacles |
| **R** | Respawn at last checkpoint |
| **Esc** | Pause / release mouse |

Wall-running and ledge mantling trigger **automatically** when you approach a
red wall at speed or jump just short of a ledge.

## The level

One continuous route of six sections — a tutorial roof, rooftop jumps, a
sliding gauntlet, a wall-run gap, a parkour combination and a final sprint —
with checkpoints after each section and a locally-saved best time. Target run:
~60–120 seconds.

**Runner vision:** important traversal objects are highlighted in red (vault
ducts, slide ducts, wall-run surfaces, doors and the finish gate). Red flags
mark jump edges.

## Architecture

```
src/
  main.ts                  entry point
  config.ts                all movement / feel tuning values
  core/Input.ts            keyboard + pointer-lock input
  game/Game.ts             scene, render loop, state flow, system wiring
  game/GameState.ts        run timer, best time, state machine
  player/PlayerController.ts   movement state machine (ground/air/slide…)
  player/PlayerPhysics.ts      swept-AABB collide-and-slide
  player/ParkourSystem.ts      wall run, vault, mantle
  player/FirstPersonCamera.ts  look + head-bob, FOV, roll, landing dip
  player/PlayerBody.ts         first-person arms
  world/Level.ts           the hand-built level, checkpoints, finish
  world/CollisionWorld.ts  AABB colliders + wall/ledge/vault queries
  world/CityGenerator.ts   instanced background skyline
  world/Checkpoints.ts     checkpoint volumes + respawn
  world/Materials.ts       shared materials / geometry
  ui/HUD.ts                crosshair, timer, speed, hints
  ui/Menu.ts               main / controls / pause / finish menus
  audio/AudioManager.ts    Web Audio procedural SFX + sprint wind
```

Physics runs on a **fixed 120 Hz timestep** (frame-rate independent) with
sub-stepping so fast movement never tunnels through geometry. Camera effects
update at render rate for smoothness.
