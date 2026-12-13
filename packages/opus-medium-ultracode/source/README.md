# SKYLINE FLOW: Rooftop Parkour

A first-person rooftop parkour game for desktop browsers, built with **Three.js**, **TypeScript** and **Vite**. You sprint, jump, slide, vault, climb, wall-run and zipline across a bright white city, and red accents mark the route. Everything is procedural: there are no models, textures or audio files.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

```bash
npm run build      # type-check (tsc) + production build into dist/
npm run preview    # serve the production build
```

Click **Start Game**. The game captures the mouse with pointer lock, and by default it also goes fullscreen with keyboard lock. Keyboard lock stops Ctrl+W from closing the tab while you slide. You can turn this off in Settings.

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for a higher jump) / wall jump / let go of the zipline |
| Ctrl / C | Slide (hold to keep sliding) |
| E | Vault a low obstacle / climb a ledge |
| R | Restart from the last checkpoint |
| Esc | Pause / release the mouse |

Tips:
- **Gaps:** a sprint jump covers about 6.7 m. A walking jump covers about 3.6 m, so sprint before every gap.
- **Jump near a barrier:** if you press Space right in front of a low barrier, you vault it instead of jumping.
- **Ledge grab:** if you jump at a ledge that's within arm's reach, you grab it and climb up automatically.
- **Wall running:** jump while sprinting alongside a **red wall**. You run along it for up to 1.6 s, and Space kicks you off it. Each wall works once per jump.
- **Zipline:** jump up to the red cable to grab it.

## The level

There are six sections, each starting with a checkpoint (red flag and light beam):

1. **Movement Tutorial:** run, sprint, vault a barrier, slide under a duct, then jump a short gap.
2. **Rooftop Jumps:** sprint jumps between dropping rooftops, a narrow bridge, and your first ledge climb.
3. **Slide Challenge:** a row of red vent ducts you can only pass by sliding, then a vault wall.
4. **Wall Run:** a 16 m gap beside a red wall. A normal jump can't cross it.
5. **Combination:** vault, a 2.5 m climb, slide, then a wall run on the left side.
6. **Final Sprint:** gap jumps, a long zipline down to a lower roof, two last gaps and the red finish arch.

A scripted bot with perfect inputs finishes in about 41 s, so a normal successful run takes roughly 60–120 s. If you fall, you respawn at the last checkpoint. Your best time is saved in `localStorage`.

## Settings

Mouse sensitivity, camera motion (Full / Reduced), field of view, volume, invert Y, and fullscreen + keyboard lock on start. Settings are saved locally.

**Reduced** camera motion scales down head bob, roll, landing dips, the speed FOV kick and the speed vignette.

## Architecture

```
src/
  main.ts                  entry point, exposes the window.__SF debug API
  core/Input.ts            keyboard/mouse; key presses are held until the next fixed physics step
  game/Game.ts             renderer, fixed 120 Hz loop with interpolation, game flow, pointer lock
  game/GameState.ts        settings, best time, formatting
  player/PlayerPhysics.ts  tuning constants + acceleration helpers
  player/PlayerController.ts  movement state machine (ground/air/slide/wallrun/vault/mantle/zipline)
  player/ParkourSystem.ts  geometry queries: wall-run surfaces, vault plans, mantle plans, zipline grab
  player/FirstPersonCamera.ts  eye height, bob, roll, wall-run tilt, landing spring, speed FOV
  player/PlayerBody.ts     low-poly arms/legs with procedural poses
  world/CollisionWorld.ts  AABB world with a spatial grid; swept, sub-stepped axis-separated movement
  world/Level.ts           course layout; geometry merged into one mesh per material
  world/Checkpoints.ts     ordered checkpoints, finish trigger, beacons
  world/CityGenerator.ts   seeded instanced skyline (~950 buildings in 7 draw calls)
  world/Sky.ts             gradient sky dome with clouds and sun, fog, PMREM environment for the glass
  world/Materials.ts       shared procedural materials (world-space window/tile patterns)
  ui/HUD.ts, ui/Menu.ts    DOM overlay: HUD, menus, settings, finish screen
  audio/AudioManager.ts    Web Audio synthesized SFX (footsteps, jump, land, slide, wind, chimes)
  styles/main.css
```

Notes on the physics:
- **Fixed timestep:** physics runs at 120 Hz no matter the frame rate, and rendering interpolates between steps.
- **Collision:** all level geometry is axis-aligned boxes. The player is a feet-anchored box that moves one axis at a time in sub-steps no longer than ~0.27 m, so it can't tunnel through thin geometry.
- **Validated moves:** vaults and mantles check for clearance before they start, then play as short scripted moves. They can never end inside geometry.

## Debug / testing hook

`window.__SF` exposes `start()`, `state()`, `teleport(x, y, z, yaw)`, `setCheckpoint(i)`, `look(yaw, pitch)`, `simulate(seconds, input)`, `freeze(on)` and `render(n, dt)`. `simulate` steps the fixed loop synchronously with scripted input. This allows deterministic headless tests, including a full-route bot that completes the level.
