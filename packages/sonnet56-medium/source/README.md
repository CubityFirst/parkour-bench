# Vermilion Run

A first-person rooftop courier game built with Three.js, TypeScript and Vite.
Carry one parcel across a white city to the red door. All art and sound are generated in code.

## Run it

Needs Node 20.19+ and a desktop browser with WebGL.

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run build      # type-check and production build into dist/
npm run preview    # serve the build
npm test           # headless physics run of the whole course, start to finish
```

`node tests/browser.mjs` (after a build) is an optional smoke test in headless Chrome. It fakes
pointer lock, so it never captures your mouse, and writes screenshots to `tests/shots/`.

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for height); leap off walls and cables |
| C / Ctrl | Slide or crouch |
| E | Vault |
| R | Restart from checkpoint |
| Esc | Pause and release the mouse |

Prefer **C** for sliding: browsers will not let a page block Ctrl+W.

## Techniques

- **Wall run:** sprint alongside a red wall, jump holding W. Press Space near the far end to leap off.
- **Ledges** are grabbed automatically when you jump into them.
- **Slide** as you land to keep your speed.
- **Cables** are grabbed by running or jumping under them.

## The course

Warm-up roof, rooftop jumps, vent crawl, wall run, combination line, kicker ramp and cable ride,
courier's alley, plant deck, a left-hand wall run and the home stretch. There are ten checkpoints.
A clean run takes about a minute.

## Layout

```
src/
  main.ts
  game/     Game (loop, rendering), GameState (timer, best time, settings), Input
  player/   PlayerController (state machine), PlayerPhysics, ParkourSystem (detection),
            FirstPersonCamera, BodyModel
  world/    Level (course data), CollisionWorld, Checkpoints, LevelMesh, CityGenerator, materials
  ui/       HUD, Menu
  audio/    AudioManager (Web Audio synthesis)
  styles/   main.css
tests/      course.sim.ts, tolerance.sim.ts (wall-gap forgiveness), browser.mjs
```

Physics runs at a fixed 120 Hz and the camera interpolates between steps, so jumps behave the same
at any frame rate. Movement tuning is in `TUNE` in `src/player/PlayerPhysics.ts`.
