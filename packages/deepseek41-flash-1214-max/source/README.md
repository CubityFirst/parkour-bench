# ROOFTOP FLOW

A bright, momentum-driven **first-person rooftop parkour game** for the desktop browser, built with **Three.js, TypeScript and Vite**.

Sprint across sunlit white rooftops high above a glass-and-steel city, slide under red ventilation ducts, vault barriers, run along red steel walls and launch yourself across gaps that a normal jump cannot clear. The course has six authored sections, four ordered checkpoints and a bold red finish arch.

Everything is generated in code: geometry, procedural canvas textures, the surrounding skyline and sky, material libraries, UI and Web Audio sound effects. No external models, textures, audio files, APIs or paid assets are used.

---

## Quick start

Requirements: Node.js 20.19+ (or 22.12+) and a modern desktop browser with WebGL 2 (Chrome, Edge, Firefox).

```bash
npm install
npm run dev
```

Open the printed URL (default **http://127.0.0.1:5173/**), click **Start Game**, and your mouse is captured.

```bash
npm run build      # type-check + production bundle into dist/
npm run preview    # serve the production build locally
npm run typecheck  # TypeScript only
```

> **Slide key tip:** both **C** and **Ctrl** are fully supported. Browsers reserve `Ctrl+W` to close a tab and pages cannot block that shortcut, so **C** is the safest key to use while holding **W**. Hints and the controls sheet recommend C first.

If mouse capture is ever lost or blocked (for example immediately after pressing Esc), click the game view to recapture it. Keyboard controls continue to work regardless.

---

## Controls

| Key | Action |
|---|---|
| **W A S D** | Move |
| **Mouse** | Look around (pointer lock) |
| **Shift** | Sprint |
| **Space** | Jump — hold for full height, tap for a lower hop; press while wall-running to leap off the wall |
| **C / Ctrl** | Slide — lowers collision height and camera; **Space** jumps out, **E** vaults out when there is headroom |
| **E** | Vault low red obstacles (barriers, AC units, skylight); buffered for a moment and works out of a slide |
| **R** | Restart from the latest checkpoint immediately |
| **Esc** | Pause / unlock the mouse (also resumes when paused) |
| **Automatic** | Ledge recovery: reach a rooftop edge just below the lip while moving toward it to mantle up |
| **Automatic** | Checkpoints activate in order when you pass through their glowing gate |

On the main menu and pause menu:

- **Mouse Sensitivity** — 0.3× to 2.5×, applied live and saved.
- **Camera Motion** — `Full` or `Reduced`. Reduced mode greatly dials back head bob, strafe roll, wall-run lean, landing/vault recoil and the speed-FOV boost.
- Settings and your best run are stored locally (`rooftop-flow-settings-v1`, `rooftop-flow-best-v1`).

---

## The route

The course travels along `-Z` for roughly 270 m, always in view of the red finish arch.

| Section | Name | What happens |
|---|---|---|
| **01** | **FIRST STEPS** | Large start roof. Sprint, slide beneath a low red duct, vault (or jump) a red barrier, then clear a short 3 m gap. |
| **02** | **SKYLINE JUMPS** | Four roofs separated by 4.4–5.0 m gaps with small height and lateral shifts. Red edge strips and chevrons mark every take-off. **Checkpoint 1** on the fourth roof. |
| **03** | **LOW PROFILE** | A long rooftop threaded with three low overhead red ducts (1.12 m clearance). Chain slides to carry speed through them. **Checkpoint 2** on the launch roof that follows. |
| **04** | **VERTICAL** | A 14.5 m gap that no normal jump can cross. Sprint down the right edge and jump beside the long red wall; wall-run its length and land on the next roof. **Checkpoint 3**. |
| **05** | **FLOW STATE** | Sprint → vault a red barrier → jump to a narrow roof → jump onto the left red wall and wall-run an 11 m gap → land and slide under one more low duct. **Checkpoint 4**. |
| **06** | **FINAL SPRINT** | Three roofs with 4.2–4.5 m gaps, straight into the final roof and the red **FINISH** arch. |

Falling below the rooftops, or pressing **R**, plays a quick white-out and resets you at the latest checkpoint with zero velocity and a clean movement state. The timer keeps running through respawns.

### Route readability (Runner Vision)

- Thin red stripes line every jump-facing roof edge.
- Red floor chevrons trace jump lanes, wall-run approaches and slide lines.
- Overhead ducts are bright red with flanged panels and printed `SLIDE UNDER · 1.1 M CLEARANCE` plates.
- Vault obstacles carry white `VAULT [E]` lettering and red paint.
- Wall-run walls are red steel panels covered in crisp white directional chevrons.
- Checkpoint gates combine a red floor ring, floating octahedron/ring marker, soft light column and `CHECKPOINT 01` label.
- Dark pylon signboards announce every section; rectangular floor labels (`SPRINT`, `SLIDE`, `VAULT`, `WALL RUN`, `FINAL SPRINT`, `FINISH`) reinforce the controls where they are first needed.
- The finish arch has a checkered finish line, printed `FINISH` banner, red light columns and a floating diamond that can be seen from several roofs away.

---

## Game systems

### Movement & physics

- **Fixed 120 Hz simulation** (`FIXED_DT = 1/120`) decoupled from rendering, with an accumulator and a max of 8 steps per frame.
- **Collision**: lightweight AABB world of about 50 colliders; axis-separated resolution with sub-stepping so high-speed motion cannot tunnel through thin geometry.
- **Player capsule-as-AABB**: radius 0.35 m, standing height 1.8 m, slide height 0.9 m.
- **Running / sprinting**: 5.6 m/s walk, 10.8 m/s sprint, fast ground acceleration with momentum-friendly handling. Excess speed from slides, vaults and wall-runs is carried and gently bleeds off; running itself cannot generate new speed above sprint pace by zig-zagging.
- **Air control**: limited acceleration along the wish direction, so you can steer jumps without killing forward momentum.
- **Jump**: 8.6 m/s initial velocity, gravity 26 m/s² (≈1.4 m full apex, ≈6.9 m flat sprint jump).
  - **Variable height**: releasing Space while still rising cuts upward velocity once.
  - **Coyote time**: 0.12 s after walking off a ledge.
  - **Jump buffering**: 0.13 s before landing.
- **Sliding**: starts above 4 m/s, boosts speed slightly (capped at 12.4 m/s), decelerates at 4.2 m/s², lasts ≈0.85 s, steers laterally with A/D, hides the legs from the low camera, and automatically remains low under a ceiling until headroom is available. A steady crouch-crawl guarantees you never get stuck under a duct.
- **Wall running**: automatic when airborne, moving at least 4.2 m/s and alongside a red wall-run surface with sufficient tangent speed.
  - Right and left wall sides supported; works with the wall on either side.
  - Reduced gravity (2.4 m/s²), mild speed acceleration along the wall (up to 12.2 m/s), minimum carry speed of 8.8 m/s, maximum duration 1.9 s.
  - Camera leans toward the wall and eases slightly away so the route stays readable.
  - **Wall jump**: fresh Space press pushes 5 m/s away from the wall with a 7.4 m/s upward boost and keeps tangent momentum.
  - **Exploit guard**: after a wall-run ends or you wall-jump, that wall is marked exhausted until you touch a floor again; a short cooldown also prevents instant reattachment.
- **Vaulting**: scans 1.65 m ahead for a tagged low obstacle whose top is 0.45–1.32 m above the feet, builds a validated 3-phase arc, checks landing support and clearance, and preserves entry speed (minimum 5.2 m/s). Pressing E during a slide pops up and vaults when clear. Large walls are never vaultable.
- **Ledge recovery**: while airborne and moving toward a reachable top (0.12–1.32 m above the feet), a short scripted mantle smoothly pulls the player onto a roof edge, verifies the target is clear, and preserves most horizontal speed.

### First-person camera & body

- Pointer-lock mouse look with adjustable sensitivity (0.0021 rad/px per 1.0×).
- Smooth damped effects: speed-dependent FOV, slide eye-height blend (1.7 m → 0.68 m), subtle running head bob, strafe roll, take-off/landing recoil, vault and mantle pitch/roll/lift, wall-run lean.
- **Reduced motion** mode scales all of these effects down (and cuts the FOV boost to 30%).
- **Viewmodel arms**: stylized white sleeves, red cuffs and dark gloves peeking into the lower corners. They pump in opposite phase while sprinting, spread low in a slide, reach forward during a vault and pull up in a mantle. They are hidden on menus/finish.
- **World-space feet**: low-poly white/red shoes and lower legs follow the player and are visible when looking down during normal movement/jumps, without obstructing the view.

### Game flow & UI

- **Main menu**: live 3D flyover of the skyline, Start Game, Controls, sensitivity slider, Full/Reduced camera motion, best-run chip.
- **In-game HUD**: section/objective card, run timer, four checkpoint pips, minimal state-reactive crosshair, speed/move-state meter (`READY`, `RUN`, `SPRINT`, `AIRBORNE`, `SLIDE`, `WALL RUN`, `VAULT`, `MANTLE`), contextual tip pill, checkpoint toast, transient section intro card, respawn fade.
- **Pause menu**: Resume, Restart Checkpoint, Restart Run, Controls, live settings, Quit to Main Menu. Losing pointer lock (browser Esc) pauses automatically; the timer freezes.
- **Controls modal**: complete key reference with keycaps and a Runner Vision tip.
- **Finish screen**: **LEVEL COMPLETE**, completion time, locally saved best time (plus `NEW BEST` badge when improved), checkpoints, top speed, respawn count, Restart Run and Main Menu.
- Enter starts from the main menu / restarts from the finish screen when focus is not on a button or input.

### Audio (Web Audio API, fully synthesized)

Audio is created lazily on the first user gesture. No audio files are loaded.

- Footsteps (filtered noise + low thump, varying with speed)
- Jump, landing thud (scaled by impact), vault/mantle cloth-and-air swishes
- Sliding hiss loop, sprint wind loop, wall-run scrape loop
- Wall-jump whoosh, checkpoint chime, respawn whoosh
- Level-complete arpeggio with a warm chord and shimmer
- Short UI clicks

### Visuals & performance

- **Look**: white concrete rooftops with subtle panel seams and weather speckles; white ribbon-window facades; blue reflective glass towers; crisp red industrial accents; bright gradient sky dome with drifting cloud sprites, sun glow and exponential haze; warm directional sun with PCF soft shadows and hemisphere fill; ACES tone mapping with sRGB output.
- **Level assets**: all materials use canvas-generated textures (roof concrete, white/gray/glass facades, red painted steel, vented duct plates, wall-run chevron panels, floor stencils, signboards, finish banner, checkered line, cloud and sky maps).
- **Background city**: about a thousand non-playable background buildings generated from a seeded street grid, grouped into 9 instanced meshes (3 facade styles × 3 height tiers) plus instanced roof crowns and mechanical boxes, with five hand-built landmark towers (stepped blue glass spire, white terraced tower, far red beacon mast, twin glass slabs). Buildings never encroach on the playable corridor.
- **Draw-call discipline**: repeated level details (roof edge strips, duct ribs, railing posts, drainpipes/brackets, guidance chevrons) are batched into `InstancedMesh`es. Each playable building is 3 draw calls (facade body, fascia slab, roof plane). After optimization a frame renders in roughly **420–440 draw calls / ~46k triangles** including the shadow pass, at 43 textures.
- **Frame budget**: pixel ratio capped at 1.5, 2048² soft shadow map that follows the player (orthographic half-extent 48 m), instanced background with shadows disabled, shared geometries/materials, capped dynamic lights (hemisphere + 1 shadowed directional). `requestAnimationFrame` uses a clamped delta so tab switches never cause physics explosions.
- **No external requests**: everything is bundled locally.

---

## Project structure

```text
.
├─ index.html
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
├─ public/
│  └─ favicon.svg
├─ src/
│  ├─ main.ts                      entry point, WebGL failure fallback
│  ├─ styles/
│  │  └─ main.css                  HUD, menus, modal, finish screen, animations, responsive rules
│  ├─ game/
│  │  ├─ Game.ts                   orchestration, renderer, lights/sky, run flow, respawn, debug hooks
│  │  ├─ GameState.ts              types, settings/best-run persistence, formatting helpers
│  │  └─ Input.ts                  keyboard state, one-shot presses, pointer-lock mouse deltas
│  ├─ player/
│  │  ├─ PlayerController.ts       movement state machine: run, sprint, jump, slide, wall-run, vault, mantle
│  │  ├─ PlayerPhysics.ts          movement constants + substepped axis-separated AABB resolver
│  │  ├─ ParkourSystem.ts          wall probes, vault/mantle planning, arc evaluation
│  │  ├─ FirstPersonCamera.ts      FOV, bob, roll, recoil, slide height, wall-run lean, reduced motion
│  │  └─ PlayerBody.ts             procedural viewmodel arms + world-space shoes/legs
│  ├─ world/
│  │  ├─ LevelData.ts              unified route data: roofs, sections, checkpoints, hints, ducts, barriers, walls
│  │  ├─ Level.ts                  authored level geometry, props, markings, signs, finish arch, batching
│  │  ├─ CollisionWorld.ts         static AABB store, overlap/support queries, 2D slab raycasts
│  │  ├─ Checkpoints.ts            checkpoint gate visuals, trigger checks, pulse animation
│  │  ├─ CityGenerator.ts          instanced background metropolis, landmarks, sun direction, sky dome
│  │  └─ Materials.ts              procedural canvas textures + shared material library
│  ├─ ui/
│  │  ├─ HUD.ts                    minimal in-game HUD DOM controller
│  │  └─ Menu.ts                   main/pause/finish/controls UI and settings controls
│  └─ audio/
│     └─ AudioManager.ts           synthesized one-shots and continuous movement loops
└─ tests/
   ├─ harness.mjs                  isolated headless Chromium harness (simulated pointer lock)
   ├─ autopilot-core.mjs           self-contained route runner using real inputs + physics hooks
   ├─ e2e.mjs                      130-check end-to-end verification
   └─ tour.mjs                     optional screenshot tour of every section and menu
```

The `Game.ts` debug API (`window.__rooftopFlow`) exposes read-only state snapshots plus deterministic stepping/key/view helpers used by the automated tests. Normal controls do not depend on any test hook.

---

## Verification

### Build

```bash
npm run build
```

Runs `tsc --noEmit` (strict TypeScript, no unused locals/parameters) and produces the Vite production bundle in `dist/`.

### Automated headless tests

The tests use `playwright-core` with an installed Chrome or Edge in **headless** mode. They never take desktop focus and never inject real OS mouse or keyboard input.

Test isolation is installed **before navigation** via `context.addInitScript`:

- `Element.prototype.requestPointerLock` / `Document.prototype.exitPointerLock` and the `document.pointerLockElement` getter are replaced with a deterministic simulated pointer lock.
- `requestFullscreen` / `exitFullscreen` are disabled.
- `navigator.keyboard.lock()` is disabled.
- Keyboard/mouse interaction uses synthetic DOM `KeyboardEvent` / `MouseEvent` objects dispatched inside the headless page; buttons are clicked in the headless page only.

Run the dev server first, then in another terminal:

```bash
npm run dev
npm run test:e2e    # 130 assertions: UI, settings, input, movement, respawn, finish, full run
npm run test:tour   # optional: renders a screenshot tour into tests/artifacts/
```

- `CHROME_PATH` can point at a specific Chromium executable; otherwise the harness tries installed Chrome and Edge channels.
- `GAME_URL` defaults to `http://127.0.0.1:5173/`.

What `test:e2e` covers:

1. Main menu, controls modal, live sensitivity/motion settings, `localStorage` persistence across reload.
2. Start button, simulated pointer-lock capture, HUD state, real DOM key events driving movement, mouse-look deltas, sprint/slide, duct traversal, collision-height and camera changes, slide jump-out.
3. Variable jump height (tap 0.56 m vs hold 1.39 m apex), coyote time, jump buffering, wall-run attach, wall-jump velocity and momentum preservation, ledge mantle.
4. Pause via Escape, timer freeze, pointer-lock-loss auto-pause, controls modal Escape handling, pause-menu settings sync, Resume and recapture.
5. Checkpoint activation order and HUD/toast feedback, fall respawn (position, velocity, fall count, fade), manual **R** respawn, pause Restart Checkpoint vs Restart Run.
6. A complete scripted autopilot run (actual movement constants, collisions and inputs) through all six sections and 14 jumps: completes in roughly 25–26 s clean, activates all 4 checkpoints, uses slides, vaults and both wall-runs with 0 falls, then verifies the **LEVEL COMPLETE** screen, `NEW BEST`, stats, local best-time storage and pointer-lock release.
7. Restart from finish, a slower second run that must not overwrite the best time or show `NEW BEST`, return to menu, best-time persistence across reload, quit from pause.
8. Zero console/page errors.

### Level feasibility notes

The authored jumps leave healthy margins against the implementation values:

- Flat sprint jump range ≈ 7.14 m (≈ 7.8 m when landing 0.6 m lower, ≈ 6.6 m when landing 0.4 m higher). Authored gaps are 2.8–5.0 m, all reachable at sprint pace with lateral steering, and the very first gap is easy even without full sprint.
- Normal jumps can travel at most ~8 m with a 0.8 m drop; the wall-run gaps are **14.5 m** and **11.0 m**, so wall-running is mandatory.
- Both wall-run walls are longer than the gap, start slightly before the take-off edge, and finish above the landing roof with enough roof run-out to absorb the landing at carry speed.
- Every slide duct has 1.12 m clearance against a 0.9 m slide collider (and 0.18 m standing clearance fails), and each roof leaves 2.5–3 m before the duct plus several metres of run-out afterwards.

---

## Originality / asset notes

- Level name, geometry, layouts, icons, signs and text are original and written for this project.
- Typography uses system fonts (`Arial Black` / heavy sans stack and `Segoe UI`/system UI) so there are no font downloads.
- Visual direction (white and red rooftops, blue glass city, red traversal accents, bright hazy sunlight) is inspired by the first-person parkour genre; no assets, names, logos, levels or characters from existing games are used.
