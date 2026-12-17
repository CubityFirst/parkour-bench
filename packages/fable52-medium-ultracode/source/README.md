# ROOFTOP FLOW

A first-person rooftop parkour game that runs in the browser. Sprint, jump, slide, vault and
wall-run across a sun-bleached harbour city at golden morning: warm ivory concrete, sea-green
glass towers, a peach haze on the horizon, and one vivid guide colour, the emerald "flow line",
painted only on the things you should run at.

One hand-built level, six sections, checkpoints, a run timer and a locally saved best time.
A clean run takes roughly 60 to 120 seconds.

Built with Three.js, TypeScript and Vite. No game engine, no downloaded models, textures or
audio files: geometry and materials are procedural, and every sound is synthesised with the
Web Audio API.

## Install and run

Requires Node.js 18 or newer and a desktop browser with WebGL (Chrome, Firefox or Edge).

```bash
npm install      # install dependencies
npm run dev      # start the dev server, then open the printed URL
npm run build    # type-check and produce a production build in dist/
npm run preview  # serve the production build locally
npm test         # run the unit tests (physics, level, full-run bot, regressions)
```

`npm install` is all the game needs. The optional browser check in `tools/` is described under
[Automated browser check](#automated-browser-check).

Click **Start Run** to lock the mouse and begin. Press **Esc** to pause and release the mouse.

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump / jump off a wall |
| C / Ctrl | Slide |
| E | Vault / interact |
| R | Restart from checkpoint |
| Esc | Pause / unlock mouse |

Slide with **C** if you can. Ctrl works as well, but Ctrl+W is the browser's own "close tab"
shortcut and no web page can switch that off; while a run is in progress the browser asks for
confirmation before it closes or leaves the page.

Menus are fully usable with the keyboard: Tab or the Up/Down arrows move between items,
Enter or Space activates a button, Left/Right adjusts sliders.

## Mechanics

Movement is momentum-based and simulated on a fixed timestep, so it behaves the same at any
frame rate.

- **Run and sprint** - smooth acceleration, with a higher top speed while sprinting. The field
  of view opens up slightly as you gain speed.
- **Jump** - hold Space for a full jump, tap for a short hop. Sprint speed carries into the
  air, so a sprinting jump travels much further. Coyote time and jump buffering forgive
  slightly early or late presses, and there is a little steering in the air.
- **Slide** - press C or Ctrl while moving fast. The camera drops, your collider halves in
  height and you keep your momentum under low obstacles while friction slowly bleeds speed.
  Jump to leave a slide early; you stand back up on your own once there is headroom. A slide
  adds a little speed on entry, but only up to a fixed limit, and speed above sprint pace
  fades when you keep hopping, so momentum is rewarded without being farmable.
- **Wall run** - jump along an emerald wall with enough speed and you attach automatically,
  on either side. Gravity is reduced for a short time and the camera leans into the wall.
  Press Space to kick away. Run time is limited and you cannot re-attach to the same wall
  straight away.
- **Vault** - press E in front of a low obstacle to go over it without losing speed, also out
  of a slide. The press is remembered for a moment, so slightly early still works. Tall walls
  cannot be vaulted, from the ground or from a jump.
- **Ledge recovery** - come up just short of a rooftop edge and you mantle onto it
  automatically while pushing toward the ledge. E climbs a ledge or a knee-high step from the
  ground.
- **Checkpoints and respawn** - falling off the rooftops puts you back at the latest
  checkpoint with your velocity reset. R does the same on demand.

Camera feedback (head bob, strafe roll, wall-run tilt, landing dip) is deliberately subtle,
and the **Camera motion: Reduced** setting tones it down further.

## The level

1. **Movement Tutorial** - a wide starting rooftop to learn running, sprinting, jumping and
   sliding, with one small obstacle and a short gap.
2. **Rooftop Jumps** - a chain of rooftops at different heights. Sprint and jump between
   them; emerald markers show where to take off.
3. **Sliding Challenge** - a roof crowded with low ventilation ducts. Slide underneath and
   keep your speed.
4. **Wall Run** - a gap too wide for any jump, with a long emerald wall beside it. Run the
   wall to reach the far platform.
5. **Parkour Combination** - sprint, jump, vault, wall run and slide chained together.
   Demanding, but fair.
6. **Final Sprint** - a fast closing sequence of jumps toward an unmistakable emerald finish
   marker. Crossing it ends the run.

A checkpoint follows every major section. The guide colour is used sparingly: if it is
emerald, it is part of the route.

## Project structure

```
index.html                  Vite entry: game canvas and UI root
src/
  main.ts                   bootstraps the game, WebGL-unavailable notice
  core/
    types.ts                shared contracts (level data, input, player snapshot, events)
    palette.ts              art direction: every colour in the game
  game/
    Game.ts                 renderer, scene, fixed-step loop, wiring between all systems
    GameState.ts            menu / playing / paused / finished, run timer, splits
  input/
    Input.ts                keyboard, mouse look and pointer lock
  player/
    PlayerController.ts     one fixed movement step, snapshot and events
    PlayerPhysics.ts        ground / air movement, gravity, jumping
    ParkourSystem.ts        slide, wall run, vault, mantle
    FirstPersonCamera.ts    camera feedback and render interpolation
    PlayerBody.ts           first-person arms and legs
    MovementConfig.ts       all movement tuning numbers
  world/
    LevelData.ts            the level as plain data (boxes, checkpoints, hints)
    Level.ts                level meshes, checkpoint gates, finish beacon
    CityGenerator.ts        instanced background skyline
    CollisionWorld.ts       axis-aligned box collision with a spatial grid
    Checkpoints.ts          checkpoint, finish, kill-plane and hint logic
    Environment.ts          sky, sun, shadows, fog, renderer colour setup
    Materials.ts            procedural surface materials
  ui/
    Menu.ts                 main menu, pause menu, finish screen, controls reference
    HUD.ts                  crosshair, timer, checkpoint toast, hints, speed, progress pips
    Settings.ts             persisted settings, best time, formatTime()
  audio/
    AudioManager.ts         synthesised sound effects (Web Audio API)
  styles/
    main.css                all interface styling
tests/
  physics.test.ts           movement, collision, slide, wall run, vault, mantle
  regression.test.ts        speed exploits and edge cases that were found and fixed
  level.test.ts             level data sanity
  integration.test.ts       player + checkpoints + level together
  fullrun.test.ts           a scripted bot completes the whole level; fairness windows
  bot.ts, route.ts          the bot and its route (helpers, also used by tools/)
tools/                      optional automated browser check (not needed to play)
  browser-check.mjs         drives the game in headless Chrome, writes tools/shots/
  record-bot.mjs            records the bot's inputs per step for the browser replay
  serve.mjs                 dev server without hot reload, used by the check
  shots/                    screenshots and report.json from the last check
prompt.txt, reference/      the design brief and its mood images; not used by the game or the build
```

The simulation runs at a fixed 120 steps per second and the camera interpolates between
steps, so movement behaves the same at any display rate. The run timer starts on your first
movement input and keeps running through checkpoint respawns.

If the browser refuses or lacks pointer lock, the run still starts: the keyboard works, and
you can click the view to capture the mouse or drag with a button held to look around.

Opening the page with `?debug=1` adds an F3 readout (frame rate, position, state) and a
`window.__rf` object for automated checks (snapshot, checkpoint teleport, input replay).
Neither exists without the flag.

The run pauses when the mouse is released with Esc, when the tab is hidden and when the
window loses focus.

The collidable world is made entirely of axis-aligned boxes, which keeps collision handling
simple and reliable. Units are metres and seconds.

## Automated browser check

```bash
node tools/browser-check.mjs           # full check, about four minutes
node tools/browser-check.mjs --shots   # menus, checkpoints and screenshots only
```

The script starts its own dev server on a free port from 5391 to 5399, opens the game in
headless Chrome (never a visible window) with a simulated pointer lock, and stops the server
when it is done. It:

- walks the menus, the pause screen and the finish screen, and screenshots every checkpoint;
- plays the tutorial from the spawn to checkpoint 1 with real key events only;
- replays the scripted full-level run from `tests/route.ts` through the real game loop and
  expects LEVEL COMPLETE with the same time the headless bot got;
- measures camera feel, audio node leaks, frame rate and draw calls;
- checks the fallbacks when pointer lock is refused or missing.

It exits non-zero on any failed check, console error or failed request, and writes
`tools/shots/report.json`. It needs Google Chrome at
`C:/Program Files/Google/Chrome/Application/chrome.exe` (edit `CHROME` in the script for
another path) and the `playwright-core` package, which is deliberately not a dependency of
the game: install it yourself (`npm install --no-save playwright-core`) or have it in a
parent folder's `node_modules`.

## Settings and best time

Settings and your best completion time are stored in the browser's `localStorage`, under keys
prefixed with `rooftop-flow.`:

| Key | Contents |
|---|---|
| `rooftop-flow.settings` | JSON: `mouseSensitivity` (0.2 - 3), `reduceMotion` (true/false), `volume` (0 - 1) |
| `rooftop-flow.bestTime` | Best completion time in seconds |

Nothing leaves your machine and there is no backend. If storage is unavailable (private
browsing, blocked storage), the game still works and keeps the values in memory until the page
is closed. To reset everything, clear the site data for the page or delete those two keys.

The interface honours the operating system's "reduce motion" preference, and choosing
**Camera motion: Reduced** in the menu also switches off interface transitions.

## Audio

Sound starts after your first click or key press, as browsers require. Footsteps, jumps,
landings, the slide and wall-run scuffs, speed-driven wind, and the checkpoint and finish
chimes are all generated at runtime. Use the **Master volume** slider to adjust or mute them.
