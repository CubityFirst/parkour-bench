# ROOFTOP FLOW

A first-person rooftop parkour game for the browser, inspired by the movement and
look of *Mirror's Edge* but with an original city, level and art direction.

Sprint across white rooftops above a blue-hazed skyline, slide under vent ducts,
vault crates, wall-run across gaps that are impossible to jump, and hit the red
finish gate.

```
npm install
npm run dev
```

Then open the printed URL (default <http://localhost:5173>) and click **START GAME**.
Mouse look activates when the browser grants pointer lock; the game runs either way.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump (hold for height) |
| `Ctrl` / `C` | Slide |
| `E` | Vault / mantle |
| `R` | Restart from the last checkpoint |
| `Esc` | Pause (also releases the mouse) |

Jumping while airborne next to a red-striped wall starts a wall run; press
`Space` again to kick off the wall. You can also just jump into a wall run — the
level's red panels are always at the right height.

## The run

One continuous route, ~305 m of rooftop, split into six readable sections:

1. **Movement tutorial** — wide start roof with a sprint lane, a red vault crate,
   a slide-under duct and a short drop.
2. **Skyline jumps** — four rooftops separated by 4–6 m gaps.
3. **Vent tunnels** — a long roof with four full-width ducts; sliding is the only
   way through.
4. **High wall** — a 16 m gap with a red wall-run panel on the right. A normal
   sprint jump cannot cross it.
5. **Combination** — vault crate, slide duct then a 16 m left-hand wall run.
6. **Final sprint** — five quick rooftop jumps and the red finish gate.

Checkpoints sit at the start of every section; falling respawns you on the last
one you touched, velocity and movement state reset.

## Project layout

```
src/
  main.ts                    bootstrap
  game/Game.ts               renderer, loop, state machine, triggers
  game/GameState.ts          state enum, settings + best time persistence
  input/InputManager.ts      keyboard, pointer lock, smoothed mouse look
  player/PlayerController.ts movement state machine (sprint, slide, wall run, vault)
  player/PlayerPhysics.ts    tuning constants, swept AABB integration, friction
  player/ParkourSystem.ts    wall / vault / ledge probes
  player/FirstPersonCamera.ts camera effects (FOV, bob, roll, landing dip)
  player/PlayerBody.ts       low-poly first-person arms and sneakers
  world/Level.ts             the six sections, props, decals, checkpoints, finish
  world/CityGenerator.ts     instanced background city + procedural sky shader
  world/CollisionWorld.ts    AABB collision storage, sweeps, raycasts
  world/Checkpoints.ts       checkpoint progression
  ui/HUD.ts                  timer, progress, speed, hints, toasts
  ui/Menu.ts                 main menu, pause, finish screens, settings
  audio/AudioManager.ts      Web Audio footsteps, wind, slides, chimes
  styles/main.css            all UI styling
```

## How the movement works

* Fixed 120 Hz simulation step, decoupled from rendering.
* Velocity is integrated in axis-separated sweeps with substeps capped at 14 cm,
  so an 11 m/s sprint cannot tunnel through a roof or a wall.
* Sprint (11 m/s) → a flat jump clears ~8.4 m; that number is what the 4–6 m
  gaps and the 16 m wall-run gaps are designed around.
* Ground acceleration is high (85 m/s²) with a friction fall-off, so momentum is
  preserved but direction changes stay responsive.
* Slide keeps momentum with a small boost, lowers the collision box to 0.95 m and
  gradually slows; it can only stand up when there is headroom.
* Wall runs last up to 1.55 s at 11.2 m/s with strongly reduced gravity, then
  fade out; the same wall is blocked for 0.7 s afterwards to prevent exploits.
* Coyote time (0.13 s) and jump buffering (0.15 s) make edge jumps forgiving.
* Vaults and ledges are found with forward rays and validated against free space
  before the scripted arc starts, so you never vault into geometry.

## Tests

```bash
npm test           # headless gameplay simulation (no browser)
npm run test:browser  # isolated headless Chromium smoke test
npm run typecheck
npm run build
```

`npm test` runs the real level collision world and the real controller in Node and
verifies that every gap on the route can be cleared with the implemented movement
values, that wall-run gaps cannot be crossed without the wall, that sliding fits
under the ducts, that the player cannot tunnel through walls or roofs, and that
checkpoints sit on solid ground.

`npm run test:browser` launches its own headless Chromium (never the desktop
browser), with fullscreen and keyboard lock disabled, and checks boot, start,
sprint, jump, pause, fall-respawn, finish and persistence.

`tests/visual.tour.mjs` (optional) walks the level and writes screenshots to
`tests/screens/`.

## Notes

* No external assets: geometry, decals, facade textures, sky, clouds, contact
  shadows and all sound effects are generated procedurally at runtime.
* Three.js with ACES tone mapping, PCF soft shadows, hemisphere fill and distance
  fog; the sun's shadow frustum follows the runner so the map stays sharp.
* `localStorage` holds the best time and the sensitivity / camera-motion / volume
  settings; nothing else leaves the page.
