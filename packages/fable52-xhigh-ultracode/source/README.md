# UPDRAFT

A first-person rooftop parkour game for desktop browsers. One level, one clock: sprint, jump,
slide, vault and wall-run across a sun-baked city at golden hour, from the first roof to the
finish beacon, as fast as you can.

Everything the player can use to move is marked in a single colour, teal - "the Wayline".
If it is teal, it is part of the route: something to vault, slide under, run along or climb,
or a mark that shows the way - a painted line, a pair of chevrons where the route turns, a
checkpoint gate, the finish beacon. Nothing else in the city is teal.

Built with Three.js, TypeScript and Vite. No other runtime dependencies and no asset files:
geometry, textures, sky and sound are all generated in code.

## Requirements

- Node.js 20.19+ or 22.12+ (the test runner needs 22.12+ or 24+)
- A desktop browser with WebGL 2 and pointer lock: current Chrome, Edge or Firefox
- Mouse and keyboard

## Commands

```bash
npm install        # once
npm run dev        # development server (prints the local URL; the page reloads when a source file changes)
npm run build      # typecheck, then production build into dist/
npm run preview    # serve the production build locally
npm test           # the test suite in tests/ (Vitest; it runs in Node, no browser needed)
npm run typecheck  # TypeScript only
```

The production build uses relative paths, so `dist/` can be served from any folder.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` / arrow keys | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump (hold for a higher jump) |
| `Ctrl` / `C` | Slide |
| `E` | Vault / climb |
| `R` | Restart from the latest checkpoint |
| `Esc` | Pause and release the mouse |
| `P` | Pause / resume |

The menus work with the mouse, or with the up / down arrow keys and `Enter`; the left / right
arrow keys move a slider. The Controls screen in the game repeats this table.

The game captures the mouse while you play. Browsers refuse to capture it again for about a
second after `Esc`: if the menu says "Click to capture the mouse", click once more.

The run timer starts with your first move or jump, not when the level appears. Falling off a
roof or pressing `R` puts you back at the latest checkpoint; the timer keeps running.

## The course

One continuous route of about 630 m in seven sections. A clean run takes a little over a
minute.

| # | Section | What it asks for |
| --- | --- | --- |
| 1 | Warm-up | The start roof: a low duct to vault, a trunk to slide under, a short gap |
| 2 | Rooftops | Sprint jumps from roof to roof, a narrow bridge, a ledge to climb, a long drop jump |
| 3 | Vent run | Four ventilation trunks to slide under, the openings weaving left and right |
| 4 | Glass wall | A 13 m gap that only a wall run along the bronze tower carries you across |
| 5 | Gauntlet | Everything in a row: gap, vault, a second wall run, slide, stairs |
| 6 | Crossing | A long girder at a full sprint, a vault in stride, a drop into a court and the climb out |
| 7 | Last light | Six descending jumps to the finish pad |

A checkpoint gate stands at the end of each of the first six sections. Passing it lights one
of the six marks under the clock and shows the section's name with your time and, once you
have a best run on record, how far ahead of or behind it you are. The finish screen lists
every split and the time each section took.

## Techniques

- **Sprint jump** - a jump keeps all of your horizontal speed, so distance comes from the
  run-up. A press just before landing or just after leaving an edge still counts.
- **Slide** - press slide while running. You drop to half height, get a short burst of
  speed and pass under low ducts; friction then wears the speed down. Look to steer.
  Pressed and held in the air, the slide starts as you land.
- **Slide jump** - jump out of a slide to carry its speed into the air: it goes further
  than a sprint jump.
- **Wall run** - jump alongside a wall at speed, look along it and hold `W`. Gravity lets
  go for a moment. Press `Space` to leap away from the wall. The same wall cannot be caught
  twice without landing in between, and runs chained in the air get shorter. The walls the
  route needs carry a teal panel.
- **Vault** - press `E` when the prompt next to the crosshair says *Vault* to go over a low
  obstacle and keep your speed. Deep obstacles are climbed onto instead.
- **Ledge climb** - jump at an edge that is a little too high and keep heading into it: you
  grab the ledge and pull yourself up. `E` does the same when the prompt says *Climb*.
- **Roof edges** - a vault or a climb is only offered where there is somewhere to land. The
  parapet at the edge of a roof has only the street behind it, so there is no prompt there and
  `E` does nothing. Nor do you step up onto it from a planter or a roof unit that stands
  against it, at a walk or running off the top of one: you leave a roof through an opening
  in its parapet, or by a jump of your own.
- **Walls** - brushing a wall or a parapet does not stop you. You keep the part of your speed
  that runs along it, slide along it and carry on where it ends; only running into one
  squarely, or into a corner, brings you to a halt.
- **Flow** - staying fast fills the Flow meter at the bottom of the screen, in about three
  seconds of sprinting. The fuller it is, the higher your top speed: 9 m/s at a plain sprint,
  10.5 m/s with a full meter. Slowing down drains it within about a second; a vault or a
  climb does not cost any.

Every movement value (speeds, jump height, reach, timings) lives in
`src/player/PlayerConfig.ts`.

## Settings

Available on the title screen and in the pause menu, saved in the browser's local storage
together with your best time and its checkpoint splits.

| Setting | Effect |
| --- | --- |
| Mouse sensitivity | 0.20x to 3.00x |
| Camera motion | *Full*, or *Reduced*: no head bob, roll, tilt or shake, far smaller field-of-view changes, and no speed streaks at the edges of the screen |
| Volume | Master volume |
| Fullscreen while playing | Enters fullscreen when a run starts or resumes |

In fullscreen, Chromium browsers also hand the keyboard to the game, so `Ctrl+W` cannot
close the tab in the middle of a slide and `Esc` pauses (hold `Esc` to leave fullscreen).
Outside fullscreen the browser asks for confirmation before the page is closed during a run.

## Project structure

```
index.html                      page shell: canvas and UI root
src/main.ts                     entry point; start-up and WebGL 2 failure message
src/game/Game.ts                game shell: renderer, scene assembly, fixed-step loop, state flow, menu and finish cameras
src/game/GameState.ts           state machine (menu / playing / paused / finished), run timer, splits
src/game/HintTracker.ts         which tutorial hint is on screen, and when it goes
src/game/Input.ts               keyboard, mouse look, pointer lock, fullscreen, input source override
src/game/Settings.ts            saved settings and best time, time formatting
src/game/DebugApi.ts            window.__updraft for automated tests (development builds, or ?debug)
src/player/PlayerTypes.ts       shared contracts: input frame, player state, player events
src/player/PlayerConfig.ts      every movement tuning value
src/player/PlayerController.ts  movement state machine: run, jump, slide, wall run, flow
src/player/PlayerPhysics.ts     swept box movement against the collision world
src/player/ParkourSystem.ts     wall, vault and ledge detection; scripted vault and climb paths
src/player/FirstPersonCamera.ts view: interpolation, bob, speed FOV, roll, tilt, landing dip
src/player/PlayerBody.ts        first-person arms, legs and the runner's shadow
src/world/types.ts              shared contracts: parts, colliders, checkpoints, level blueprint
src/world/Palette.ts            the colour script
src/world/Level.ts              the level as data: geometry, checkpoints, hints, finish
src/world/LevelKit.ts           builders the level is assembled from
src/world/LevelMeshBuilder.ts   merges parts into a few meshes with baked ambient occlusion
src/world/CollisionWorld.ts     static box colliders behind a grid broadphase
src/world/Checkpoints.ts        checkpoint progression and respawn point
src/world/RouteMarkers.ts       checkpoint gates and the finish beacon
src/world/CityGenerator.ts      background skyline and streets
src/world/Materials.ts          procedural materials and textures
src/world/Sky.ts                sky dome, sun, clouds, reflection map
src/world/Lighting.ts           sun with a player-following shadow map, sky light, haze
src/ui/HUD.ts                   crosshair, timer, checkpoint marks and notice, hints, vault / climb prompt, flow meter
src/ui/Menu.ts                  title, controls, pause and finish screens, settings
src/audio/AudioManager.ts       game-facing sound API: events, cues, pause
src/audio/AudioEngine.ts        Web Audio graph, voice pool, limiter
src/audio/ContinuousLayers.ts   wind, ambience, slide scrape, wall-run scuff
src/audio/MovementSounds.ts     footsteps, jumps, landings, vaults
src/audio/CueSounds.ts          checkpoint, finish, respawn, start and interface sounds
src/audio/NoiseBuffers.ts       shared white and pink noise
src/audio/audioMath.ts          small numeric helpers
src/styles/main.css             interface styles
tests/core/                     movement on hand-built worlds: running, jumping, slide, wall run, vault, ledge climb, sliding along walls, collision
tests/level/                    the level as data: geometry, jump margins, checkpoints, hints, camera shots, the colour script
tests/route/                    pilots play the real level: completion, fairness, respawns, roof edges, nobody gets stranded
tests/shell/                    game flow, input, pointer lock, fullscreen, timer, records, tutorial hints, menu and finish cameras, sound start-up, interface styles and the debug API on a fake DOM
tests/view/                     the first-person camera frame by frame, the runner's body in view, the cirrus, the shadow map's grid
tests/support/                  the intended line (RouteGuide.ts) and the pilots that run it (RoutePilot.ts)
```

The simulation runs in fixed 1/120 s ticks, independent of the frame rate; rendering
interpolates between ticks. The level, the collision world and the player controller contain
no DOM or WebGL code, which is what lets the tests play the level in Node: `npm test` has a
scripted pilot finish the whole course, and replays every jump, climb, slide, vault and wall
run with a key pressed early or late, a slow approach and a crooked heading.

## Headless debug API

`window.__updraft` exists for automated tests and is also usable from the browser console.
It can place the player anywhere and step the clock, so it is not part of the shipped game:
the development server (`npm run dev`) always installs it, a production build only when the
page is opened with `?debug` in the address, for example `http://localhost:4173/?debug` after
`npm run preview`.

