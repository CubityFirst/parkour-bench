# Parapet

A first-person rooftop run for the browser. One line across a bright white city, from a roof door to a red finish gate: jumps, slides, vaults, wall runs, a climb and a long cable ride. A clean run takes about a minute.

Built with Three.js, TypeScript and Vite. The city, textures, sky and sounds are generated in code, so there are no model, image or sound files, and no backend. The typeface is Archivo (SIL Open Font License), installed from npm.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer and a desktop browser with WebGL 2.

```sh
npm install
npm run dev
```

Open the address Vite prints, usually <http://localhost:5173>.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with live reload |
| `npm run build` | Type-checks, then writes the finished game to `dist/` |
| `npm run preview` | Serves `dist/` locally |
| `npm test` | Movement tests, and a scripted runner that completes the whole course |
| `npm run typecheck` | TypeScript only |

`dist/` uses relative paths, so it can be hosted from any folder on any static host. It has to be served over HTTP; opening `index.html` from disk will not work.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` or arrows | Move |
| Mouse | Look |
| `Shift` | Sprint (hold) |
| `Space` | Jump. Hold for height, and press on a wall to kick off |
| `C` or `Ctrl` | Slide. Held on landing, it softens a hard drop |
| `E` | Vault a low obstacle, or grab a cable |
| `R` | Back to the last checkpoint. Hold to restart the run |
| `Esc` or `P` | Pause and free the mouse |

Ledges are climbed and walls are run by moving into them; neither needs a key. `Ctrl`+`W` closes a browser tab and a page cannot block that, so use `C` to slide or turn on full screen in the menu.

The menu also has mouse sensitivity, field of view, sound, graphics quality and camera motion. **Camera motion: Reduced** cuts head bob, tilt, landing dips and zoom right down and turns off the speed blur. It starts on if your system asks for reduced motion. Settings and your best run are kept in the browser's local storage.

## How the code is laid out

```
src/
  main.ts        Start-up and the WebGL check
  game/          Phases, fixed-step loop, run clock, best time, settings
  player/        Movement, parkour moves, camera, visible arms and legs
  world/         Collision, the course, the city, sky, materials
  render/        Post-processing and automatic resolution
  input/  audio/  ui/  styles/
tests/           Run in plain Node, without a browser
```

- **Movement values** are all in `src/player/tuning.ts`.
- **The course** is in `src/world/Level.ts`, in running order, one commented block per section. After moving anything, run `npm test`: the scripted runner in `tests/support/runner.ts` follows the course with the game's own physics and fails if it can no longer be finished.
- The simulation runs at a fixed 120 steps per second and is drawn with interpolation, so it plays the same at any frame rate.

## Performance

Graphics is set to Auto. It starts on High and, if the graphics card falls behind, steps down to Medium and then Low, which cost less because they reduce shadows, ambient shading and glow. If that is still not enough, the game lowers its internal resolution. Picking a level yourself keeps those effects and only lets the resolution change.
