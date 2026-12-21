# VERMILION

A first-person rooftop parkour game for desktop browsers, built with Three.js, TypeScript and Vite. One level, six sections, six checkpoints and a finish line. All geometry, materials and sound are generated in code.

## Install and run

Requires Node.js 20.19+ or 22.12+ and a desktop browser with WebGL.

```bash
npm install
npm run dev        # development server; open the URL it prints
```

| Command | What it does |
|---|---|
| `npm run build` | Type-check, then produce a static build in `dist/` |
| `npm run preview` | Serve the built game |
| `npm run typecheck` | Type-check only |
| `npm test` | A scripted runner plays the whole level headlessly, without a browser, and fails if it cannot reach the finish |

## Controls

| Key | Action |
|---|---|
| W A S D (or arrow keys) | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold to jump higher) |
| C or Ctrl | Slide |
| E | Vault |
| R | Restart at the last checkpoint (the clock keeps running) |
| Esc | Pause and release the mouse |

Moves that need no extra key:

- **Wall run:** sprint, jump alongside a wall and keep holding forward. Jump again to kick off.
- **Ledge grab:** if you fall just short of a roof edge, keep heading into it.
- **Red ramps:** jump while on one to launch higher and farther.
- **Cables:** jump into one to ride it down. Jump or slide lets go.

Mouse sensitivity, volume, camera motion (full or reduced) and fullscreen are set in the main or pause menu. Settings and your best time are stored in the browser's local storage.

## Ctrl+W and fullscreen

In most browsers Ctrl+W closes the tab, which is easy to hit when sliding with Ctrl while moving forward. A web page can only take over that shortcut in fullscreen, using the Keyboard Lock API (Chrome and Edge).

- With **Fullscreen** ticked (the default where the browser supports keyboard lock), starting or resuming a run goes fullscreen and locks the game keys. Esc leaves fullscreen and pauses.
- In a window, or in Firefox, **slide with C**. If Ctrl+W is pressed during a run the browser asks before closing.

After you press Esc, some browsers refuse to capture the mouse again for about a second. If that happens the pause menu says so; click Resume again.

## Project layout

```
index.html
scripts/            headless route test (npm test)
src/
  main.ts           entry point
  types.ts          contracts shared by simulation and presentation
  game/             Game (app flow and rendering loop), Simulation (fixed 120 Hz rules),
                    Input, GameState (phase, saved settings, best time)
  player/           movement state machine, collision response, parkour detection,
                    camera, visible body, tuning constants
  world/            level layout, collision, checkpoints, meshes, city, sky, materials
  ui/               HUD and menus
  audio/            synthesised sound (Web Audio)
  styles/           main.css
```

The simulation has no DOM or rendering dependencies, which is what lets `npm test` run it in Node. Adding `?debug` to the URL (always on in the dev server) exposes `window.__game` for automated testing.
