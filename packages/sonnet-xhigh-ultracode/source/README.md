# ROOFTOP FLOW

A Mirror's Edge-inspired first-person rooftop parkour game that runs in the browser.
Vite + TypeScript + Three.js, with custom physics, procedural audio and no external assets.
Sprint across bright white rooftops, follow the red runner-vision markers, wall-run, vault,
slide, mantle and reach the finish gate. A good run takes about a minute.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

| Script | What it does |
| --- | --- |
| `npm run build` | Type-check, then production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | Type-check the game and the test tools |
| `npm run check` | Typecheck and run every headless check below |

Click **START**: the browser captures the mouse (Pointer Lock). If it can't, the game
keeps running and a click on the canvas retries. `Esc` pauses and releases the mouse.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` (or arrow keys) | Move |
| Mouse | Look |
| `Shift` | Sprint (hold it to build momentum and a slightly higher top speed) |
| `Space` | Jump. Hold for full height, tap for a short hop. A small coyote window and a jump buffer make it forgiving |
| `Ctrl` or `C` | Slide while sprinting (keeps and boosts speed; goes under low beams). Crouch when standing |
| `E` | Vault over a low obstacle (or mantle onto a higher ledge). In the air, holding forward into a ledge mantles automatically |
| `Space` against a red wall | Jump alongside a red wall panel to wall-run. Space again to wall-jump off |
| `R` | Restart from the last checkpoint |
| `Esc` | Pause |

Only surfaces painted **red** can be wall-run. Red is the route: follow it.

## The level

One continuous route over six sections:

1. **Tutorial roof**: run, vault a low obstacle, slide under a beam, make the first jump. Hint prompts appear as you reach each move.
2. **Rooftop jumps**: a chain of gaps of growing width, with a turn to the east.
3. **Slide challenge**: low ducts and beams to slide under, plus a hurdle to vault.
4. **Wall run**: an 11.5 m gap crossed along a red wall.
5. **Combination**: gaps, a vault, a 2.3 m ledge to climb, a second wall run and a slide.
6. **Final sprint**: five long jumps (up and down) and the finish gate.

Six checkpoints are placed along the route (the toast tells you when one is reached). Falling off,
or pressing `R`, puts you back at the last one with all movement state reset. Your timer starts when you
first move; the finish screen shows your time and your best time, which is saved in `localStorage`.

## Settings

On the main menu (and in the pause menu): mouse sensitivity, volume and **Reduce camera motion**
(heavily reduces head-bob, roll, FOV kick and landing dip). Settings are saved in `localStorage`.

## Project layout

```
src/
  main.ts                  entry point (bootstraps Game, shows an error if WebGL is missing)
  config.ts                every tuning constant: player, camera, physics, storage keys
  types.ts                 shared interfaces
  game/Game.ts             wires everything together: renderer, fixed-step loop, phases, checkpoints
  game/GameState.ts        phase / timer / best time / settings persistence
  input/Input.ts           keyboard, mouse look, Pointer Lock (edge-latched for the fixed step)
  player/PlayerPhysics.ts  swept AABB hull movement, step-up, depenetration
  player/PlayerController.ts  movement state machine (ground/air/slide/crouch/wall-run/vault/mantle)
  player/ParkourSystem.ts  wall-contact detection, vault and mantle planning and validation
  player/FirstPersonCamera.ts  bob, roll, FOV kick, landing dip (all scaled by Reduce motion)
  player/PlayerBody.ts     low-poly arms and legs drawn in a second pass (never clip into walls)
  world/CollisionWorld.ts  grid-accelerated AABB world
  world/Level.ts           the six sections, checkpoints, hint zones, finish gate
  world/GeometryBatch.ts   merges level boxes into a few draw calls
  world/Materials.ts       procedural canvas textures and shared materials
  world/Environment.ts     procedural sky, fog, sun, image-based light
  world/CityGenerator.ts   instanced background skyline (about 7 draw calls)
  world/Checkpoints.ts     checkpoint progress and hint lookup
  audio/AudioManager.ts    Web Audio: footsteps, jumps, slides, wind, wall-run, checkpoint, finish
  ui/HUD.ts, ui/Menu.ts    crosshair, timer, toasts, hints, main / pause / finish screens
tools/                     headless checks (see below)
```

Physics runs at a fixed 120 Hz with render interpolation. The camera and mouse look update every
frame so aiming is never delayed.

## Headless checks

These run in plain Node (no browser). They bundle the TypeScript with esbuild (shipped with Vite)
and drive the real physics and level code.

| Script | Covers |
| --- | --- |
| `npm run check:mechanics` | Run / sprint / jump heights, coyote time, jump buffer, slide, vault, mantle, wall-run, collision (no tunnelling), respawn reset |
| `npm run check:route` | A scripted bot plays the whole level: it must finish with 6/6 checkpoints, survive a timing-tolerance sweep, and every checkpoint spawn must be standable and finish-able |
| `npm run check:modules` | Materials, level stats, city constraints (draw calls, no overlaps), body poses (arms never cover the crosshair) |
| `npm run check:fuzz` | Random inputs over many simulated minutes; asserts no NaNs, no speed explosions, no wall/floor penetration, no hung vaults |

The bot completes the level in about 59 s, so a first-time player should land in the 60 to 120 s
range.

## Debug API

`window.game` exposes `debugStart()`, `debugTeleport(x, y, z, yaw)`,
`debugSimulate(seconds, input)` and `debugState()` for automated testing.

## Notes

- Requires a browser with WebGL2 and a pointer device. Fullscreen is not required.
- Audio starts on the first click (browser autoplay policy).
- All textures and sounds are generated at runtime, so there are no assets to download.
