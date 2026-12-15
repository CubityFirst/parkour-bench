# ROOFTOP FLOW

A first-person rooftop parkour run in the browser — sprint, jump, slide, vault, wall-run and
zipline across a bright white city of glass towers and red guide marks, against the clock.

Built with **Three.js + TypeScript + Vite**. Everything — geometry, textures, sky, sound — is
generated procedurally at startup; there are no downloaded assets, no backend and no game engine.
The level ("Meridian Heights"), city and art are original.

## Quick start

Requires **Node.js 20.19+ or 22.12+** (Vite 8).

```bash
npm install
npm run dev
```

Open the printed local URL (default `http://localhost:5173`) in desktop Chrome, Edge or Firefox,
click **Start Game**, and the mouse is captured for looking around.

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Type-checks (`tsc --noEmit`) and builds a static bundle into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run typecheck` | Type-check only |

The build uses relative paths (`base: './'`), so `dist/` can be hosted from any folder.

## Controls

| Key | Action |
|---|---|
| **W A S D** (or arrow keys) | Move |
| **Mouse** | Look |
| **Shift** | Sprint (hold) |
| **Space** | Jump — hold for a higher jump; jump off walls and let go of ziplines |
| **C** or **Ctrl** | Slide while running (crouch when slow) |
| **E** | Vault over low obstacles / climb ledges / grab a zipline from below |
| **R** | Restart from the last checkpoint (before the first one: restart the run with a fresh clock) |
| **Esc** | Pause and release the mouse |

On the finish screen, **R** or **Enter** starts the next attempt. If the browser refuses to
capture the mouse, a *click to continue* prompt appears; **Esc** there opens the pause menu.

Tip: **C** is the safer slide key — in a normal browser window **Ctrl+W** closes the tab. A run in
progress asks before the page closes, **Tab** and the page-zoom shortcuts (**Ctrl** with the
mouse wheel, **-**, **+** or **0**) are captured while you play, and the *Fullscreen +
keyboard lock* option (Settings) lets Chromium browsers capture browser shortcuts during a run.

## How to play

Reach the red finish gate as fast as you can. Red marks the way: red pipes, ducts and hurdles are
things to jump, slide under or vault; red walls can be wall-run; red copings mark ledges to climb;
red stripes mark take-off points.

The level has six sections and six checkpoints, one at the start of every section after the
warm-up and one before the zipline (≈ 57 s on a clean line, 1–2 minutes on a first run):

1. **Warm-up** — a large start roof that teaches running, sprinting, jumping, vaulting and sliding,
   ending with a short gap.
2. **Rooftop Jumps** — sprint-jumps across gaps, a drop, a climb onto a higher roof and a narrow beam.
3. **Ductwork** — a roof full of low red ducts: slide under them without losing speed.
4. **Wall Run** — a 12 m gap that no jump can clear; follow the red line along the glass tower,
   jump at the edge and keep holding **W** to wall-run across.
5. **Flow Line** — vault, jump, wall-run, slide and climb in one combination.
6. **Final Sprint** — stepping-stone roofs, a 100 m zipline across a plaza (hold on: it drops you
   off at the far roof), then a slide, a hurdle and two jumps to the gate.

Falling respawns you at the last checkpoint. Your best time and checkpoint splits are saved in
the browser (localStorage).

## Movement details

- Fixed **120 Hz** physics with render interpolation — identical behaviour at any frame rate.
- Momentum model: acceleration and friction on the ground, sprint wind-up, gentle bleed-off of
  extra speed, limited air control (it never pushes you past your take-off speed; slow hops can
  be steered up to 3.6 m/s).
- **Jump:** variable height (release early for a short hop), coyote time, jump buffering,
  heavier landings slow you down briefly. Low lips caught slightly late in a jump (up to 0.45 m
  above your feet) are stepped onto without losing speed. Take-off and landing get a small camera
  dip and nod that scale with the impact and the camera-motion setting.
- **Slide:** speed boost (with cooldown), lower camera and collider, friction, steering, slides
  under ducts, jump out of a slide, stands up only when there is headroom.
- **Wall-run:** on tall walls while airborne and fast; reduced gravity, camera bank, time limit,
  one run per wall plane per jump (no infinite wall-running), wall jump with Space. Red run walls
  catch you from a little further away so the approach is forgiving, and a Space press within
  half a second of leaving the roof (or 0.2 s of catching the wall) counts as your take-off jump
  instead of pushing you off.
- **Vault (E):** validated against the obstacle's size, the free space behind it and anything
  else along the exact path the move plays (a parapet on a deck's edge is vaulted over, never
  passed through); carries your running speed over the obstacle, even when E comes late (the
  rise then cuts briefly through the obstacle's top edge, below the camera); brief camera dip.
- **Ledge recovery:** jump at a ledge while holding **W** (or press **E**) to mantle up, keeping
  about three quarters of your approach speed; the climb is checked along the path it plays, so
  apart from brushing the ledge's own edge on the way up you never clip through geometry.
- **Zipline:** jump into the red cable (or press **E** under it) to grab it and ride it down,
  picking up speed; it drops you off at the end. **Space** lets go with a small hop (a plain drop
  in the last few metres), and that is final until you land.

Collision is a custom swept-AABB world with a spatial hash: per-axis sweeps (no tunnelling at
any speed), step-up for small lips, ceiling checks, and penetration recovery.

## Settings

Mouse sensitivity, invert Y, field of view, **camera motion** (full / reduced — reduces head bob,
roll, landing dips and FOV kick, and calms the HUD's speed streaks and vignette), volume,
graphics quality (low / medium / high), **bloom** (off by default), control hints and
fullscreen + keyboard lock. Sensitivity and camera motion are also on the main menu. Settings
persist in localStorage.

Graphics quality scales texture resolution, shadow map size and softness, pixel ratio and
background city density; every preset is anti-aliased with multisampling. Until you save
settings, the first-run preset follows your GPU (integrated, mobile and software renderers start
on Medium, others on High). Bloom is a separate opt-in: a subtle glow on the sun and bright
glints, with its own HDR chain and SMAA.

If frames stay slow during a run, the renderer adapts on its own: it pauses bloom for the
session, lowers the render resolution to 85 % and then 75 %, halves the sun's shadow map, and
finally goes down to 60 % resolution. Resolution comes back when frames are fast again. It
ignores occasional hitches. If lowering quality brings no gain (the limit is then a frame-rate
cap or the CPU rather than the GPU), it restores the previous levels and stops adapting until the
canvas grows by more than 10 % in pixels past the size it gave up on (say, from a window to
fullscreen) or you change the quality preset or bloom. If the restored levels measure clearly
slower than before, the scene got heavier during the test, so it measures once more first.

## Project structure

```
src/
  main.ts                    boot, WebGL check, loading message
  game/
    Game.ts                  renderer, scene, game loop, phases, glue between modules
    AdaptiveQuality.ts       frame-time controller for resolution / shadow / bloom levels
    GameState.ts             run state, best time persistence
    Input.ts                 keyboard + pointer lock + mouse
    Settings.ts              persisted player settings
    RouteBot.ts              scripted route runner used by tests / debug autopilot
  player/
    PlayerController.ts      movement state machine (ground, air, slide, wall-run, vault, mantle, zipline)
    PlayerPhysics.ts         tuning values, kinematic body, collide-and-slide
    ParkourSystem.ts         wall / ledge / vault detection, scripted traversal paths, ziplines
    FirstPersonCamera.ts     mouse look, head bob, roll, FOV, landing dip, eye height
    PlayerBody.ts            first-person arms, legs and shadow body
  world/
    LevelData.ts             the level as pure data (blocks, checkpoints, hints, sections)
    Level.ts                 merges level blocks into a few meshes + builds the collision world
    CollisionWorld.ts        AABB collision world with spatial hashing and swept queries
    Checkpoints.ts           checkpoint / section / finish triggers and hints
    CityGenerator.ts         instanced procedural background city
    Materials.ts             shared materials and procedural textures
    Sky.ts                   sky dome, clouds, lighting preset, environment map
  ui/
    HUD.ts                   timer, checkpoints, hints, section banners, speed effect
    Menu.ts                  main menu, controls, settings, pause, finish screen
  audio/
    AudioManager.ts          Web Audio synthesized sound effects
  styles/main.css            UI styles
```

## Debugging

Append `?debug` to the URL to expose `window.__game` in the console, e.g.
`__game.state()`, `__game.perf()` (draw calls, triangles, quality, bloom, shadow map, adaptive
levels), `__game.teleport(x, y, z, yaw)`, `__game.setQuality('medium')`, `__game.setBloom(true)`,
or `__game.start(); __game.autopilot(true)` to watch the scripted route run the whole level.
