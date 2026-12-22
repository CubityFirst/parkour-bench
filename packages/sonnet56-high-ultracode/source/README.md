# Vermilion Line

A first-person rooftop parkour time trial for desktop browsers, built with Three.js, TypeScript and
Vite. You are a courier crossing Calder Heights: follow the red to the gate as fast as you can.

Everything is generated in code. There are no downloaded models, textures, fonts or sounds, and no
backend.

## Run it

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173) and click **Start**. The browser will
capture the mouse; press Esc to release it and pause.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built game |
| `npm test` | Movement, collision and course tests (no browser needed) |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for height) |
| C or Ctrl | Slide |
| E | Vault or interact |
| R | Restart from the last checkpoint |
| Esc | Pause and release the mouse |

Browsers do not let a page block Ctrl+W, which closes the tab. **C is the safer slide key.** The game
asks for confirmation before the tab closes during a run.

## Moves

- **Momentum.** Sprint speed builds over a moment and is kept through jumps, vaults and ledge climbs.
- **Slide.** Gives a short burst and lets you pass under ducts. You stand up when there is room.
- **Wall run.** Jump beside a red-banded wall and hold W. Press Space to kick off it.
- **Vault.** Press E at a low red obstacle.
- **Climb.** Jump at a ledge and hold W to pull yourself up. If you run off an edge, holding Space
  can still save a near miss.
- **Ramp.** Jump from the red ramp for extra height.
- **Cable.** Jump into the red cable to ride it. Space or C lets go once there is a roof to land on.

## The route

Seven stretches with six checkpoints: warm-up roof, gap jumps, the vent field, the long wall, a
mixed section, the cable and plant deck, and the final sprint. A clean line takes a little over a
minute; expect longer while you learn it. Falling returns you to the last checkpoint and the clock keeps running. Your best time is
saved in the browser.

## Code layout

```
src/
  main.ts                 entry point
  game/                   loop and run flow, state and saved times, input, post-processing
  player/                 movement state machine, physics, parkour probes, camera, body, tuning
  world/                  course data, collision, checkpoints, rendering of roofs and city
  ui/                     HUD and menus
  audio/                  synthesised sound
tests/                    collision, movement and full-course tests; a scripted runner in bot.ts
```

The simulation runs at a fixed 120 Hz and is independent of rendering, so the course can be tested in
Node. All movement numbers live in `src/player/tuning.ts`. If you change them or the course, run
`npm test`: the scripted runner checks that every jump can still be made from every checkpoint.
