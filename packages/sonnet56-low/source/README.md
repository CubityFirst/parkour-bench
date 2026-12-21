# Vermilion Line

A first-person rooftop free-running time trial for desktop browsers, built with Three.js, TypeScript and Vite.
Every mesh, texture and sound is generated in code.

## Run it

```bash
npm install
npm run dev      # then open the printed local URL
npm run build    # type-check and production build into dist/
```

## Controls

| Key | Action |
|---|---|
| WASD | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for height); kick off a wall; let go of the cable |
| C / Ctrl | Slide (prefer C: browsers reserve Ctrl+W) |
| E | Vault or climb a low obstacle |
| R | Restart from checkpoint |
| Backspace | Restart the run |
| Esc | Pause and release the mouse |

Wall runs start when you jump beside a red wall while holding W. Ledges are grabbed by holding W into them.

## Course

Warm-up, rooftop jumps, climb and narrow bridge, duct alley, red wall, combination, relay,
final sprint, cable ride and finish. A clean run takes about a minute; best time is stored locally.

## Tests

- `npm test` (Node 24+): an input-only bot completes the course through the real controller at 60 and 120 Hz steps, and checks that the wall-run gap cannot simply be jumped.
- `npm run test:browser`: headless Chrome smoke test with pointer lock simulated, fullscreen and keyboard lock disabled. Screenshots go to `shots/`.

## Layout

`src/game` loop, state and input · `src/player` physics, controller, parkour moves, camera ·
`src/world` collision, course data, city meshes, checkpoints · `src/ui` HUD and menus · `src/audio` synthesised sound.
