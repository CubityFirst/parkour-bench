# Vermilion Line

A first-person rooftop courier run for desktop browsers, built with Three.js, TypeScript and Vite.
You have one parcel to carry across Port Alvere. Sprint, jump, slide, vault, climb, wall run and
ride a cable down to the last district. Follow the red.

All geometry, textures, sky and sound are generated in code. There are no downloaded assets, no
backend and no external services.

## Run it

Needs Node 22.18 or newer and a desktop browser with WebGL 2.

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173) and press **Start run**.

```bash
npm run build     # type check, then a production build in dist/
npm run preview   # serve that build
```

## Controls

| Key | Action |
|---|---|
| W A S D or arrows | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for a higher jump) |
| C or Ctrl | Slide while running, crouch when slow |
| E | Vault a low obstacle, grab a cable |
| R | Restart from the last checkpoint |
| Esc | Pause and release the mouse |

The title and pause screens hold mouse sensitivity, volume, camera motion (full or reduced),
graphics (high or fast) and full screen.

Ctrl + W closes a browser tab. Slide with **C**, or turn on full screen, where supporting browsers
pass those keys to the game. Leaving the page mid-run also asks for confirmation.

## Moves

- **Momentum.** Keep your speed up and the sprint cap rises from 31 to 37 km/h.
- **Slide.** Gives a short burst of speed and fits under ducts. Jumping out of it keeps the speed.
- **Vault.** Press E just before a low bar; a little early is fine.
- **Climb.** Jump at a ledge and keep holding W.
- **Wall run.** Jump beside a ribbed red panel holding W. Space leaps off it. Runs expire after
  about two seconds and the same wall cannot be chained without touching ground.
- **Springboard.** Jump from the red wedge for extra height.
- **Cable.** Jump into it, or press E near it. Space lets go early.
- **Roll.** Hold slide as you land from a big drop to keep your speed.

## The route

Orientation, Rooftops, The Ducts, The Crossing, The Weave, Second Wind, The Descent, Home Stretch
and Final Approach, about 590 m in all. Each has a checkpoint; falling returns you to the latest one
with the clock still running. A flawless run takes about a minute. Best time is kept in
`localStorage`.

## Tests

```bash
npm test               # movement, collision and course checks in Node
npm run test:browser   # end-to-end run in headless Chrome or Edge
```

`npm test` drives the same movement code as the game. It covers tunnelling, walls, ducts, vaults,
ledges, wall-run limits, the uncrossable gaps, respawns, identical results from 30 to 240 fps,
random-input fuzzing, and a scripted player that finishes the whole course.

`npm run test:browser` starts its own Vite server and a headless browser with pointer lock faked
and full screen and keyboard lock disabled, so it never touches your desktop. A scripted player
runs the rendered game to the finish screen. Screenshots are written to `.tmp/shots/`. Set
`BROWSER_PATH` if your browser is somewhere unusual.

## Layout

```
src/
  main.ts                 entry point
  config.ts               every movement number
  game/                   frame loop, one attempt's rules, input, fixed timestep, saved state
  player/                 movement state machine, collision response, move detection, camera, body
  world/                  course data, collision grid, meshes, background city, sky
  render/                 procedural textures, materials, box batching, post processing
  ui/                     HUD and menus
  audio/                  synthesised sound
  styles/main.css
tests/
```

`world/Level.ts` holds the course as plain data. `player/` and `game/Run.ts` have no DOM or
rendering dependencies, which is what lets the tests run them directly.
