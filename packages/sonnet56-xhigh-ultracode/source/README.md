# CINNABAR

A first-person rooftop time trial that runs in a desktop browser. One course, **Meridian
Heights**: white rooftops, red aids, wall runs, a cable ride across the street and a finish
arch. Built with Three.js, TypeScript and Vite. Every mesh, texture and sound is generated
in code, so there are no asset files and no backend.

## Run it

Needs Node 20.19 or newer (Node 22.18+ to run the tests) and a browser with WebGL 2.

```bash
npm install
npm run dev        # then open the printed address
```

Other commands:

```bash
npm run build      # type-check and build into dist/
npm run preview    # serve the production build
npm test           # movement and course tests, including a scripted full run
```

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint (keep it held to build extra speed) |
| Space | Jump; hold for height. Kicks off a wall, jumps off the cable |
| Ctrl or C | Slide. Press just before a hard landing to roll. Drops off the cable |
| E | Vault a low obstacle, grab the cable |
| R | Restart from the last checkpoint |
| Esc | Pause and release the mouse |

**About Ctrl:** in a normal browser window Ctrl+W closes the tab, and pages cannot block it.
Use **C** to slide, or switch to fullscreen from the menu, which lets the game capture Ctrl
combinations. The browser also asks before closing a run in progress.

## Moves

- **Wall run:** jump alongside a red-striped wall while holding W. Space kicks you off once you are
  well into the run, or at once if you turn to look away from the wall. An earlier press is ignored,
  so a late jump never throws you into the gap.
- **Vault:** face a low red obstacle and press E. Jumping over it works too.
- **Ledge climb:** jump at a ledge up to about your own height plus a bit; hold W and you pull
  up. Running off an edge without jumping only catches very shallow ledges.
- **Slide:** passes under ducts and gives a short burst of speed. Jump out of it at any time.
- **Red ramps:** jump while standing on one to launch higher.
- **Cable:** jump into it to ride down.

The clock starts on your first input. Checkpoints are saved through the run, falling puts you
back at the last one, and your best time and splits are kept in the browser. A clean run takes
under a minute (the scripted test run: 52 s); a first try, with falls, takes longer.

## Layout

```
src/
  main.ts                 entry point
  core/                   input, maths, resolution scaling
  game/                   Game (loop and screens), GameState (run, clock, checkpoints), Settings
  player/                 PlayerController, PlayerPhysics, ParkourSystem, camera, body
  world/                  Level (course data), CollisionWorld, Checkpoints, meshes, city
  render/                 sky, lighting, materials, textures
  ui/                     HUD and menus
  audio/                  synthesised sound
  styles/main.css
tests/                    headless physics tests and the route bot
```

The simulation (`player/`, `world/CollisionWorld.ts`, `game/GameState.ts`) has no DOM or
rendering dependencies and runs at a fixed 120 Hz, so movement is the same at any frame rate
and can be tested in Node. `world/Level.ts` is plain data: collision uses its boxes and the
renderer draws the same boxes. All movement tuning is in `player/constants.ts`.

After changing the course or a movement value, run `npm test`: the route bot in
`tests/bot.ts` has to finish the level, so update its waypoints if you move things.

Opening the page with `?debug` exposes `window.__cinnabar` for automated checks.
