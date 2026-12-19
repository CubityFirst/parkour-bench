# ROOFTOP FLOW

A first-person rooftop parkour time trial for desktop browsers. Sprint, jump, slide, vault and wall-run across a bright white city, from the tutorial roof to the red finish gate, and beat your best time.

Built with Three.js, TypeScript and Vite. Everything is procedural: no models, textures, fonts or audio files, no backend.

## Run it

Requires Node.js 20.19 or newer (22.12 or newer on the 22 line).

```bash
npm install
npm run dev
```

Open the address Vite prints (http://127.0.0.1:5173 by default) in Chrome, Edge or Firefox and click **Start Game**.

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type-check, then build the production bundle into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Movement, route and human-play tests (Node, no browser needed) |
| `npm run typecheck` | TypeScript only |

The production build uses relative paths, so `dist/` can be hosted from any folder of a static web server.

## Controls

| Key | Action |
|---|---|
| W A S D / arrow keys | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump (hold for a higher jump) |
| C or Ctrl | Slide (hold it below running speed to crouch) |
| E | Vault / climb the obstacle in front of you |
| R | Restart from the latest checkpoint |
| Esc | Pause and release the mouse |

**Slide with C.** Ctrl works too, but you slide while holding W, and Ctrl + W closes the browser tab (Ctrl + Shift + W the whole window). No web page can prevent that, so the in-game hints teach C, and the first time you slide with Ctrl a short reminder appears. As a safety net the game asks for confirmation before the tab closes while a run is in progress, and it blocks the shortcuts a page is allowed to block (Ctrl + S, Ctrl + D, Ctrl + R, Ctrl + mouse wheel and so on).

Movement keys that are still held down when you click Start, Resume or Restart keep working, so you can hold W and click. Jump, slide and vault always need a fresh press.

Mouse sensitivity, reduced camera motion, volume and bloom are under **Settings**, in the main menu and the pause menu. Settings and your best time are stored in the browser's local storage.

After pressing Esc, browsers refuse to capture the mouse again for about a second. If Resume shows a short notice instead of resuming, click it once more.

## How to play

The clock starts with your first step and stops at the red gate. Falling off a roof puts you back at the latest checkpoint, and the clock keeps running.

- **Red means go.** Red bands mark take-off edges, red ducts are slid under, red barriers are vaulted, a wall is run along where it is red (and only there), and the red gate is the finish.
- **Sprint before you jump.** A jump carries the speed you had on the ground. Hold Space for the full distance.
- **Slide** with C while sprinting to pass under ducts. A slide starts with a small speed boost, and you can jump out of it.
- **Vault** low walls with E without slowing down. At a sprint the prompt under the crosshair appears a moment before you reach the obstacle, and E pressed then carries you over at full speed. The red barrier in the combination section can only be passed with E: a jump hits the duct above it.
- **Ledges:** jump at a ledge that is too high to land on, and you pull yourself up when you touch it.
- **Wall run:** sprint along the red plank beside the wall and jump (or just run) off its end. The red wall carries you to the far roof, about 15 m in under two seconds. You do not need to steer into the wall or press anything else; Space near the far roof jumps off the wall.
- **Keep your momentum.** Speed above sprint pace fades slowly, so chaining a slide into a jump into a wall run is faster than running.

The route has six sections: movement tutorial, rooftop jumps, sliding challenge, wall run, parkour combination and final sprint. A clean run takes about a minute.

## Architecture

```
src/
  main.ts                  entry: stylesheet, WebGL 2 check, creates the Game
  core/                    shared contracts: types, constants, time formatting
  game/
    Game.ts                owns every module; main loop, phases, pointer lock
    GameState.ts           phase machine (menu / playing / paused / finished), run clock, best time
    Input.ts               keyboard + pointer-locked mouse -> one InputFrame per fixed step
    Settings.ts            persisted settings and best time
  player/
    PlayerController.ts    movement state machine (ground, air, slide, wall run, vault, mantle)
    PlayerPhysics.ts       kinematic body: swept box collision, step-up, ground snapping
    ParkourSystem.ts       wall-run, vault and ledge detection
    Tuning.ts              every movement number in one place
    FirstPersonCamera.ts   camera feel: FOV, head bob, roll, tilt, landing dip
    PlayerBody.ts          procedural arms, legs and shadow
  world/
    LevelLayout.ts         the level as pure data (boxes, checkpoints, hints)
    Level.ts               builds the level meshes from the layout
    CityGenerator.ts       instanced background city
    CollisionWorld.ts      axis-aligned box world with a grid broadphase
    Checkpoints.ts         checkpoints, finish trigger, fall height, hint zones
    Materials.ts, Sky.ts   procedural materials, sky, clouds, fog
  render/Renderer.ts       WebGL renderer, sun shadow, optional bloom
  ui/HUD.ts, ui/Menu.ts    DOM overlays
  audio/AudioManager.ts    synthesized sound (Web Audio)
  styles/main.css
tests/                     movement, route and human-play tests, the scripted reference runner
```

How it fits together:

- **Fixed timestep.** The player is simulated at 120 Hz from an accumulator, at most 10 steps per rendered frame, and the view interpolates between the last two steps. Movement is therefore the same at any frame rate, and a stalled frame (a hidden tab, for example) cannot teleport the player or jump the clock.
- **Input.** Mouse look is applied the moment the browser reports it and is rendered on the next frame, without waiting for a simulation step. Jump, slide and vault presses are latched and handed to exactly one step, so a quick tap is never lost and never counted twice.
- **Simulation is pure TypeScript.** Collision, movement, level data and checkpoints do not touch Three.js or the DOM, which is why the tests run in Node. `tests/bot.ts` is a scripted runner that completes the whole level with the real controller.
- **Feedback is event driven.** The controller emits events (jump, land, footstep, slide, wall run, vault, mantle, respawn) that the camera, the body and the audio react to.
- **Run clock.** It counts simulation steps, so it is exact and stops whenever the simulation does.

## Testing

`npm test` runs three suites: the movement suite (collision, jumps, slides, wall runs, vaults, mantles, frame-rate independence), the route suite (the reference runner finishes the level from every checkpoint, also with sloppy timing, and no gap needs more than the measured movement allows) and the human-play suite (both wall-run gaps over a grid of positions, headings and jump timings, the vault prompt, roof edges, ducts, hint texts, camera paths, air control).

`npx tsx tests/capabilities.ts` prints what the current tuning can do: top speeds, jump distances, wall-run length, vault limits. Re-run it after changing `src/player/Tuning.ts`; the level is designed against that table.

For scripted checks in a browser, the page exposes a small handle that uses the same code paths as normal play and does nothing unless called:

```js
const { debug } = window.__rf;
debug.start();                            // same as clicking Start Game
debug.state();                            // { phase, timeMs, checkpoint, finished, falls, player }
debug.teleportCheckpoint(3);              // activate a checkpoint and respawn there
debug.teleport(x, y, z, yaw, pitch);      // respawn anywhere
debug.simulate(1.5, { moveZ: 1, sprint: true });   // run fixed steps synchronously with held input
debug.setInput({ moveZ: 1 });             // override the real input in the live loop (null = off)
debug.render();                           // draw one frame now
```

## Browser support

Current desktop Chrome, Edge and Firefox with WebGL 2. The game needs a mouse and a keyboard; touch devices are not supported.
