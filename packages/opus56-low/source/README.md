# Vermilion

A first-person rooftop run for desktop browsers, built with Three.js, TypeScript and Vite. All geometry, textures and sounds are generated in code.

## Run it

```bash
npm install
npm run dev
```

Open the address Vite prints (normally http://localhost:5173) and press **Start game**. Requires Node 20.19+ and a browser with WebGL 2.

| Script | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run test:course` | Headless physics check: plays the whole course and fuzzes the collision |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for height), jump off a wall |
| C / Ctrl | Slide |
| E | Vault, grab a cable |
| R | Back to checkpoint |
| Esc | Pause |

Wall runs start by jumping alongside a wall at speed while holding W. Ledges are climbed by holding W against them. The cable is grabbed automatically in the air. In a normal window Ctrl+W closes the tab, so prefer C; in fullscreen on Chromium browsers the game captures it.

## How it is organised

- `src/player/PlayerPhysics.ts`: swept box collision, steps, ramps
- `src/player/PlayerController.ts`: running, jumping, sliding
- `src/player/ParkourSystem.ts`: vault, mantle, wall run, cable
- `src/player/PlayerState.ts`: shared state and all movement tuning (`TUNING`)
- `src/world/Level.ts`: the course as plain data, no rendering
- `src/world/LevelView.ts`, `CityGenerator.ts`, `Sky.ts`: everything visible
- `src/game/Game.ts`: main loop with a fixed 120 Hz simulation step
- `scripts/`: the scripted runner behind `test:course`

If you change `TUNING` or move a roof, run `npm run test:course` to confirm the course can still be finished.
