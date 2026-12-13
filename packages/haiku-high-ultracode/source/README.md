# ROOFTOP FLOW

An original first-person rooftop parkour time trial built with Three.js, TypeScript and Vite.
No external assets, no backend. Everything is procedural: geometry, materials, city and sound.

## Install and run

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173). Click **Start Game**.

Other scripts:

- `npm run build` runs the TypeScript check and a production build into `dist/`
- `npm run preview` serves the production build

## Controls

| Key | Action |
|---|---|
| WASD | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump (hold for a higher jump; press again while wall running to jump off the wall) |
| Ctrl / C | Slide (hold while moving; jump out of it) |
| E | Vault low blocks, mantle ledges |
| R | Restart from the last checkpoint |
| Esc | Pause |

## The route

The level is a single corridor running toward -Z, about 195 m long, with six sections:

1. **Tutorial**: a small red vault block, a red beam to slide under, and a short gap.
2. **Rooftop jumps**: three rooftops at different heights separated by 5.5 m gaps.
3. **Sliding challenge**: three low red beams to slide under, plus low obstacles.
4. **Wall run**: a 12 m pit that is too wide to jump. Jump at the red-striped wall and run along it.
5. **Combination**: vault a block, mantle a raised ledge, then slide under a beam.
6. **Final sprint**: jumps across three gaps to the red finish gate.

Checkpoints are placed at the start of sections 2 to 6. Falling below the rooftops respawns the
player at the latest checkpoint. Best time is saved in `localStorage`.

## Settings

The main menu has a mouse sensitivity slider and a "Reduce camera motion" option. Both are
saved in `localStorage`. Reduced motion scales down head bob, roll, landing and takeoff kicks,
and the speed FOV change.

## Project structure

```
src/
  main.ts                  entry point
  game/Game.ts             renderer, scene, run state machine, fixed-step main loop
  game/GameState.ts        game phases, best-time storage, time formatting
  game/Settings.ts         saved preferences
  world/CollisionWorld.ts  AABB collision: axis-separated sweep, probes
  world/Level.ts           hand-authored route, markers, checkpoints, hints
  world/Checkpoints.ts     checkpoint tracking and respawn points
  world/CityGenerator.ts   sky, ground and instanced background skyline
  player/PlayerPhysics.ts  fixed-step movement: ground/air control, jump, gravity, slide, step-up
  player/ParkourSystem.ts  wall run, vault, ledge mantle
  player/PlayerController.ts  input → physics → parkour, view angles, events
  player/FirstPersonCamera.ts camera feedback: bob, FOV, roll, kicks, hands
  input/InputManager.ts    keyboard and mouse, with latched presses
  audio/AudioManager.ts    Web Audio procedural sound effects
  ui/HUD.ts                timer, speed, hints, toasts
  ui/Menu.ts               menu, controls, pause and finish screens
  styles/main.css
```

## Design notes

- **Fixed timestep**: physics runs at 120 Hz regardless of render frame rate. Jump and vault
  presses are latched and consumed by the first simulation step of a frame, so taps are not lost.
- **Collision**: the body is resolved one axis at a time against every box that the full
  displacement crosses. Fast movement cannot tunnel through the thin walls used in the level.
- **Jumps**: coyote time and jump buffering are in `PlayerPhysics`. Releasing Space early cuts
  the rising velocity, which gives variable jump height. The apex is about 1.18 m and the
  sprint-jump range is about 6.4 m, so the 5.5 m gaps are reachable with a sprint.
- **Wall run**: one per airtime, limited to 1.6 s, with reduced gravity. It ends at the wall's end
  or top, or on landing. It cannot repeat until the player lands again.
- **Mantle and vault**: both are short scripted moves that keep forward momentum. The mantle
  triggers only when falling just below a ledge edge.

## Verification

Movement was checked with headless scripted runs of the physics code: landing, vault, sprint-jump,
wall run into the pit, slide under a beam, and mantle onto a ledge. These are not in the project.
