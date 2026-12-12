# ROOFTOP FLOW

A first-person parkour browser game inspired by the movement and visual style
of Mirror's Edge, built with Three.js, TypeScript, and Vite.

## Running the game

```bash
npm install
npm run dev
```

Open the printed local URL (default `http://localhost:5173`), click **Start Game**,
then click inside the window to lock the mouse and begin playing.

## Controls

| Key | Action |
|---|---|
| WASD | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump (also jumps off a wall during a wall-run) |
| Ctrl / C | Slide |
| E | Vault over low obstacles |
| R | Restart from last checkpoint |
| Esc | Pause / unlock mouse |

Ledge mantling (climbing up onto a rooftop you've jumped just short of) is automatic.

## Building for production

```bash
npm run build
npm run preview
```

## Project structure

```
src/
  main.ts                   entry point
  game/Game.ts               renderer, scene, main loop, UI wiring
  game/GameState.ts          run/menu state, settings, best-time persistence
  player/PlayerController.ts  input, camera smoothing, first-person body
  player/PlayerPhysics.ts     fixed-timestep movement + AABB collision
  player/ParkourSystem.ts     wall-run / vault / ledge-mantle detection
  player/FirstPersonCamera.ts camera feel (bob, FOV, tilt, landing dip)
  world/Level.ts              the six-section rooftop level
  world/CityGenerator.ts      decorative background skyline
  world/CollisionWorld.ts     static AABB collider registry
  world/Checkpoints.ts        checkpoint/finish trigger volumes
  ui/HUD.ts, ui/Menu.ts       DOM overlays
  audio/AudioManager.ts       procedural Web Audio sound effects
```
