# Vermilion Line

A first-person rooftop parkour time trial for desktop browsers. You are a courier with one
parcel: cross six stretches of roof above a white city and reach the Drop Point as fast as
you can. Built with Three.js, TypeScript and Vite. All geometry, textures, signage and
sound are generated in code; there are no asset files.

## Run it

Needs Node.js 22.18 or newer (the tests run TypeScript directly).

```sh
npm install
npm run dev        # then open the printed http://localhost:5173 address
npm run build      # type-check and build into dist/
npm run preview    # serve the build
```

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for height), kick off a wall, let go of the cable |
| C / Ctrl | Slide |
| E | Vault a low obstacle, grab the cable |
| R | Restart from the last checkpoint |
| Esc / P | Pause and free the mouse |

Ctrl + W closes a browser tab and a page cannot block it, so prefer **C** for sliding. The
game asks for confirmation if the tab is closed during a run.

**Wall run:** jump near a red panel while holding W and facing along it. **Climb:** jump at
a ledge while holding W. **Cable:** jump off the edge into it.

Mouse sensitivity, volume and a reduced camera motion option are on the title and pause
screens. Your best time and settings are kept in `localStorage`. The clock starts on your
first movement.

## The course

| # | Section | Teaches |
|---|---|---|
| 01 | Warm-Up Deck | vault, slide, first gap |
| 02 | Stepping Roofs | sprint jumps, a narrow footbridge |
| 03 | Duct Yard | slides chained with a vault |
| 04 | Billboard Run | wall run across an 11 m gap |
| 05 | Switchyard | jump, vault, climb, wall run, slide |
| 06 | Signal Run | jumps, a cable ride, a launch ramp, the Drop Point |

There are five checkpoints. A clean run with near-perfect inputs takes about 60 seconds.

## Tests

```sh
npm test               # movement and level tests, no browser
npm run test:browser   # full playthrough in headless Chrome, screenshots in tests/shots/
npm run test:perf      # frame cost and draw calls in headless Chrome
```

The browser scripts run headless with a temporary profile. Pointer lock is faked inside the
page before it loads and fullscreen and keyboard lock are stubbed, so they never take focus
or capture your mouse or keyboard. Set `CHROME_PATH` if Chrome is installed elsewhere.
Headless Chrome paces frames slowly, so read `msPerFrame` from the perf script, not `fps`.

`tests/bot.ts` is a scripted runner that plays the real movement code through the whole
course. If you change `src/player/constants.ts` or the level, run `npm test`.

## Layout

```
src/
  main.ts
  game/     Game.ts (loop and flow), GameState.ts (settings, record)
  player/   PlayerController.ts (movement states), PlayerPhysics.ts (collision body),
            ParkourSystem.ts (vault, ledge, wall, cable queries), FirstPersonCamera.ts,
            BodyRig.ts (arms and legs), Input.ts, constants.ts (tuning)
  world/    Level.ts (course data), CollisionWorld.ts, Checkpoints.ts, LevelMeshes.ts,
            CityGenerator.ts, Materials.ts, Geometry.ts, Sky.ts, types.ts
  ui/       HUD.ts, Menu.ts
  audio/    AudioManager.ts
  styles/   main.css
```

The simulation runs at a fixed 120 Hz and has no dependency on three.js or the DOM, so it
behaves the same at any frame rate and can be tested headlessly. Colliders are
axis-aligned boxes, and movement is swept one axis at a time to prevent tunnelling.
