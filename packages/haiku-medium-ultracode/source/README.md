# ROOFTOP FLOW

A first-person parkour game inspired by Mirror's Edge, built with Three.js, TypeScript and Vite.
You sprint, jump, slide, vault, mantle and wall-run across a white-and-red rooftop route above a
procedural city. The run is timed, with checkpoints, a finish gate and a locally saved best time.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build (type-checks, then bundles to `dist/`):

```bash
npm run build
npm run preview
```

Requires a recent Node.js (18+) and a desktop browser with WebGL and Pointer Lock (Chrome, Edge, Firefox).

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look around (click *Start Game* to lock the pointer) |
| Shift | Sprint |
| Space | Jump. Hold for a higher jump. Jump next to a red wall to wall-run. |
| Ctrl / C | Slide (press while running, at speed) |
| E | Vault a low obstacle in front of you |
| R | Restart from the latest checkpoint |
| Esc | Pause and unlock the mouse |

Mouse sensitivity and camera motion (full or reduced) are set on the main menu and saved in `localStorage`.

## The level

Six sections, routed toward -Z, with checkpoints between them. Falling off a roof respawns you at the
latest checkpoint.

1. **Tutorial**: run, sprint, jump, slide. A red crate to vault and a short gap.
2. **Rooftop jumps**: four sprint-jump gaps with red take-off pads.
3. **Sliding hall**: overhead beams you must slide under, and low red vent blocks.
4. **Wall run**: a 10 m gap that a normal jump cannot cross. Run along the red-striped wall.
5. **Combination**: vault a rail, slide a beam, jump up a ledge, then a second 11 m wall run.
6. **Final sprint**: a last set of jumps, ending at the red finish gate.

## Project layout

```
src/
  main.ts                    entry point
  game/Game.ts               renderer, scene, fixed-step loop, run state, UI wiring
  game/GameState.ts          phase, settings and best-time persistence, run timer
  input/InputManager.ts      keyboard and mouse, one-shot press latching
  player/PlayerPhysics.ts    AABB body, axis-separated collision, grounding
  player/PlayerController.ts ground/air movement, jump, slide, step-up, stance
  player/ParkourSystem.ts    vault, mantle, wall run
  player/FirstPersonCamera.ts camera, head bob, FOV, roll, kicks, arms
  world/CollisionWorld.ts    solid storage and queries
  world/Level.ts             level layout (collision and meshes from the same data)
  world/Checkpoints.ts       checkpoint and finish tracking
  world/CityGenerator.ts     instanced background skyline and sky dome
  world/Materials.ts         shared materials
  ui/HUD.ts, ui/Menu.ts      DOM overlays
  audio/AudioManager.ts      procedural Web Audio sound effects (no asset files)
  styles/main.css
```

## Notes on the movement model

- **Fixed timestep.** Physics runs at 120 Hz regardless of frame rate. Rendering interpolates nothing; the
  step is small enough that collision stays stable.
- **Collision.** Axis-separated AABB against solids. Each axis is pushed out of any solid it enters, so
  walls slide instead of sticking. Step-up lets you walk over ledges up to 0.42 m.
- **Jump.** Variable height (releasing early cuts upward speed), 120 ms coyote time, 120 ms jump buffer.
- **Momentum.** Quake-style acceleration only adds speed along your input direction, so a sprint into a
  jump keeps its speed. Air control is capped so strafing cannot snowball.
- **Wall run.** Needs airborne, speed above 7 m/s, and a wall-run surface beside you. Gravity is about
  12% while running, the run lasts at most 1.8 s, and each wall can be used once until you touch the ground.
- **Vault / mantle.** Vault (E) clears obstacles 0.2–1.25 m high and lands past them. Mantle is automatic
  when you are falling and push toward a ledge 1.1–2.0 m above your feet. Overhead beams are never
  treated as ledges.

## Verification

- `npm run build` passes `tsc --noEmit` in strict mode and produces a production bundle.
- A headless scripted run drove the real player controller through every section with a sprint-only bot
  that vaults, slides and wall-runs on cue. It reached the finish with no falls in about 24 s of simulated
  time. This checks route completability; it does not replace playing the game.

## Credits

Original environment, level and code. Inspired by the movement and visual language of Mirror's Edge.
No external models, textures or audio are used.
