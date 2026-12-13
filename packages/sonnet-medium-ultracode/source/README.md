# ROOFTOP FLOW

A Mirror's Edge–inspired first-person rooftop parkour game for desktop browsers.
Three.js + TypeScript + Vite. No external assets: all textures, sky and sounds are procedural.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build into dist/
npm run preview  # serve the production build
```

Click **START GAME** to capture the mouse (Pointer Lock). `Esc` pauses.

## Controls

| Key | Action |
|---|---|
| WASD | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for height; buffered + coyote time) |
| C / Ctrl | Slide (sprint first; jump out of it to keep speed) |
| E | Vault low obstacles / climb ledges |
| Space near a red wall (airborne, W held) | Wall-run; Space again to jump off |
| R | Restart from checkpoint |
| Esc | Pause |

Ctrl+W closes a browser tab, so prefer **C** for sliding while running forward.

## The level

Six sections, ~480 m, about 60–120 s: movement tutorial → rooftop jumps (incl. a narrow bridge) →
sliding challenge → wall-run (13 m gap) → combination (vault, slide, ledge grab, second wall-run) →
final sprint to the red finish gate. Checkpoints after each major section; falling respawns you at the last one.
Red marks everything interactive: vault crates, vent gates, run walls, jump edges, checkpoints and the finish.

## Layout

```
src/
  main.ts                    entry
  game/Game.ts               renderer, scene, main loop, phases, respawn, finish
  game/GameState.ts          settings (localStorage), run timer, best time
  player/Config.ts           all movement tuning
  player/PlayerPhysics.ts    swept-AABB integration, step-up, ground detection
  player/ParkourSystem.ts    wall / vault / mantle detection and planning
  player/PlayerController.ts state machine (ground, air, slide, wall-run, vault, mantle), fixed 120 Hz step
  player/FirstPersonCamera.ts mouse look, bob, roll, FOV, landing, slide/vault camera
  player/PlayerBody.ts       low-poly arms + legs (drawn in an overlay pass)
  player/Input.ts            keyboard, pointer lock, latched edge presses
  world/CollisionWorld.ts    AABB grid + swept collision (no tunnelling)
  world/LevelData.ts         declarative level (pure data, no Three.js)
  world/Level.ts             builds merged meshes + colliders
  world/CityGenerator.ts     sky shader, street grid, instanced background skyline
  world/Materials.ts         procedural canvas textures / materials
  world/Checkpoints.ts       checkpoint logic and pads
  ui/HUD.ts, ui/Menu.ts     DOM overlays
  audio/AudioManager.ts      Web Audio synthesised sounds
```

## Notes

- Physics runs at a fixed 120 Hz with render interpolation, so jumps behave the same at any frame rate.
- The renderer lowers its pixel ratio automatically if the frame rate drops.
- "Reduce camera motion" in the menu scales down bob, roll, FOV kick and landing impact.
- `window.__rooftop` exposes small debug helpers (`debugStart`, `debugTeleport`, `debugSimulate`).
