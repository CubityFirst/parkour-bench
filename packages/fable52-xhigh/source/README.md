# LOFTLINE

A first-person parkour run across the rooftops of a city that stands in the mist.
One level, eight checkpoints, a clock, and a best time to beat.

Built with Three.js, TypeScript and Vite. Movement, collision and the camera are
written for this game; there is no physics engine.

## Run it

```
npm install
npm run dev
```

Open the address Vite prints (normally http://localhost:5173), press **Start run**
and click once so the browser can capture the mouse.

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks, then writes a production build to `dist/` |
| `npm run preview` | Serves the production build |
| `npm test` | Plays the whole level headlessly with a scripted runner and checks the movement rules |
| `npm run typecheck` | Type-checks without building |

Needs Node 20.19 or newer (or 22.12 or newer) and a browser with WebGL 2.

## Controls

| Input | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump. Hold longer to jump higher |
| Ctrl or C | Slide while running |
| E | Vault low obstacles, climb ledges |
| R | Restart from the last checkpoint |
| Esc | Pause and release the mouse (P also pauses) |

Mouse sensitivity, field of view, volume and a **reduced camera motion** option are
on the title screen and the pause screen. They are remembered between visits, and so
is your best time.

Ctrl+W closes a browser tab and a page cannot stop that, so the game asks before
leaving while a run is in progress. C is there as a slide key that avoids the
combination altogether.

## How to move

- **Magenta marks the way.** Edges to jump from, walls to run, things to vault or slide under.
- **Speed builds** while your run is unbroken. Stopping, hard landings and sharp turns cost it.
- **Wall run:** sprint alongside a wall, jump, and keep holding W. Jump again to leap off.
  A wall run lasts about a second and a half, and the same wall cannot be used twice
  without touching the ground.
- **Slide:** press Ctrl or C while sprinting. It gives a short burst of speed and fits
  under ducts. You stay low until there is room to stand.
- **Vault:** run at a waist-high obstacle and press E. You go over without losing speed.
  Anything taller than chest height has to be climbed or avoided.
- **Ledges:** jump at a ledge that is a little too high and you grab it and climb up.
- **Jumps are forgiving:** a jump pressed slightly late off an edge, or slightly early
  before landing, still counts.

## The course

Tutorial roof, open rooftop jumps, a run of low ducts, two wall runs across open
gaps, a combined vault, wall run, wall-to-wall transfer and slide, then a long
sprint to the finish gate. A clean run takes about a minute. The scripted runner
used by the tests does it in 55 seconds without a mistake.

Falling into the mist puts you back at the last checkpoint with the clock still running.

## Project layout

```
index.html
src/
  main.ts                  entry point
  game/
    Game.ts                renderer, main loop, run flow
    FixedStep.ts           fixed-timestep accumulator (120 Hz) with interpolation
    GameState.ts           settings, best time, run clock
    Input.ts               keyboard, mouse, pointer lock
  player/
    PlayerController.ts    movement state machine
    PlayerPhysics.ts       swept box-against-box collision
    ParkourSystem.ts       wall, ledge and vault detection
    PlayerTuning.ts        every movement number in one place
    FirstPersonCamera.ts   camera motion
    PlayerBody.ts          forearms, legs, shadow
  world/
    Level.ts               the course, as data
    LevelBuilder.ts        prefabs the course is assembled from
    CityGenerator.ts       surrounding city and far skyline
    LevelMesher.ts         merges the level into a few meshes
    CollisionWorld.ts      static boxes in a grid
    Checkpoints.ts         checkpoint tracking and markers
    Materials.ts           painted textures and materials
    Sky.ts                 sky, sun, mist, shadows
  ui/                      menus and heads-up display
  audio/AudioManager.ts    all sound is synthesised with Web Audio
  dev/RouteBot.ts          scripted runner used by the tests
tests/sim.test.ts          headless course and movement checks
```

## Technical notes

- **Fixed timestep.** Physics runs at 120 Hz regardless of frame rate and the camera
  interpolates between steps. The tests confirm identical movement at 30, 60, 144
  and 360 frames per second.
- **Collision.** The world is axis-aligned boxes in a uniform grid. The player is a box
  that is swept one axis at a time, so it cannot tunnel through thin geometry at any
  speed.
- **The level is plain data.** It is built without a renderer, which is what lets the
  tests load it in Node and run it.
- **Draw calls.** Level geometry is merged per material, the far skyline is one
  instanced mesh, textures are painted on canvases at start-up, and the pixel ratio is
  capped. There are no downloaded assets.
- **Developer hook.** Adding `?dev` to the address exposes the running game as
  `window.__loftline`, with helpers to place the player and run the scripted route.