A run the API took part in - started, moved, turned, stepped or steered through it - plays
and is shown like any other, but its time and splits are never saved: the finish screen says
"Debug run, not recorded". Angles are in degrees.

| Member | Purpose |
| --- | --- |
| `ready` | `true` once the first frame has been rendered |
| `errors` | messages of uncaught errors and unhandled rejections since the page loaded |
| `snapshot()` | game state, open menu screen, whether the mouse is captured, run time and whether the clock is running, checkpoint progress, respawns, the tutorial hint zone the player is in, fps, draw calls, triangles and the player (position, velocity, speed, mode, grounded / sprinting / crouching, flow, wall side, look angles, context action) |
| `start()` | begins a run like the Start button, without needing the mouse to be captured |
| `teleport(x, y, z, yawDeg = 0, pitchDeg = 0)` | places the player's feet; velocity and movement state are cleared |
| `setLook(yawDeg, pitchDeg)` | turns the view |
| `simulate(seconds, input = {})` | advances the run synchronously through the same per-tick code as the real loop, with `{ moveX, moveZ, sprint, jump, slide, interact, yawDeg, pitchDeg }` held; returns `snapshot()` |
| `setInputSource(fn \| null)` | `fn(playerState)` returns the input frame of every tick of the real-time loop |
| `renderOnce()` | draws a frame immediately, for a screenshot after `simulate` or `teleport` |
| `freeCamera(shot \| null)` | `{ x, y, z, lookX, lookY, lookZ, fov? }` replaces the view with a fixed camera and hides the interface; `null` restores both |
| `game` | the `Game` instance |

A run begun with `start()` plays in real time until the first `teleport()` or `simulate()`.
From then on only `simulate()` moves it forward, so a sequence of calls always produces the
same result; `setInputSource()` hands it back to real time. `simulate()` plays no sound, does
nothing outside a run and stops early when the run finishes.

```js
const api = window.__updraft;
api.start();
api.simulate(1.5, { moveZ: 1, sprint: true });  // run forward
api.simulate(0.6, { moveZ: 1, sprint: true, jump: true });
api.renderOnce();
console.log(api.snapshot().player, api.errors);
```
