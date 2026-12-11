# SkyRush

A first-person rooftop time trial through six sectors of Meridian City. Reach the checkered finish gate as fast as you can. The red plates, arrows, and flags mark the route. A clean run takes about 67 seconds.

## Play locally

Use Node.js 22.12 or newer and npm. In this folder, run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite in a desktop browser with WebGL 2 enabled. Click **Start run** to capture the mouse. The timer starts on your first movement. If the browser blocks pointer lock, hold the left mouse button and drag to look around. Click the game to retry pointer lock.

| Input | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Hold Shift | Sprint |
| Space | Jump. Hold for the full arc |
| C or Ctrl | Slide. Tap Space to jump out when clear |
| E | Vault a barrier or climb a low ledge |
| R | Retry from the last checkpoint |
| Esc or P | Pause and release the mouse |

Turn at the large red arrow boards to cross the two side bridges. For long gaps, hold Shift and jump near the far edge of the red plate. Keep moving toward the roof to catch a reachable ledge automatically.

For a wall run, sprint alongside the red wall and jump from the narrow red strip. Hold forward to ride the wall to the next roof. Press Space again to kick away if needed.

Each new sector saves a checkpoint for the current run. Falling or retrying keeps the timer running. Pausing freezes it. **Restart run** resets the clock and route. The best time, mouse sensitivity, volume, and reduced camera motion setting are saved in browser storage for the current site.

## Build and test

- `npm test` exercises the movement and collision code, including a scripted run from spawn to finish.
- `npm run build` checks TypeScript and bundles the game into [dist](./dist).
- `npm run preview` serves that build locally. The production files can also be served by any static HTTP host.

The game uses a 120 Hz simulation with interpolated rendering. [Course.ts](./src/world/Course.ts) defines the layout, [Player.ts](./src/player/Player.ts) handles movement, and [Run.ts](./src/game/Run.ts) tracks checkpoints and timing. Course coordinates use metres, with positive Z pointing down the main route. [Scenery.ts](./src/world/Scenery.ts) converts them to the Three.js camera convention.

Geometry, materials, sky, and sound effects are procedural. Anton and Barlow are bundled locally through Fontsource. No external services are required at runtime.

