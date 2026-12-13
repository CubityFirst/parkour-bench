# ROOFTOP FLOW

A Mirror's Edge–inspired first-person parkour game for the browser:
Three.js + TypeScript + Vite, with custom physics and collision —
no game engine, no paid assets, no backend.

White rooftops, bright blue sky, glass towers, and a single red rule:
**red means runnable**.

---

## Quick start

```bash
npm install
npm run dev
```

Open the printed URL (usually http://localhost:5173), click **START RUN**,
click once to capture the mouse, and run.

Production build:

```bash
npm run build     # type-check + bundle into dist/
npm run preview   # serve the production build
```

---

## Controls

| Key        | Action                     |
| ---------- | -------------------------- |
| W A S D    | Move                       |
| Mouse      | Look around (pointer lock) |
| Shift      | Sprint                     |
| Space      | Jump (hold = higher)       |
| Ctrl / C   | Slide (while sprinting)    |
| E          | Vault over low obstacles   |
| R          | Restart from checkpoint    |
| M          | Mute sound                 |
| Esc        | Pause / release mouse      |

Wall runs start automatically: sprint, jump **into a red wall** while moving
fast enough, and hold Space to ride higher or jump again to spring off it.
Ledges near a rooftop edge are grabbed automatically — pull yourself up.

## The route (≈ 60–120 s)

1. **Tutorial roof** — run, sprint, jump the first gap, E-vault the red duct.
2. **Rooftop jumps** — four roofs with widening sprint gaps; red trims mark
   the takeoffs.
3. **Slide corridor** — a vent tunnel with five hanging barriers. Slide.
4. **Wall-run** — a 9 m gap only crossable by riding the red wall.
5. **Combo** — slide, wall-run, then jump off the wall onto a raised roof,
   vault and slide again, all in one breath.
6. **Final sprint** — two rising jumps into the red finish gate.

Checkpoints fire after each section; falling off respawns you at the last
one (R does the same). Your best time is saved in localStorage.

## Features

- Fixed 120 Hz physics; AABB collision with face-crossing resolution
  (no tunneling, no falling through floors at speed)
- Momentum-based movement: acceleration, friction, air control, coyote time,
  jump buffering, variable jump height
- Sliding (shrinks the collision capsule), vaulting (E), automatic wall-runs
  (speed-gated, cooldown + per-airtime limits, wall-jumps), ledge mantles
- Camera: speed FOV, subtle head bob, strafe roll, wall-run tilt, landing
  dips, "reduced camera motion" option
- Runner vision: every required skill surface is red
- Procedural sound design (Web Audio): footsteps, jumps, landings, slide
  hiss, wall scuff, sprint wind, checkpoint chime, finish sting
- First-person body: simple arms/hands (red gloves) and legs, animated per
  move
- Instanced background city: concrete blocks + glass towers with procedural
  window textures; RoomEnvironment reflections for glass
- Clean minimal UI: menu, controls, pause, HUD (crosshair, timer, checkpoint
  toasts, contextual hints), finish screen with best time

## Project structure

```
src/
  main.ts                  bootstrap (WebGL probe + Game)
  game/Game.ts             renderer, loop, triggers, orchestration
  game/GameState.ts        phases, run timer, best-time storage
  player/PlayerPhysics.ts  fixed-step physics + wall-run/ slide states
  player/ParkourSystem.ts  scripted vaults and ledge mantles
  player/PlayerController.ts input → intents → physics → camera/body
  player/FirstPersonCamera.ts look, FOV, bob, roll, dips
  player/RunnerBody.ts     first-person arms & legs
  input/Input.ts           keys, mouse deltas, pointer lock
  world/CollisionWorld.ts  AABB world (move/boxCast/probes)
  world/Level.ts           level geometry data + instanced meshes
  world/CityGenerator.ts   background skyline (procedural)
  audio/AudioManager.ts    synthesized SFX
  ui/HUD.ts · ui/Menu.ts   screens & HUD
tests/
  physics.test.ts          movement/collision invariants (vitest, headless)
  parkour.test.ts          vaults, mantles, real-level challenges
  smoke.mjs                optional headless-browser smoke test
```

## Testing

```bash
npm test         # headless logic tests (no browser, no GPU)
npm run test:smoke
```

- `tests/*.test.ts` run the real physics against the real level data in
  plain Node — no browser, no rendering, no input capture.
- `tests/smoke.mjs` boots the dev server and drives a **headless** Chromium
  (Chrome or Edge) with fully synthesized input. Pointer lock is simulated
  by an init-script patch installed before navigation; the game's own
  pointer-lock controls are left untouched. The game makes no use of the
  Fullscreen or Keyboard Lock APIs, and the test never requests them.
  If no local browser exists, the smoke test skips with exit code 0.

A small debug hook (`window.__RF__`) is exposed for automation: position,
velocity, phase, timer, checkpoint and a teleport helper.
