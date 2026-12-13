# ROOFTOP FLOW

A first-person parkour game inspired by Mirror's Edge, built with Three.js, TypeScript and Vite. It runs in the browser with no external assets: every mesh, texture and sound is generated in code.

You sprint across a white rooftop city through six sections, from a tutorial jump to a sliding challenge, a red wall run, a mantle, and a final sprint. The run timer stops at the red finish gate, and your best time is saved locally.

## Install and run

Requires Node.js 18 or newer and a WebGL 2 browser (current Chrome, Firefox or Edge).

```bash
npm install
npm run dev
```

Open the URL Vite prints (by default http://127.0.0.1:5173/). Start the game from the menu, then click to capture the mouse.

| Script | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type-checks `src/` and `tests/`, then builds `dist/` |
| `npm run preview` | Serves the production build |
| `npm run test:sim` | Headless simulation checks of movement and the level layout (no browser) |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look (sensitivity in the menu) |
| Shift | Sprint (hold while moving forward) |
| Space | Jump. Hold for a higher jump, release early for a short hop |
| Ctrl or C | Slide while running. Jump out of a slide with Space |
| E | Vault or mantle a ledge in front of you |
| Airborne at a ledge | Ledges just above your feet are grabbed automatically (ledge recovery) |
| Airborne beside a red wall | Wall run. Jump again to wall-jump away |
| R | Respawn at the latest checkpoint |
| Esc | Pause (releases the mouse) |

Falling off the rooftops respawns you at the latest checkpoint.

## The level

The route runs along -Z from the start roof to the red finish gate.

1. **Tutorial rooftop.** A crate to vault, then a 5 m gap.
2. **Rooftop jumps.** Three gaps (5 m, 5.5 m and 6 m) with a step up and a step down.
3. **Sliding challenge.** Three red ducts, each 1.0 m off the roof. Slide under them.
4. **Wall run.** An 11 m gap that a plain jump cannot cross. Run along the red wall on the left to cross it.
5. **Combination.** A 1.6 m ledge to mantle, a thin duct to vault, a beam to slide under, then a 5.5 m drop.
6. **Final sprint.** Three short rooftops at different heights, then the red finish gate.

Checkpoints sit at the start of each section after the first. The HUD shows progress pips and a checkpoint notice.

## How the movement works

- **Fixed timestep.** Physics runs at 120 Hz regardless of frame rate, and the camera interpolates between steps. Jump height and reach are the same at any frame rate.
- **Collision.** Each axis is resolved with a swept box test against every solid, so fast movement cannot tunnel through floors or walls.
- **Jumping.** Coyote time (0.12 s), a jump buffer (0.14 s) and variable jump height.
- **Sliding.** The collider drops to 0.9 m. Speed bleeds off slowly, and the slide ends when you stop or step off an edge.
- **Wall run.** Lasts up to 1.35 s, runs at about 12 m/s and sheds some gravity. Each wall can be used once until you touch the ground.
- **Vault and mantle.** E works on ledges up to 1.85 m. Thin obstacles are vaulted and taller ledges are mantled. Walls taller than that cannot be climbed.

All tuning values live in `src/config.ts`.

## Project layout

```
index.html
src/
  main.ts                 entry point, WebGL 2 check
  config.ts               movement and camera tuning
  types.ts
  game/Game.ts            game loop, flow (menu, playing, paused, complete)
  game/GameState.ts       run timer, best time and settings in localStorage
  player/PlayerController.ts  state machine: slide, jump, wall run, climb
  player/PlayerPhysics.ts     swept integration and ground detection
  player/ParkourSystem.ts     wall and ledge detection
  player/FirstPersonCamera.ts head bob, FOV, roll, landing and vault camera
  input/InputManager.ts       keyboard and pointer lock
  world/CollisionWorld.ts     AABB collision
  world/Level.ts              the level layout and gameplay zones
  world/Checkpoints.ts        checkpoint progression
  world/CityGenerator.ts      sky, clouds and instanced background city
  world/Materials.ts          shared procedural materials
  audio/AudioManager.ts       Web Audio sound effects (no files)
  ui/Menu.ts, ui/HUD.ts       DOM menus and HUD
  styles/main.css
tests/simulate.ts         headless movement and layout checks
```

## Tests

`npm run test:sim` runs the real `PlayerController` and `CollisionWorld` on the real level geometry, driven by scripted inputs at the fixed physics step. It checks:

- Every gap can be cleared by a sprint jump, and the 11 m gap cannot be cleared by a plain jump (including ledge recovery) but can be crossed with the wall run.
- Sprint speed, landing momentum, jump height, variable jump height, coyote time and the jump buffer.
- Crate vault, 1.6 m mantle, thin duct vault, and that a tall wall cannot be vaulted.
- Standing players are stopped by beams. Sliding passes them, both on the roof and on the deck.
- Slides end cleanly and the player stands back up. Jumping out of a slide works.
- No tunnelling at 42 m/s through a 2 cm floor or a 5 cm wall. Respawn clears movement state. Checkpoints only move forward and each spawn point is on a surface with headroom.

It does not cover rendering, menus, pointer lock, audio, the camera or the kill-plane respawn in `Game.ts`. Those need a browser.

## Saved data

Best time and mouse sensitivity and camera-motion settings are stored in `localStorage` under `rooftop-flow.*`. Clearing site data resets them.
