# ROOFTOP FLOW

A first-person parkour time trial inspired by Mirror's Edge. It runs in a desktop browser with
Three.js and WebGL. The level is one continuous rooftop route with six sections, five checkpoints
and a finish line. There are no external assets: geometry, textures and sound are all generated
in code.

## Requirements

- Node.js 20 or newer (tested on Node 24)
- npm
- A desktop Chrome, Edge or Firefox build with WebGL 2

## Install and run

```bash
npm install
npm run dev
```

Vite prints the local address (http://localhost:5173 by default). Open it and press **Start Game**.
The mouse is captured when play starts. Press **Esc** to pause and release it.

## Other scripts

| Command | What it does |
|---|---|
| `npm run build` | Type-checks the sources, then writes a production bundle to `dist/`. |
| `npm run preview` | Serves the built `dist/` folder locally. |
| `npm run verify:level` | Runs headless checks in Node: physics unit checks, a scripted run of the full level, scene-mesh bounds, checkpoints, timer and settings storage. No browser is needed. |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump (hold for a higher jump). Also jumps off a wall during a wall run. |
| Ctrl or C | Slide while running. You can slide under the red beams. |
| E | Vault a red block, or mantle a ledge |
| R | Restart from the last checkpoint |
| Esc | Pause and release the mouse |

Settings are in the main menu and the pause menu. They cover mouse sensitivity and a
**Reduced** camera motion option, which softens head bob, roll and landing impacts. Settings and
the best time are saved in `localStorage`.

## The level

1. **Movement tutorial**: a large starting rooftop with a vault block, a gantry to slide under,
   and a short gap.
2. **Rooftop jumps**: a run of rooftops with red launch pads marking each take-off.
3. **Sliding challenge**: a ventilation roof with low red hoods and beams to slide under.
4. **Wall run**: a 9 m gap that a normal jump cannot cross. A long red-striped wall beside it
   carries you across.
5. **Combination**: a vault, a slide under a beam, a rise onto a higher roof and a second wall run.
6. **Final sprint**: fast jumps, a narrow bridge and the red finish arch.

Falling off a roof respawns you at the most recent checkpoint. The run timer keeps counting
through respawns.

## Project layout

```
index.html
src/
  main.ts                 entry point
  game/Game.ts            renderer, fixed-step loop, run flow and UI wiring
  game/GameState.ts       run timer, best time, settings storage (pure logic)
  world/LevelLayout.ts    the level as data: solids, decor, checkpoints, hints, finish
  world/CollisionWorld.ts grid-hashed static collision boxes
  world/LevelBuilder.ts   layout to meshes, plus Runner Vision markers
  world/CityBackdrop.ts   distant skyline and sky dome (outside the playable area)
  world/Checkpoints.ts    checkpoint and hint zones
  render/Materials.ts     procedural materials and textures
  player/PlayerPhysics.ts box collision, substepped to avoid tunnelling
  player/ParkourSystem.ts vault, mantle and wall-run detection and paths
  player/PlayerController.ts  fixed-step movement state machine
  player/FirstPersonCamera.ts camera effects: bob, FOV, roll, dips, vault pose
  input/InputController.ts keyboard, mouse and pointer lock
  audio/AudioManager.ts   procedural Web Audio sound effects
  ui/HUD.ts, ui/Menu.ts   in-game overlay and menus
  styles/main.css
scripts/verify-level.ts   headless checks (npm run verify:level)
```

Movement runs on a fixed 120 Hz step, so jump height and distance do not depend on the frame rate.
The physics and layout modules do not depend on three.js or the DOM, which is what lets the
verification script run them in Node.

## Notes

- TypeScript 5 is pinned for the compiler. In the environment this was built in, the TypeScript 7
  native compiler failed to start.
- The scene is lit by a directional sun with soft shadows, a hemisphere light and a studio
  environment map for reflections. Tone mapping uses Neutral, so the white roofs stay white.
