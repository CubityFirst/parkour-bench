# ROOFTOP FLOW

A Mirror's Edge–inspired first-person parkour game for the browser. One complete rooftop level with six
sections, checkpoints, a finish line, best-time saving, procedural audio and a procedurally generated city.
Built with **Three.js + TypeScript + Vite** — no external assets, no backend.

## Run it

```bash
npm install
npm run dev        # open the printed URL, click START GAME
```

Other scripts: `npm run build` (typecheck + production bundle), `npm run preview`, `npm run typecheck`,
`npm run sim` (headless bot that plays the real physics against the real level — proves it is completable).

## Controls

| Key | Action |
|---|---|
| WASD | Move |
| Mouse | Look (pointer lock) |
| Shift | Sprint |
| Space | Jump (hold for height; jumps off walls while wall-running) |
| Ctrl / C | Slide |
| E | Vault / climb |
| R | Restart from checkpoint |
| Esc | Pause |
| M | Mute |

Tips: jump toward a red wall at speed to wall-run (hold W). If you come up just short of a roof edge,
keep pushing forward and you will mantle up automatically. Slide to keep speed under red ducts.

## Level

1. **Movement** – big start roof: sprint, jump, vault a red block, slide under a duct, short gap.
2. **Rooftop jumps** – gaps up to 5.5 m, a narrow bridge, red edge markers at every take-off.
3. **Sliding** – three low ducts and a vault block; keep momentum.
4. **Wall run** – a 16 m gap that a normal jump can't cross; a red wall runs beside it.
5. **Combination** – vault, slide, jump, a *left-side* wall-run, more ducts and vaults.
6. **Final sprint** – six jumps (one onto a higher ledge you can mantle) to the red finish arch.

A perfect run takes about a minute; most players will need 90–120 s. Falling respawns you at the latest
checkpoint (5 checkpoints plus the start).

## Code layout

```
src/
  main.ts                    entry
  game/Game.ts               renderer, loop (fixed 120 Hz physics + interpolation), state machine
  game/GameState.ts          phases, settings, best time (localStorage)
  input/Input.ts             keyboard / pointer lock, latched key presses
  player/PlayerPhysics.ts    AABB body: ground/air/slide, jump (coyote, buffer, variable height), swept collision
  player/ParkourSystem.ts    wall-run, vault, mantle (paths are swept before they start)
  player/PlayerController.ts input -> physics -> camera glue
  player/FirstPersonCamera.ts look, bob, speed FOV, roll, wall tilt, landing spring, reduce-motion scale
  player/ViewModel.ts        arms and shoes drawn in a separate depth pass (never clip the world)
  world/LevelLayout.ts       pure-data level (boxes, checkpoints, hints) shared with the headless sim
  world/Level.ts             level meshes (batched per material, instanced AC units)
  world/CityGenerator.ts     background skyline + street grid
  world/CollisionWorld.ts    grid-bucketed AABB world
  world/Checkpoints.ts       checkpoint tracking
  world/Materials.ts, Sky.ts, GeometryBatch.ts   procedural textures, sky/env map, merged geometry
  ui/HUD.ts, ui/Menu.ts      overlays
  audio/AudioManager.ts      Web Audio synthesis (footsteps, wind, slide, jump, land, checkpoint, finish)
tools/simulate.ts            headless bot
```

## Tuning notes

Movement constants live in `TUNING` (`PlayerPhysics.ts`): run 6.5 m/s, sprint 10 m/s, gravity 24 (×1.25 falling),
jump 8.4 m/s (~1.45 m apex, ~6.6 m sprint-jump on the flat). Level gaps are sized against these numbers;
re-run `npm run sim` after changing either.

Settings (sensitivity, reduce camera motion, mute) and the best time are stored in `localStorage`.
