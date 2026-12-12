# ROOFTOP FLOW

A first-person parkour runner in the browser, built with **Three.js + TypeScript + Vite**.
One continuous rooftop course, six sections, a timer and a best time. Mirror's Edge in spirit:
white concrete, hard blue sky, and a single red colour that always means *go this way*.

![Menu](docs/menu.png)

---

## Running it

Requires Node 18+.

```bash
npm install
npm run dev        # http://localhost:5193
```

Other scripts:

```bash
npm run build      # type-check, then build to dist/
npm run preview    # serve the production build
npm run typecheck  # tsc --noEmit only
```

The build is fully static — `dist/` can be dropped on any file host (`base` is `./`, so it
works from a subdirectory too).

---

## Controls

| Action | Key |
| --- | --- |
| Move | `W` `A` `S` `D` |
| Sprint | `Shift` (hold) |
| Jump | `Space` (hold longer to jump higher) |
| Slide | `Ctrl` while sprinting |
| Crouch | hold `Ctrl` (ducks under a gate even at walking pace) |
| Vault | automatic into low obstacles, or `E` |
| Wall run | sprint along a marked wall and jump into it |
| Mantle | runs automatically when you grab a ledge |
| Restart at last checkpoint | `R` |
| Pause | `Esc` |

Click **START RUN** to lock the pointer. `Esc` releases it and pauses.

### The moves

- **Momentum is the whole game.** Ground acceleration beats ground friction, so you keep what
  you build. Landing badly scrubs speed; landing flat and moving does not.
- **Slide** (`Ctrl` at speed) gives a one-off boost relative to your current speed, drops you to
  0.95 m tall for the red gates, and can be steered. It cannot be spammed — it needs a fresh
  key press and a short cooldown. Keep `Ctrl` held after the slide ends and you stay crouched,
  so a gate is never a dead end even if you arrive at it too slowly to slide.
- **Wall run** engages when you are fast enough, next to a wall marked with a red stripe, and
  off the ground. Gravity is heavily reduced for ~1.5 s and then fades back in, so a wall is a
  bridge, not a ladder. Jumping off throws you up, out and forward.
- **Vault** triggers on waist-high obstacles when you are running at them; it carries you past
  the far face rather than onto the top.
- **Mantle** catches ledges roughly 0.6–1.65 m above you — the jump you *almost* made.

### Settings

The main menu's **Settings** page has mouse sensitivity, field of view, a **camera motion**
slider (set it to 0 for no head bob, roll, lean or landing dip), bloom, shadows, audio and
first-person hands. Settings and the best time persist in `localStorage`.

---

## The course

Roughly 60–120 s depending on how clean the run is — a scripted bot that never hesitates and
never misses a gap gets round in about 39 s, so that is the floor rather than the expectation. Seven checkpoints; falling off respawns you
at the last one with the clock still running.

1. **Warm up** — walk, sprint, jump, one vault, one slide gate.
2. **Rooftop jumps** — four gaps of increasing length across descending roofs.
3. **Duct run** (sliding challenge) — three low gates in a row that must be taken at sprint speed.
4. **Wall run** — a glass tower wall on your right, with a landing roof past it.
5. **Parkour combination** — vault, slide, a narrow bridge, then a second wall run on your left.
6. **Final sprint** — five quick gaps with an obstacle on each, into the finish arch.

Red paint, chevrons and gates are the route. If something is red, you are meant to touch it or
pass through it; the red wall stripes are the runnable walls.

---

## How it is put together

```
src/
  main.ts                    boot + WebGL fallback message
  core/Util.ts               clamp / lerp / frame-rate-independent damp / rng / time format
  game/
    Game.ts                  renderer, scene, lights, post-processing, fixed-step loop, triggers
    GameState.ts             phase machine + run timer
    Input.ts                 keyboard/mouse edge detection
  player/
    PlayerState.ts           all tuning constants (TUNE) + the player's mutable state
    PlayerPhysics.ts         swept AABB movement, step-up, wall/vault/ledge probes
    ParkourSystem.ts         the mode machine: ground / air / slide / wallrun / vault / mantle
    PlayerController.ts      owns the above, splits fixed-step simulation from render-rate view
    FirstPersonCamera.ts     look, head bob, roll, lean, speed FOV, landing dip, shake
    PlayerBody.ts            view-model arms + world-space legs
  world/
    Level.ts                 the whole course: geometry, collision, checkpoints, hints, zones
    WorldBuilder.ts          shared-geometry helpers (buildings, parapets, ducts, gates, paint)
    CollisionWorld.ts        AABB store with a uniform XZ spatial hash
    Materials.ts             procedural canvas textures + a shared material cache
    Sky.ts                   gradient/sun/cloud sky dome + PMREM environment map
    CityGenerator.ts         instanced background skyline
    Checkpoints.ts           checkpoint gates and their trigger volumes
  ui/HUD.ts, ui/Menu.ts      HUD elements; menu, settings, pause and finish screens
  audio/AudioManager.ts      Web Audio synthesis — no audio files
  styles/main.css
```

### Simulation

Physics runs at a **fixed 120 Hz** in an accumulator loop, completely decoupled from the render
rate, so the feel is identical at 30, 60 or 144 fps. Input edges (jump, crouch, vault) are
latched in `PlayerController` so a press is never lost on a frame that happens to run zero
simulation steps.

Collision is AABB-only against a spatial hash, resolved per axis (Y, then X, then Z) with an
automatic step-up of up to 0.56 m — that is what stops roof lips from turning into mantles.
Because the time step is fixed and small, nothing tunnels.

### Rendering

- One `WebGLRenderer` with ACES filmic tone mapping and an MSAA render target, so bloom and
  anti-aliasing coexist.
- A custom sky-dome shader (gradient + sun disc + a planar-projected cloud layer), baked once
  through `PMREMGenerator` to light the glass.
- Materials are cached and shared by kind and texture repeat; the background city is three
  `InstancedMesh` draw calls.
- Light dynamic resolution scaling kicks in only if the average frame time stays bad, and
  recovers on its own.

### Audio

Everything is synthesised at runtime from one shared noise buffer plus oscillators: footsteps
that change with surface speed, jump and landing thumps, a slide hiss, a wind bed that follows
your speed, checkpoint and finish tones. Audio starts on the first click, as browsers require.

---

## Notes

Tested in Chromium. The game needs WebGL 2; if it is unavailable you get a message instead of a
blank page.
