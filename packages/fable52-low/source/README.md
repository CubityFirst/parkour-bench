# LOFTLINE

A first-person rooftop time trial for desktop browsers, built with Three.js, TypeScript and Vite.
Sprint, jump, slide, vault and wall-run one continuous line across a bright white skyline to the finish gate.

## Run it

```bash
npm install
npm run dev
```

Open the address Vite prints, press **Start Game**, and the mouse is captured.

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds to `dist/` |
| `npm run preview` | Serves the built game |
| `npm test` | Headless physics run of the whole course (Node 23.6+, no browser) |
| `npm run test:browser` | Plays the built game in headless Chrome (run `npm run build` first) |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for height); kick off a wall during a wall run |
| Ctrl / C | Slide |
| E | Vault |
| R | Back to the last checkpoint |
| M | Mute |
| Esc | Pause |

Wall run: jump next to a painted wall while moving along it and keep holding W.
Ledges: jump at an edge that is a little too high and keep holding W to pull up.

## The course

Six sections with a checkpoint after each: a warm-up roof (vault, slide, short gap), rooftop jumps and a
girder bridge, a row of vents to slide under, a wall-run gap, a combination stretch (vault, jumps, a second
wall run, slide, stepping pads, a ledge climb, a third wall run) and a final sprint to the gate.
Red marks the things you interact with; your best time is stored in the browser.

## Code layout

```
src/
  main.ts
  game/      Game.ts (loop, flow)  GameState.ts (settings, best time)
  player/    PlayerPhysics.ts  ParkourSystem.ts  PlayerController.ts  FirstPersonCamera.ts  Tuning.ts
  world/     LevelData.ts (course as data)  Level.ts (rendering)  CityGenerator.ts
             CollisionWorld.ts  Checkpoints.ts
  ui/        HUD.ts  Menu.ts
  audio/     AudioManager.ts (all sound synthesised)
  styles/    main.css
tests/       sim.ts (physics)  browser.mjs (headless end-to-end)
```

Physics runs at a fixed 120 Hz step and is independent of rendering; movement values live in
`src/player/Tuning.ts`.
