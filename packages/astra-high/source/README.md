# Rooftop Rush

Race through six sections of Meridian City, across 696 metres of rooftop. Jump from the red plates, follow the flags and pass between the posts of the red finish gate. The course is built from procedural Three.js geometry and shaders, with bundled Barlow fonts and synthesized Web Audio.

## Run locally

Use Node.js 20.19+ or 22.12+ and a modern desktop browser with WebGL 2 enabled.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite and click **Start run**. Click the game to recapture the mouse if needed. When a browser blocks pointer lock, hold a mouse button and drag to look around. Settings, sound preference and best time are stored locally in the browser.

## Controls

| Action | Control |
| --- | --- |
| Move and look | WASD and mouse |
| Sprint | Hold Shift |
| Jump | Space. Hold for the full arc |
| Vault / mantle | Tap or hold E as you reach the barrier. Near misses on roof edges trigger automatic recovery |
| Slide / crouch | C or Ctrl. Tap while running to slide, hold to stay low |
| Wall run | Sprint and jump from the red plate alongside the wall. Keep moving forward. Press Space again near the far end to jump away |
| Respawn | R, or fall off the course |
| Pause | Esc |

Start a running jump in the last half of the red plate. For the ducts, slide about four metres before the opening. On the two narrow bridges, align with the striped sides before leaving the roof. Each checkpoint restores a safe starting position. The clock keeps running on retries and stops while paused. Use **Restart run** on the pause screen for a fresh attempt.

## Checks and production build

- `npm test` runs deterministic traversal tests against the same fixed-step controller and course as the game.
- `npm run build` type-checks the project and creates the production bundle in `dist/`.
- `npm run preview` serves that build locally.

The physics uses metres, positive distance along the route and a 120 Hz fixed update. Three.js maps route distance to negative Z. Course solids in [src/course.ts](src/course.ts) drive both collision and scenery. [src/runner.ts](src/runner.ts) contains movement and parkour logic, independent of the renderer and browser.
