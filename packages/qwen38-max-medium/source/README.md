# ROOFTOP FLOW

A Mirror's Edge–inspired first-person rooftop parkour game that runs in the browser.
Built with **Three.js + TypeScript + Vite** — procedural geometry only, no external
assets, no backend.

Sprint, jump, slide, vault, wall-run and mantle across a bright minimalist city of
white rooftops and red runner-vision props, from the start pad to the FINISH gate.

## Run it

```bash
npm install
npm run dev
```

Then open the printed URL (default `http://localhost:5173`) in a desktop browser
(Chrome / Edge / Firefox), click **START RUN** and the mouse locks for FPS look.

Production build + local preview:

```bash
npm run build
npm run preview
```

Headless mechanics smoke test (needs a local Chrome/Edge install):

```bash
npm run build
npm run smoke
```

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for extra height) |
| Ctrl / C | Slide |
| E | Vault |
| R | Restart from last checkpoint |
| Esc | Pause / unlock mouse |

Ledge mantling is automatic when you fall right below a reachable edge.
Wall-runs start when you jump toward a red-faced wall while sprinting; jump again
mid-run to push off it.

## The run

One continuous course (~60–120 s for a clean run) in six sections:

1. **Tutorial roof** — sprint, vault block, slide gate, first gap
2. **Rooftop jumps** — sprinted gaps between buildings, optional ledge mantle
3. **Sliding challenge** — three duct gates that must be slid under at speed
4. **Wall run** — a gap too wide to jump, crossed on the red wall
5. **Combination** — vault + wall-run + slide chained together
6. **Final sprint** — fast hops to the red FINISH gate

Checkpoints sit after every major section; falling off respawns you at the last
one. Your best completion time is saved in `localStorage`.

## Architecture

```
src/
  main.ts                  bootstrap
  game/Game.ts             renderer, fixed-timestep loop, phase machine, wiring
  game/GameState.ts        phases, run timer, settings + best time persistence
  player/Input.ts          keyboard/mouse/pointer-lock, buffered press timestamps
  player/PlayerPhysics.ts  tuning constants + accel/friction helpers
  player/PlayerController.ts  AABB player: ground/air/slide/wallrun + vault/ledge scripts
  player/FirstPersonCamera.ts mouse look, FOV kick, bob, roll, tilt, landing dip
  player/PlayerBody.ts     stylized arms/hands parented to the camera
  world/CollisionWorld.ts  axis-separated AABB solver, ground/wall/vault probes
  world/Level.ts           the playable course, props, checkpoints, hints, finish
  world/CityGenerator.ts   sky dome, ground, instanced background skyline
  world/Checkpoints.ts     sequential checkpoint track + zone tests
  ui/HUD.ts                crosshair, timer, toasts, contextual hints
  ui/Menu.ts               main menu, pause menu, finish screen, settings
  audio/AudioManager.ts    Web-Audio synthesized footsteps/wind/slide/stingers
  styles/main.css          HUD + overlay styling
```

Simulation runs on a fixed 120 Hz timestep (independent of render rate); movement
is momentum-based with coyote time, jump buffering and variable jump height.

## Notes

- All geometry and materials are procedural; the skyline is instanced.
- Shadows come from a single sun whose shadow volume follows the player.
- `window.__rooftopFlow` exposes a small debug handle (used by the smoke test).
