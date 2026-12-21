# TERN

A first-person rooftop run for desktop browsers. White city, blue sky, and one red line of things worth running at.

Built with Three.js, TypeScript and Vite. Every model, texture and sound is generated in code; there is nothing to download.

## Play

```bash
npm install
npm run dev
```

Open the address Vite prints and press **Start**. Use a current desktop version of Chrome, Edge or Firefox.

| Key | Action |
| --- | --- |
| W A S D / arrows | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump, leap off a wall, let go of the cable |
| C or Ctrl | Slide (hold) |
| E | Vault, grab a cable |
| R | Back to the last checkpoint |
| Esc | Pause and free the mouse |

**C is the safer slide key.** In a normal window Ctrl+W closes the browser tab, and a page cannot prevent that. In fullscreen, Chrome and Edge hand those keys to the game. Outside it, the browser asks before closing during a run.

- **Climb:** hold W into a ledge while in the air.
- **Wall run:** jump alongside a red wall and keep holding W. Space leaps off; look away from the wall to kick out further.
- **Land soft:** hold slide as you touch down from a long drop to keep your speed.

The clock starts on your first input. Falls cost time, not progress. Your best run and its checkpoint times are saved in the browser.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built game |
| `npm test` | Movement checks and a scripted runner that must finish the course |
| `npm test -- route` | One suite only (`movement` or `route`) |

## How it fits together

```
src/
  config.ts               every movement number
  core/Input.ts           keys, mouse, pointer lock -> PlayerInput
  game/Game.ts            loop and menu / run / pause / finish flow
  game/GameState.ts       clock, falls, splits
  game/AdaptiveResolution.ts   trades sharpness for speed when needed
  game/Settings.ts        saved settings and best run
  player/PlayerController.ts   ground, air and slide movement
  player/PlayerPhysics.ts      collision response, steps, ramps
  player/ParkourSystem.ts      vault, mantle, wall run, cable
  player/FirstPersonCamera.ts  view and camera feel
  player/PlayerBody.ts         arms and legs
  world/LevelLayout.ts    the course as data: the source of truth
  world/CollisionWorld.ts boxes, ramps, exact sweeps
  world/Level.ts          draws the course
  world/CityGenerator.ts  the city around it
  world/Environment.ts    sky, sun, shadows, haze
  world/Checkpoints.ts    progress, falls, finish
  ui/  audio/  styles/
tests/                    headless movement and route tests
```

Movement runs at a fixed 120 steps per second and rendering interpolates between steps, so it plays the same at any frame rate. The simulation never touches the renderer, which is how the tests can run the real course in Node.

To change the course, edit `world/LevelLayout.ts`: collision, visuals and tests all follow. Then run `npm test`.
