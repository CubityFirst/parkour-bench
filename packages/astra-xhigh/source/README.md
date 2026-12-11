# SKYRUSH

Race across Meridian Heights, a 680 m rooftop course with six sections, five checkpoints and a timed finish. The city, signage, textures, sound effects and first-person animation are generated locally. The game uses TypeScript, Three.js, Vite and the browser's WebGL 2, Pointer Lock and Web Audio APIs.

## Play locally

Use Node.js 22.12+ or Node.js 24 with npm. From this directory run the following commands.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite in a desktop browser with WebGL 2 enabled. Click **Start run** to capture the mouse and start the clock. If your browser blocks pointer lock in an embedded view, open the URL directly in a browser tab. Press **Esc** to pause and release the mouse.

| Control | Action |
| --- | --- |
| W A S D, mouse | Move and look |
| Shift | Hold to sprint |
| Space | Jump. Hold for more height and distance |
| C or Ctrl | Slide. C avoids browser keyboard shortcuts |
| E | Vault a low barrier. Hold on approach to time it automatically |
| W + Space | Jump toward a ledge to pull yourself up |
| R | Return to the latest checkpoint |
| Esc | Pause or release the mouse |

**Clearing the course**

- Follow the red chevrons. Sprint across the red plates and jump near the far edge. Aim for the striped lip on the next building.
- Slide a few metres before each low duct. A slide continues until there is room to stand. Space lets you jump out of a slide in the open.
- Sprint parallel to a red wall and jump from the adjacent plate. Keep moving forward to run along the wall. For an outward kick, press Space again near the end of the wall.
- Approach the high striped ledge in section five head-on, jump and keep holding W.
- Cross the checkered gate to finish. Falls and R preserve your elapsed time. **Restart run** in the pause menu resets the clock and checkpoints.

Settings control mouse sensitivity, camera motion and audio. Settings and your best time are stored in the browser for this site when local storage is available.

## Build and verify

```sh
npm test
npm run build
npm run preview
```

The tests simulate complete runs with several input timings and replay the course from each checkpoint. They also exercise the 120 Hz controller, jump buffering, coyote time, wall kicks, vault clearance, low ceilings, collision and respawn behavior.

The build type-checks the source and creates a static site in `dist/`. Serve it over HTTP or HTTPS. No backend or API keys are needed.

## Project map

- `src/world/course.ts` defines the level geometry, checkpoint positions and collision index.
- `src/player/` handles movement, controls, camera and body animation.
- `src/session.ts` manages timing, progression, respawns and the finish.
- `src/game.ts` owns the fixed-step loop, input capture and pause transitions.
- `src/world/` also contains the scene, material generators, skyline and course visuals.
- `src/ui/` and `src/audio.ts` provide menus, feedback and procedural sound.

Three.js and the locally bundled Barlow, Barlow Condensed and IBM Plex Mono fonts have license notices in `public/licenses/`.