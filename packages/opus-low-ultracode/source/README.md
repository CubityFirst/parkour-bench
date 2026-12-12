# ROOFTOP FLOW

A first-person rooftop parkour game for the browser (Three.js + TypeScript + Vite).
Sprint, jump, slide, vault, mantle and wall-run across a white-and-red city skyline.

## Run

```bash
npm install
npm run dev      # open the printed URL, click START RUN
npm run build    # type-check + production build into dist/
```

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for higher), wall-jump during a wall run |
| Ctrl / C | Slide (while running) |
| E | Vault / climb (Space also auto-vaults low red blocks) |
| R | Restart from checkpoint |
| Esc | Pause |

Wall run: sprint, jump toward a red wall at a shallow angle and keep holding W.
Ledges: hold W while jumping at a ledge to mantle onto it.

## The level

1. **Tutorial**: sprint, vault the red block, slide under the duct, jump the short gap
2. **Rooftop jumps**: sprint jumps between towers and a narrow steel bridge
3. **Slide yard**: four low red ducts to chain slides under
4. **Wall run**: a gap too wide to jump, with a red wall along it
5. **Combination**: vault, a ledge grab up to a higher roof, a left-side wall run, then a slide
6. **Final sprint**: jumps down a series of roofs to the red finish arch

Checkpoints are the red gates. Falling respawns you at the last one, and your best time is saved in localStorage.

## Code layout

```
src/
  main.ts                 entry
  game/Game.ts            renderer, lights, fixed-step loop (120 Hz), state flow
  game/GameState.ts       settings, best time, formatting
  game/Input.ts           keyboard + pointer lock
  player/PlayerPhysics.ts AABB body, sub-stepped per-axis collision, step-up
  player/PlayerController.ts  movement state machine (ground/air/slide/wallrun/climb)
  player/ParkourSystem.ts wall + vault/mantle detection
  player/FirstPersonCamera.ts bob, FOV, roll, landing dip, arms
  world/CollisionWorld.ts AABB solids
  world/Level.ts          hand-built route, checkpoints, hints, finish
  world/CityGenerator.ts  instanced skyline + sky dome
  world/Materials.ts      procedural canvas textures, shared materials
  world/Checkpoints.ts    checkpoint progress
  ui/HUD.ts, ui/Menu.ts   DOM overlays
  audio/AudioManager.ts   Web Audio synthesized SFX
```
