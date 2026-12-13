# ROOFTOP FLOW

A first-person rooftop parkour time trial for the browser — sprint, slide, vault, wall-run
and mantle your way across a bright white city skyline and beat your own best time.

Built with **Three.js + TypeScript + Vite**. No external assets: every mesh, texture, sound
and the sky itself is generated procedurally at start-up.

![white rooftops, blue sky, red route markers](reference/ref-2-rooftop.png)

---

## Run it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (defaults to <http://localhost:5190>). Click **START** and
the game grabs the pointer.

Production build:

```bash
npm run build     # typechecks, then bundles to dist/
npm run preview
```

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump — hold for a higher jump |
| `Ctrl` / `C` | Slide (while running) |
| `E` | Vault |
| `R` | Restart from the last checkpoint |
| `Esc` | Pause / release the mouse |

Wall running and mantling are automatic: jump towards a wall while moving fast and lean into
it, or jump at a ledge that is just above head height.

**Runner vision:** anything painted red is something you are meant to touch — vault boxes,
slide ducts, the wall-run face, take-off edges, checkpoint pylons and the finish gate.
Everything else is scenery.

## The level

Six sections, roughly 60–120 seconds for a clean run:

1. **Tutorial roof** — running, sprinting, one vault, one gap, one slide.
2. **Rooftop jumps** — four roofs at different heights, gaps up to 6 m.
3. **Slide gauntlet** — a row of low ventilation ducts; keep your momentum.
4. **Wall run** — an 11.5 m gap you cannot jump. Use the red wall.
5. **Combination** — vault, wall run, slide and mantle chained together.
6. **Final sprint** — a narrow bridge, two quick gaps, and the finish gate.

Checkpoints activate as you run between the red pylons. Falling respawns you at the last one
and does not reset the clock.

## Architecture

```
src/
  core/        Constants.ts  MathUtils.ts  Vec3.ts  Input.ts
  game/        Game.ts  GameState.ts
  player/      PlayerState.ts  PlayerController.ts  PlayerPhysics.ts
               ParkourSystem.ts  FirstPersonCamera.ts  ViewModel.ts
  world/       CollisionWorld.ts  Materials.ts  Environment.ts
               CityGenerator.ts  Level.ts  Checkpoints.ts
  ui/          HUD.ts  Menu.ts
  audio/       AudioManager.ts
  styles/      main.css
  main.ts
```

`docs/ARCHITECTURE.md` documents the module contract in full.

Design notes:

- **Physics runs on a fixed 120 Hz timestep** and is completely independent of the render
  rate; rendering interpolates between the previous and current physics state, so the camera
  is smooth whether you are at 30 fps or 240 fps.
- **Collision is an axis-aligned box world** behind a uniform spatial hash. Movement is swept
  in sub-steps smaller than the player's radius, so even a 20 m/s wall-jump cannot tunnel.
  Small lips are stepped over automatically.
- **Physics and collision never import Three.js** (`Vec3`, not `THREE.Vector3`), which is what
  lets the whole movement system run head-less in the test suite.
- **Every tunable lives in `src/core/Constants.ts`**, including the derivation of how far a
  sprint jump actually reaches — the level geometry is designed against those numbers.

## Tests

```bash
npm run typecheck      # tsc --noEmit, strict
npm run test:physics   # head-less movement probe: jump range, slide, vault, mantle, wall run
npm run test:route     # head-less autopilot plays the real level through the real physics
npm test               # the three above
npm run build          # must succeed before the browser test
npm run test:browser   # head-less Chrome smoke test over the DevTools Protocol
```

`tests/route-sim.mjs` is the one that matters most: it builds the shipped `Level.ts` in node
(no browser, no WebGL) and runs an autopilot through it with the real `PlayerController` at
the real 120 Hz timestep, section by section and then end to end. It is also a geometry
inspector — `node tests/route-sim.mjs --colliders 205 236` dumps every collider in a slice
of the route, which is how the wall-run catwalk below got sized.

Measured on the shipped build:

```
time to top speed      0.150 s  (10.00 m/s)
flat sprint jump       7.083 m  (1.567 m apex, 0.708 s of air)
slide distance        16.986 m  (10.0 -> 12.97 -> 6.82 m/s over 1.717 s)
slide-jump distance    8.953 m
autopilot full run    46.9 s, 1 respawn
```

The 46.9 s autopilot run is close to a theoretical optimum — the bot sprints the entire
route, never hesitates and takes every jump on the last frame before the lip. A human clean
run lands around 60–90 s, and a first completion rather longer. The brief's 60–120 s target
is met for real play but not by the optimal line, which is worth knowing.

`tests/shot.mjs` renders the game from scripted vantage points
(`node tests/shot.mjs --menu --view wallrun,finish`) and is how the lighting was tuned
against `reference/`.

The browser suite is dependency-free: it serves `dist/` from a small node http server and
drives `chrome --headless=new` over CDP using node's built-in WebSocket. It never takes
desktop focus and never generates real mouse or keyboard input — keys arrive as synthetic DOM
events, pointer lock is simulated by a script injected before navigation, and fullscreen and
the Keyboard Lock API are stubbed out. Screenshots land in `tests/screenshots/`.

## Performance

Shared geometries and materials throughout, the whole background city in a handful of
`InstancedMesh` draws, a single shadow-casting light with its frustum re-centred on the
player each frame, pixel ratio capped at 2, and no post-processing. On a modern laptop GPU
this holds 60 fps comfortably; the quality toggle in the menu drops the shadow map if needed.

## Credits

Original level, art direction and code. Inspired by the first-person parkour genre; no
copyrighted assets or level layouts are used. The two images in `reference/` are mood
references only and are not shipped in the build.
