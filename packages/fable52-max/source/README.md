# PARAPET

A first-person rooftop time trial for the browser. Sprint, jump, slide, vault, wall-run and
ride a zip line across one hand-built course, **Meridian Heights**, and beat your own time.

Built with Three.js, TypeScript and Vite. There are no asset files: geometry, textures,
sky, the runner's body and all sound are generated in code.

## Run it

```bash
npm install
npm run dev
```

Open the address Vite prints (normally <http://localhost:5173>) in a desktop browser with
WebGL 2 and press **RUN**. The game captures the mouse; press **Esc** to get it back.

```bash
npm run build     # type-check, then write the production build to dist/
npm run preview   # serve dist/ locally
```

Node 20.19 or newer is enough to run and build the game. The test scripts below run
TypeScript files directly, which needs Node 22.18 or newer (developed on Node 24).

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump - hold for height, release early for a short hop |
| `C` or `Ctrl` | Slide (while sprinting), crouch |
| `E` | Vault a low obstacle, climb a ledge, grab the zip line |
| `R` | Restart from the last checkpoint |
| `Esc` or `P` | Pause |

`C` is the safer slide key in a window: browsers reserve `Ctrl+W`. In fullscreen
(Chromium browsers) the game locks the keyboard so `Ctrl` is safe too.

The title screen has the settings: mouse sensitivity, reduce camera motion, field of view,
volume, invert Y, graphics quality and fullscreen. The first five are on the pause screen
too. Settings are saved in the browser, together with your best time and section splits.

## The course

Six sections with a checkpoint after each (and a few in between). A clean run takes about
a minute; a first run more like a minute and a half.

1. **Warm-up** - run, vault a low unit, slide under a duct, jump the first gap.
2. **Rooftops** - gaps of growing width, a one-metre beam and a ledge to climb.
3. **Underpass** - a row of pipe racks to slide under without losing speed.
4. **The Wall** - a 13 m gap that can only be crossed by wall-running.
5. **Crossflow** - slide, jump, vault and a second wall run on the other side, chained.
6. **Home run** - a zip line across the street, the last gaps, and a sprint to the gate.

Red marks the route: take-off bands, landing pads, arrows, the pipes and doors to aim for,
and a beacon over the finish that is visible from the start. Falling off puts you back at
the last checkpoint; the clock only starts with your first input.

## Movement

- Acceleration and friction on the ground, limited steering in the air, momentum kept
  through jumps and landings.
- Coyote time, jump buffering and variable jump height.
- Slides lower the camera and the collision shape, bleed speed, can be jumped out of, and
  only stand up when there is headroom.
- Wall runs work on either side, last a limited time and tilt the camera. Jump to leap
  off. The same wall cannot be used again until you have touched the ground.
- Vaults and ledge climbs are checked against the collision world before they start, so
  they never pass through walls.
- Physics runs at a fixed 120 Hz and is interpolated for rendering, so the game plays the
  same at any frame rate.

## Graphics options

`Auto` picks a starting quality from the graphics adapter and steps down by itself if the
frame rate stays low. `High`, `Medium` and `Low` are fixed. Each step lowers the internal
resolution and the shadow map size; `Low` also turns the bloom off.

For a quick check without touching the menu, add `?quality=low`, `?quality=medium` or
`?quality=high` to the address.

## Tests

```bash
npm test             # physics, level data and course tests - plain Node, no browser
npm run test:browser # end-to-end check of the real game in headless Chrome
```

`npm test` drives the same physics code as the game: jump heights, coyote time, slide,
vault, wall run, zip line, a scripted run of the whole course, deliberately sloppy runs,
restarts from every checkpoint, determinism and a collision fuzz test.

`npm run test:browser` starts its own dev server and a headless Chrome with a throw-away
profile, then plays the game through its real input handlers: menu, settings, start,
movement, mouse look, pause and resume, restart, falling, a complete run, the finish
screen and the saved best time. It never opens a window and never touches the real mouse
or keyboard: pointer lock is simulated inside the page, fullscreen and keyboard lock are
switched off, and audio is muted. It is skipped if no Chrome or Chromium is found; set
`CHROME_PATH` to point at one.

## Project layout

```
src/
  main.ts              entry point
  game/                Game (frame loop, run state), GameState (timer, records)
  player/              PlayerController, PlayerPhysics, ParkourSystem, Tuning,
                       FirstPersonCamera, PlayerBody
  world/               Level (the course), LevelBuilder, CityGenerator,
                       CollisionWorld, Checkpoints
  render/              Renderer, WorldView, Sky, Fog, Shadows, PostEffect,
                       Materials, Textures, DecalAtlas, MeshBuilder, Palette
  ui/                  HUD, Menu
  audio/               AudioManager (Web Audio, all sounds synthesised)
  core/                Input, Settings, math, spline
  styles/main.css
tests/                 Node tests and the headless browser check
```

Movement numbers live in `src/player/Tuning.ts`; the course is plain data in
`src/world/Level.ts`, shared by the renderer, the collision world and the tests.
