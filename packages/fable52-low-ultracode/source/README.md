# ROOFTOP FLOW

A first-person rooftop parkour game for the browser. Sprint, jump, slide, vault and wall-run
across a bright white skyline, hit the checkpoints and reach the red finish marker as fast as
you can. One complete level, about 60 to 120 seconds for a clean run.

Built with Three.js, TypeScript and Vite. All geometry, materials and sounds are generated in
code; there are no external assets.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints, click **Start Game** and the mouse is captured.

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Typecheck and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | Typecheck only |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump (hold for a higher jump; press during a wall run to jump off) |
| Ctrl / C | Slide |
| E | Vault / interact |
| R | Restart from checkpoint |
| Esc | Pause / unlock mouse |

The run timer starts as soon as the run begins. `R` returns you to the latest checkpoint and the
timer keeps running; **Restart Run** in the pause menu resets the timer and checkpoints. Mouse
sensitivity, camera motion (Full / Reduced) and volume are in the main and pause menus and are
saved locally, as is your best time.

## Project structure

```
index.html
src/
  main.ts                    entry point, hot-reload disposal
  config.ts                  movement tuning and derived jump reach
  types.ts                   shared interfaces between modules
  game/Game.ts               renderer, fixed-step loop, game flow, pointer lock, debug API
  game/GameState.ts          phase, timer, best time and settings persistence
  input/Input.ts             keyboard and mouse input
  player/PlayerController.ts movement state machine
  player/FirstPersonCamera.ts camera effects (bob, FOV, roll, tilt)
  player/PlayerBody.ts       low-poly arms and legs
  world/Level.ts             the level, lights, sky
  world/CollisionWorld.ts    AABB collision world
  world/Checkpoints.ts       checkpoint and finish triggers
  ui/HUD.ts                  crosshair, timer, speed, banners, hints
  ui/Menu.ts                 main menu, pause menu, finish screen
  audio/AudioManager.ts      synthesised sound (Web Audio)
  styles/main.css
```

Physics runs at a fixed 120 Hz step, independent of the display frame rate; rendering
interpolates between steps.

## Debug API

`window.game` is always available and lets scripts drive the game without pointer lock:

| Method | Purpose |
|---|---|
| `debugStart()` | Start a run without pointer lock; the game stays in `playing` |
| `debugState()` | Position, velocity, mode, checkpoint, time, phase, respawns |
| `debugTeleport(x, y, z, yaw, pitch?)` | Move the player (feet position) and reset movement state |
| `debugLook(yaw, pitch?)` | Set the view direction |
| `debugSimulate(seconds, input)` | Step the fixed update synchronously with held keys, return the new state |
| `debugRender()` | Render one frame immediately |
| `debugLevel()` | Spawn, checkpoints, route waypoints, finish volume, kill height, colliders |

`debugSimulate` runs exactly the same step as the live loop, including the kill plane,
checkpoints and the finish trigger. Once `debugSimulate` or `debugTeleport` has been called,
real-time stepping is suspended so results are deterministic; starting or resuming from the menu
returns to normal play.

```js
game.debugStart();
game.debugSimulate(2, { forward: true, sprint: true });
game.debugState();
```
