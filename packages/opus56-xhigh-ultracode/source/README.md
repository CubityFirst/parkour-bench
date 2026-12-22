# WHITE NOON

A first-person rooftop run through a white city at noon. Sprint, slide, vault, climb and run along walls
from the first roof to the red gate below the clock tower. One course, six sections, about 60 to 120 seconds.

Built with Three.js, TypeScript and Vite. Every mesh, texture and sound is generated in code; there are
no asset files and no backend.

## Run it

Requires Node.js 22.12 or newer (an LTS release: 22, 24 or 26).

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173) in desktop Chrome, Edge or Firefox and
press **Start Game**.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serves the production build |
| `npm run typecheck` | Type check only |
| `npm test` | Movement, collision and full-course tests |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump, also off a wall |
| Ctrl or C | Slide |
| E | Vault, grab a cable from the ground |
| R | Restart from the last checkpoint |
| Esc | Pause, release the mouse |

- **Wall run:** jump at a red wall and keep holding W. Press Space to leap off. A red wall you pass closely
  draws you in, so you need not aim exactly.
- **Climb:** jump at a ledge and keep holding W.
- **Low obstacles:** running into one without a jump makes you stumble over it and costs speed.
- **Slide landing:** hold Ctrl or C while you land to keep your speed after a high drop.
- **Ctrl+W closes the tab** in every browser. Slide with C, or switch on fullscreen in the settings:
  Chrome and Edge then hand that shortcut to the game. In a window, the browser asks before leaving a run.

## How it is put together

```
src/
  main.ts                    entry point
  game/Game.ts               main loop, game flow, wires everything together
  game/GameState.ts          run clock, splits, best time
  game/Settings.ts           options, stored locally
  game/HintGuide.ts          which key hint is shown, and help for players who are stuck
  game/MouseCapture.ts       gets the mouse for the run, also when the browser refuses at first
  game/AutoQuality.ts        lowers the graphics quality on slow machines
  game/ShowcaseCamera.ts     menu flight and finish shot
  input/Input.ts             keyboard, mouse look, pointer lock
  player/tuning.ts           every number that shapes the movement
  player/PlayerPhysics.ts    kinematic body: collision, steps, ramps, ground
  player/ParkourSystem.ts    finds walls, vaults, ledges and cables around the runner
  player/PlayerController.ts movement state machine
  player/MoveInput.ts        what a player or a scripted runner asks for in one step
  player/FirstPersonCamera.ts, PlayerBody.ts, body/  view, arms and legs
  world/Level.ts             the course as plain data
  world/LevelBuilder.ts      turns that data into pieces and matching colliders
  world/CollisionWorld.ts    broad phase, ray casts, overlap queries
  world/Checkpoints.ts       checkpoints, hints, falls, finish line
  world/LevelArt.ts, art/    meshes for the course
  world/CityGenerator.ts, city/  the city around it
  world/wind.ts              one wind for every flag
  render/                    stage, light, sky, haze, materials, post-processing
  audio/                     synthesised sound
  ui/, styles/               menus and HUD
  util/math.ts               small maths helpers
tests/                       physics, parkour, game flow and scripted full-course runs
```

- **Fixed time step.** The simulation always runs at 120 Hz and the picture interpolates between steps, so
  jumps are identical at 30, 60 or 240 fps.
- **One description for looks and collision.** `Level.ts` places pieces; physics and art both read them.
- **The course is tested.** `npm test` sends a scripted runner over the whole route with the current tuning,
  so a change that makes a gap impossible fails the suite.

## Changing things

- Movement feel: `src/player/tuning.ts`, then `npm test`.
- Course layout: `src/world/Level.ts`. Positions are metres forward and to the right within a section.
- Colours: `src/render/palette.ts`. Red is reserved for things the runner uses.
