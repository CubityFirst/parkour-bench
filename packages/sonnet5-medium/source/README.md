# ROOFTOP FLOW

A first-person parkour browser game built with Three.js, TypeScript, and Vite,
inspired by the movement and visual style of Mirror's Edge (original level,
original assets — no copyrighted geometry or textures).

## Running it

```bash
npm install
npm run dev
```

Open the printed `localhost` URL, click **START RUN**, and click the canvas
once to lock the pointer.

## Controls

| Key       | Action              |
|-----------|---------------------|
| WASD      | Move                |
| Mouse     | Look                |
| Shift     | Sprint              |
| Space     | Jump (hold for a bit more height) |
| Ctrl / C  | Slide               |
| E         | Vault over obstacles |
| R         | Restart at last checkpoint |
| Esc       | Pause               |

Ledge mantling and wall running are automatic/contextual: run at a tall wall
while airborne and fast enough to start a wall run, or jump toward a ledge
just above your head to mantle onto it.

## Build

```bash
npm run build
```

Type-checks with `tsc -b` and produces a static bundle in `dist/` via Vite.

## Project layout

```
src/
  main.ts                   entry point
  game/Game.ts               scene setup, main loop, state wiring
  game/GameState.ts          run timer, best-time persistence
  player/PlayerController.ts  keyboard/mouse/pointer-lock input
  player/PlayerPhysics.ts     fixed-timestep movement, collisions, parkour moves
  player/ParkourSystem.ts     HUD state labels
  player/FirstPersonCamera.ts  look, bob, FOV, tilt, landing/vault feedback
  world/Level.ts              the six rooftop sections, checkpoints, finish
  world/CollisionWorld.ts     AABB collision/probing
  world/CityGenerator.ts      instanced background skyline
  world/Checkpoints.ts        checkpoint tracking & respawn
  ui/HUD.ts, ui/Menu.ts       DOM overlay screens
  audio/AudioManager.ts       procedural Web Audio sound effects
  styles/main.css             UI styling
```
