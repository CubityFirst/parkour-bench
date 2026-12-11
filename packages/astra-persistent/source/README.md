# SkyRush

A first-person rooftop time trial set in **Meridian Heights**. Follow the red markings across six sections, save seven checkpoints and cross the checkered finish line. A clean sprint takes about 72 seconds. The course, skyline, runner, textures and sounds were built for this game.

## Play

Open `release/SkyRush.html` in a desktop browser if you have the portable build. It works offline. For local development, use Node.js 20.19+ on the 20.x line or Node.js 22.12+ and npm. From the project folder run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`. Use Chrome, Edge or Firefox with WebGL 2 and hardware acceleration enabled. All game assets are bundled locally. No backend, account or API key is required.

Click **Start run** or press **Enter**. The clock starts immediately. Hold **W** and **Shift**, hold **E** as you approach the first red hurdle, then hold **Space** on the red ramp. The key prompts turn red near takeoff and slide points.

| Control | Action |
| --- | --- |
| W A S D | Move and steer. You can make small course corrections in the air. |
| Mouse | Look around. |
| Shift | Hold to sprint. Get up to speed before the longer gaps. |
| Space | Jump. Tap for a short jump or hold for more height and distance. |
| C or Ctrl | Tap while moving to slide. Hold to stay low. Jump out once your head is clear. |
| E | Tap or hold as you approach a low barrier to vault it. |
| R | Return to your latest checkpoint. The timer keeps running. |
| Esc | Pause, release the mouse or return from a menu panel. |

**Wall runs** start when you sprint and jump parallel to a red wall. Aim along the arrows and keep holding W. Press Space again to push away from the wall. Each landing restores one wall run.

**Ledge recovery** works automatically when you jump toward a reachable ledge and keep moving into it. If you miss a roof, the game returns you to the last saved checkpoint.

## Course guide

| Section | Route |
| --- | --- |
| 01 · Takeoff | Vault the hurdle, jump the short gap, slide under the duct and cross the bridge. |
| 02 · Skyline | Use the red ramps for four running jumps. Adjust your line for the offset roofs. |
| 03 · Slipstream | Slide through three low ducts. Turn right onto the narrow bridge. |
| 04 · Wall line | Run along the left wall across the long gap. Vault and jump, then turn left onto the bridge. |
| 05 · Crossover | Chain a vault, jump and slide. Pull up to the higher roof, run along the right wall and clear the last hurdle. |
| 06 · Final sprint | Carry your speed across the last four jumps and run between the finish posts. |

## Settings and troubleshooting

- **Settings** adjusts mouse sensitivity, sound volume and camera motion. Reduced motion softens the head bob, roll and field of view changes. The first launch respects your system motion preference.
- Use the speaker or fullscreen button on the menu. Switching tabs or losing mouse lock pauses a run. Resume from the pause menu.
- If the browser blocks mouse lock, click the course to retry, drag with the left mouse button or use the arrow keys to look around. Use **C** for sliding if the browser reserves a Ctrl shortcut.
- The personal best and settings use local browser storage. A different browser, host, port or file path can have separate records. When storage is unavailable, the current session still works.
- On a slow system, enable hardware acceleration and try a smaller window. The renderer adapts 3D resolution independently of the HUD.

## Build and test

| Command | Result |
| --- | --- |
| `npm test` | Run movement, collision and complete-course simulations with Node's test runner. |
| `npm run build` | Type-check the project and create a static production build in `dist/`. |
| `npm run preview` | Serve the production build locally after building it. |
| `npm run portable` | Type-check and create the self-contained `release/SkyRush.html` for direct opening. |

For hosting, serve the contents of `dist/` over HTTP. The portable command uses the same game entry point with embedded JavaScript, CSS, fonts, sky and license notices.

## Project map

- `src/game/` manages the run, pause state, fixed 120 Hz clock and preferences.
- `src/player/` handles input, movement, collision response, traversal and the interpolated first-person camera.
- `src/world/Level.ts` defines the six sections. The renderer, collision grid and contextual hints share the same route data. The city generator places the skyline outside the course.
- `src/render/` contains instanced geometry, lighting, procedural materials, glass and flag shaders, the sky and the animated runner.
- `src/ui/`, `src/styles/` and `src/audio/` provide the menus, HUD and synthesized Web Audio effects.
- `tests/` drives the same controller used in the browser, including complete runs with different jump timings.
- `tools/clouds.cpp` generated the included sky panorama. Its header contains optional regeneration commands. Normal builds use the baked WebP.

Three.js, Barlow Condensed and Inter license notices are in `public/licenses/`.
