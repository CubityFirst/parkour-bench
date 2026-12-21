# PARAPET

A first-person rooftop parkour run for the browser: one course, six sections, best time saved locally.
Built with three.js, TypeScript and Vite. Every model, texture and sound is generated in code.

## Run it

Needs Node 22.18 or newer and a desktop browser with WebGL 2.

```bash
npm install
npm run dev
```

Open the address Vite prints (normally http://localhost:5173) and press **Start Game**.

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | type check and production build into `dist/` |
| `npm run preview` | serve the production build |
| `npm test` | movement and collision tests, including full runs of the course |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for height), jump off a wall |
| Ctrl / C | Slide |
| E | Vault, climb, grab the zipline |
| R | Restart from checkpoint |
| Esc | Pause and release the mouse |

- **Wall run:** sprint, jump at a marked wall at a shallow angle and keep holding W.
- **Ledges:** jump at an edge you can almost reach and you climb it by yourself.
- **Hard landings** cost speed. Hold C as you touch down to keep it.
- **Ctrl+W closes the tab** in most browsers. Slide with C, or keep the *Full screen* setting on, where
  Chrome and Edge let the game use that shortcut.

## How it is put together

```
src/
  main.ts                 creates the menu, then the game
  game/Game.ts            frame loop and game flow
  game/GameState.ts       timer, splits, best time
  game/Settings.ts        saved settings
  input/Input.ts          keyboard, mouse, pointer lock
  player/Tuning.ts        every number that shapes the movement
  player/PlayerController.ts   movement modes, jump, slide, input forgiveness
  player/ParkourSystem.ts      wall run, vault, mantle, zipline
  player/PlayerPhysics.ts      body against world: collision and ground
  player/FirstPersonCamera.ts  bob, lean, landing, field of view
  player/PlayerBody.ts    hands and legs
  world/Course.ts         the route as data: roofs, obstacles, checkpoints, hints
  world/Level.ts          draws the course
  world/CollisionWorld.ts boxes and ramps in a grid
  world/CityGenerator.ts  everything around the course
  world/Sky.ts, Materials.ts, Props.ts, Facades.ts
  render/                 sunlight and the final image pass
  ui/, audio/, styles/
tests/                    run in Node, no browser needed
```

Movement runs at a fixed 120 steps per second, whatever the display does. The course and its collision
come from the same data in `Course.ts`, so what you see is what you can stand on. After changing
`Tuning.ts` or `Course.ts`, run `npm test`: a scripted runner plays the whole route and fails if a jump
no longer works.
