# ROOFTOP FLOW

A first-person, Mirror's Edge–inspired parkour game that runs entirely in the browser, built with Three.js, TypeScript and Vite.

## Running it

```bash
npm install
npm run dev
```

Then open the printed local URL (typically `http://localhost:5173`) in a modern desktop browser (Chrome, Firefox or Edge).

Click **START GAME** to lock the mouse and begin.

## Controls

| Key | Action |
|---|---|
| WASD | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for full height, tap for a short hop) |
| Ctrl / C | Slide |
| E | Vault obstacles |
| R | Restart from last checkpoint |
| Esc | Pause |

Wall runs and ledge mantles trigger automatically when you approach a marked (red-striped) wall or edge with enough speed.

## Building

```bash
npm run build
```

Type-checks the project and produces a production build in `dist/`.

## Project layout

```
src/
  main.ts                    entry point
  game/Game.ts                orchestrates rendering, systems and the game loop
  game/GameState.ts           menu/playing/paused/finished state, settings, best time
  player/PlayerController.ts  keyboard/mouse/pointer-lock input
  player/PlayerPhysics.ts     core locomotion: run, sprint, jump, slide, AABB collision
  player/ParkourSystem.ts     wall running, vaulting, ledge mantling
  player/FirstPersonCamera.ts mouse look, head bob, FOV, roll, landing/vault feedback, arms
  world/Level.ts               the hand-built six-section rooftop level
  world/CityGenerator.ts       instanced background skyline
  world/CollisionWorld.ts      AABB solids + trigger volumes
  world/Checkpoints.ts         checkpoint/finish trigger resolution
  ui/HUD.ts, ui/Menu.ts        DOM overlays
  audio/AudioManager.ts        procedural Web Audio sound effects
  styles/main.css              all UI styling
```
