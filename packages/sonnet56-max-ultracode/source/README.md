# VERMILION LINE

A first-person rooftop courier run for desktop browsers. You carry a parcel across the white roofs of
Halden Reach to the Beacon: sprint, jump, slide, vault, wall run, climb, ride a zipline. Vermilion marks
the way. Built with Three.js, TypeScript and Vite. All geometry, textures and sound are generated in
code; there are no asset files.

## Run it

Needs Node 22.18 or newer and a desktop browser with WebGL 2 (Chrome, Edge or Firefox).

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173) and press **Start Game**.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type check, then production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Simulation tests, including a bot that plays the whole course |

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for a higher jump), kick off a wall, hop off a zipline |
| C or Ctrl | Slide or crouch |
| E | Vault or interact |
| R | Restart from the last checkpoint |
| P or Esc | Pause and release the mouse |
| F | Fullscreen |

**Use C to slide.** Ctrl+W is a browser shortcut that closes the tab. The game asks before closing
during a run, and in fullscreen (F) Chrome and Edge hand those keys to the game.

## Moves

- **Momentum.** Sprinting builds up to a higher top speed while you keep moving cleanly. Running into a
  wall, even at a slant, costs you that speed; only the red running walls let you brush along them.
- **Wall run.** Leave the ground beside a red wall while sprinting and keep holding W. Once you are
  running along it, Space kicks off; a press in the first instant of the run does not.
- **Ledge grab.** Jump at a ledge a little too high or too far and you pull yourself up, low parapets
  included. Holding W in the air grabs a ledge you are facing, even if you are drifting past it. It
  rescues jumps rather than replacing them: just running off an edge does not grab the far side.
- **Slide.** Go under low ductwork; jump out of a slide to keep the speed.
- **Roll.** Press or hold C as you come down from a long drop to keep your speed. Without it you stumble.
- **Springboard.** Run or slide off the red ramp to launch. There is no need to jump: at speed, a press
  on the run-up is ignored so that the ramp does the work.
- **Zipline.** Jump into the cable, or press E beneath it. Space leaps off. C drops, and the on-screen
  hint offers it only once there is somewhere to land.

## The course

Six sections with a checkpoint after each: Warm-Up, Rooftops, Ductworks, The Span, Gauntlet and Last
Delivery. A clean run takes about a minute; a first successful one usually takes longer.

## Project layout

```
src/
  main.ts                     entry point
  core/math.ts                small math helpers
  game/                       Game (renderer and wiring), RunSession (rules), screen state, settings
  input/                      keyboard, mouse, pointer lock
  player/                     movement: physics, parkour queries, state machine, camera, body, tuning
  world/                      level data, collision, checkpoints, level and city rendering
  render/                     sky and light, post processing, materials
  ui/                         HUD and menus
  audio/                      synthesised sound and music
tests/                        physics, movement and course checks, and a bot that plays the route
```

The simulation (`player/` apart from the body model in `BodyModel.ts` and `body/`, plus
`world/Level.ts`, `world/CollisionWorld.ts` and `game/RunSession.ts`) has no DOM or three.js dependency.
It runs at a fixed 120 Hz step, so jumps behave the same at any frame rate, and the tests play the real
course in Node.

Movement numbers live in `src/player/tuning.ts`. If you change them, run `npm test`: it checks that
every gap is still possible and that the ones meant to need a wall or a sprint still do.

For automated inspection, `?debug` in the URL exposes `window.vermilion` (snapshot, teleport, advance).
