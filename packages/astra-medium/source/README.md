# Skybreak

A first-person rooftop time trial through Central Heights. The six sections cover 620 metres. All architecture, textures and audio effects are generated locally. Fonts are bundled through Fontsource.

## Run locally

Use Node.js 22.12 or newer and npm. In the project folder run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite in a desktop browser with WebGL 2 enabled. Click **Start game** to capture the mouse and enable sound. If mouse capture is unavailable, hold the left mouse button and drag to look.

## Controls

| Input | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump. Hold for distance |
| C or Ctrl | Hold to slide or crouch |
| E | Hold as you approach a red barrier to vault |
| R | Return to the latest checkpoint |
| Escape | Pause and release mouse capture |

Follow the red chevrons and launch near the front edge of each pad. Sprint and jump parallel to the tall red wall to start a wall run. Keep moving forward to reach the far ledge or tap Space again to kick away. Hold forward to mantle a reachable edge. Two bridges are offset from the centre of the roof. Follow the painted marks to line up with them.

The clock keeps running through falls and checkpoint resets. Pausing stops it. Settings and the best finish time are stored in the current browser.

## Verification

- `npm test` drives the 120 Hz physics simulation from start to finish and checks jump height, landing, clearance, checkpoint recovery, coyote time and jump buffering.
- `npm run build` checks TypeScript and creates the production site in `dist`.
- `npm run preview` serves that build locally.

The level and collision volumes live in `src/level.ts`. The player uses positive course distance internally and the renderer maps it to negative Z. The full-course test uses the same player controller as the browser.

