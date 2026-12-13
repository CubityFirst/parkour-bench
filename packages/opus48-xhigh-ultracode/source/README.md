# ROOFTOP FLOW

A fast, fluid **first-person rooftop parkour** game for the browser, inspired by the
movement and visual language of *Mirror's Edge*. Sprint, jump, slide, wall-run,
vault and mantle across a bright, minimalist white-and-red city, chaining moves
without losing momentum, from the start rooftop to the red finish gate.

Built with **Three.js + TypeScript + Vite**. Custom fixed-timestep physics and
collision — no game engine, no external models, no backend.

![gameplay](.smoke/03-running.png)

---

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (default `http://localhost:5173`) and click **Start Run**.
Click the canvas to capture the mouse; press **Esc** to pause and release it.

Other scripts:

```bash
npm run build      # typecheck (tsc) + production bundle into dist/
npm run preview    # serve the production build
npm test           # headless physics / level validation (no browser needed)
```

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump / wall-jump (hold for a higher jump) |
| `Ctrl` / `C` | Slide |
| `E` | Vault / mantle |
| `R` | Restart at last checkpoint |
| `Esc` | Pause |

Vaulting and ledge mantles also trigger automatically when you carry speed into a
low obstacle or come up just short of an edge.

## The level

One continuous route (≈60–120 s for a good run) across six sections, each with a
checkpoint. Fall off and you respawn at the last checkpoint; cross the red finish
gate to complete it. Your best time is saved locally.

1. **Tutorial** — run, sprint, jump, vault a red box, slide under a red bar.
2. **Rooftop Jumps** — sprint-jump between buildings; red chevrons mark the line.
3. **Slide** — slide under a gauntlet of low red ducts, keeping momentum.
4. **Wall Run** — a gap too wide to jump; run along the long red wall to cross it.
5. **Combination** — sprint, vault, slide and wall-run chained together.
6. **Final Sprint** — a quick sequence of jumps to the red finish gate.

**Runner vision:** red marks important traversal objects — vault boxes, slide
bars, wall-run walls, chevrons and the finish — so the route stays readable.

## Architecture

The code is split so that the **simulation is completely free of the DOM and the
renderer**, which makes it deterministic and testable in Node.

```
src/
  main.ts                     bootstrap
  game/
    constants.ts              all movement/level tuning (shared with tests)
    Game.ts                   renderer, fixed-timestep loop, pointer lock, wiring
    GameState.ts              menu / playing / paused / finished + run timer
  player/
    PlayerPhysics.ts          the movement state machine (pure)
    ParkourSystem.ts          wall / vault / ledge detection (pure)
    movement.ts               Quake-style accelerate / friction (pure)
    PlayerState.ts            player + input + event data (pure)
    PlayerController.ts       owns state + physics + render interpolation
    FirstPersonCamera.ts      mouse look + bob / FOV / roll / tilt / dip
    PlayerBody.ts             subtle first-person arms
    Input.ts                  keyboard, buffered one-shot presses
  world/
    CollisionWorld.ts         swept AABB collide-and-slide + queries (pure)
    Level.ts                  the hand-authored course as data (pure)
    Checkpoints.ts            checkpoint / fall / finish triggers (pure)
    Materials.ts              shared materials + procedural textures
    Environment.ts            sky, sun, hemisphere fill, haze, reflection map
    WorldView.ts              all playable-course meshes + decoration
    CityGenerator.ts          instanced background skyline
  ui/
    HUD.ts                    crosshair, timer, speed, hints, toast, fade
    Menu.ts                   menus, settings, finish screen, persistence
  audio/
    AudioManager.ts           procedural Web Audio SFX (no assets)
  styles/main.css             UI styling
```

### Movement feel

Movement integrates at a fixed **120 Hz** independent of frame rate, with render
interpolation for smoothness. Horizontal motion uses a Quake-style
accelerate/friction model, so momentum is preserved while chaining moves. Includes
variable jump height, coyote time, jump buffering, air control, a momentum-boosted
slide, time-limited wall-running (anti-exploit cooldown), vaulting and automatic
ledge recovery. Collision is swept, axis-separated AABB resolution with
substepping, so fast movement never tunnels through geometry.

## Testing

Per the project's testing constraint, correctness is proven **headlessly** — no
desktop focus, no real mouse/keyboard capture.

`npm test` drives the real physics, collision and level data in Node:

- **Reachability** — every plain-jump gap is checked against the actual movement
  constants; wall-run voids are checked against the wall-run time budget.
- **Collision sanity** — resting on roofs, no high-speed tunneling, standing is
  blocked by low bars while sliding fits under them, jump apex matches the model.
- **Full-course autopilot** — an AI runner completes the entire level end-to-end
  using sprint / jump / slide / wall-run / mantle, confirming the course is
  beatable with zero respawns.

A render smoke test lives in `.smoke/` (optional, needs a local Chrome): it loads
the production build in headless Chrome with pointer lock simulated *before*
navigation and fullscreen/keyboard-lock neutralised, then asserts the scene builds
and runs with no console or page errors. Run it with:

```bash
cd .smoke && npm install
# in another terminal: npm run preview -- --port 5193 --strictPort
node smoke.mjs http://127.0.0.1:5193/ .
```

## Performance

Shared geometries/materials, an instanced background city (a few draw calls for
hundreds of buildings), a single generated reflection map for glass, capped pixel
ratio and a 2048 shadow map keep it light and targeting 60 FPS on a modern laptop.
