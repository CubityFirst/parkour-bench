# REDLINE — rooftop parkour

A first-person parkour game for desktop browsers, built with Three.js, TypeScript and Vite.
Sprint, jump, slide, vault, wall-run and climb across a bright, minimalist city of white
rooftops and glass towers. Red objects mark the route.

## Run it

```bash
npm install
npm run dev
```

Open the printed URL (default http://localhost:5173), click **Start Game**. The mouse is captured
for looking around; press **Esc** to pause and release it.

```bash
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build
```

The build uses a relative base (`./`), so `dist/` works from any sub-path.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint (hold) |
| Space | Jump (hold for a higher jump) |
| Ctrl / C | Slide while running, crouch when slow |
| E | Vault over low obstacles / climb onto ledges |
| R | Restart from the last checkpoint (also works in the pause menu) |
| Esc (or P) | Pause and release the mouse |

Tips:
- **Wall run**: sprint along a red wall, jump toward it and keep holding **W**. Press **Space** to kick off.
- **Ledge grab**: if a jump falls short, keep holding **W** — you grab the ledge and pull yourself up.
- **Roll**: press **Ctrl/C** just before a hard landing to roll and keep your speed.
- **Slides** keep your momentum and give a small speed boost; chaining slide → jump preserves speed.
- `C` is the safer slide key: in browsers, `Ctrl+W` closes the tab (the game asks before leaving a run).

## The course

One level, six sections, five checkpoints, about 500 m long. A clean run takes roughly 60–90 seconds.

1. **Warm-up** — sprint, vault a red block, jump a low wall, slide under a duct, first gap.
2. **Rooftop jumps** — gaps of 4.5–6.5 m, a narrow service bridge, a big drop.
3. **Slide challenge** — ducts and a low ventilation tunnel; chain slides to stay fast.
4. **Wall run** — a 14 m gap that can only be crossed along the red panel of a glass tower.
5. **Combination** — vault, gap, slide, a right-side wall run and a 2.8 m climb.
6. **Final sprint** — descending jumps, a hanging red platform, a kicker ramp and the finish gate
   under the red beacon.

Falling below the rooftops respawns you at the last checkpoint. The timer starts on your first
move; your best time is saved in `localStorage`.

## Settings

Mouse sensitivity, camera motion (Full / Reduced — reduces head bob, roll, FOV changes and impacts,
and disables the landing roll animation and edge speed blur), field of view, invert Y, volume and
graphics quality (High: bloom, MSAA composer, 2048 shadows; Performance: 1x pixel ratio, no
post-processing, 1024 shadows). Settings persist locally.

## Architecture

```
src/
  main.ts                      entry, exposes window.__redline (debug/test API)
  game/
    Game.ts                    owns subsystems, main loop (fixed 120 Hz physics + interpolated rendering)
    GameState.ts               run phase, timer, falls, settings + best-time persistence
    Input.ts                   keyboard/mouse, pointer lock, latched presses, test input override
    RenderPipeline.ts          WebGL renderer, tone mapping, bloom / speed-edge post-processing
    types.ts                   shared types (Settings, PlayerPose, ...)
  player/
    PlayerPhysics.ts           tuning constants + kinematic AABB body (axis-separated sweep, step-up)
    ParkourSystem.ts           wall-run probe, vault and ledge/mantle path planning
    PlayerController.ts        movement state machine: ground / air / slide / wallrun / vault / mantle
    FirstPersonCamera.ts       head bob, speed FOV, roll, landing springs, vault/mantle/roll animation
    PlayerBody.ts              low-poly first-person arms and legs
  world/
    CollisionWorld.ts          AABB + ramp collision world with a grid broadphase
    Level.ts / LevelBuilder.ts the course: buildings, props, colliders, hints, checkpoints, finish
    Checkpoints.ts             checkpoint progression
    CityGenerator.ts           instanced background city
    Environment.ts             sky, sun + shadows, fog, environment reflections
    Materials.ts               shared procedural materials (world-space window patterns)
  ui/  HUD.ts, Menu.ts         menus, HUD, finish screen
  audio/AudioManager.ts        procedural Web Audio sound effects
  styles/main.css
```

### Movement notes

- The player is an axis-aligned box (0.6 × 1.8 m, 0.95 m when sliding). All level geometry is
  axis-aligned boxes (plus one ramp), which makes collision exact: movement is resolved one axis at a
  time in sub-steps of at most 12 cm, so nothing tunnels at high speed.
- Jump: 8.2 m/s with 25 m/s² gravity rising and 30 m/s² falling (snappy, ~1.34 m apex). Releasing
  Space early cuts the jump. Coyote time 0.12 s, jump buffer 0.15 s.
- Run 7 m/s, sprint 10.5 m/s; a sprint jump covers ~6.6 m on flat ground. Every gap in the level was
  laid out against these numbers and verified with a headless bot that completes the whole route.
- Wall runs need speed, air time and W held; gravity is reduced for ~1.1 s then fades; max 1.55 s,
  the same wall can't be reused before landing, and at most 3 wall runs per jump chain.
- Vaults and mantles are planned paths that are validated against the collision world before they
  start, so they can't pass through walls.

## Debug API

`window.__redline` exposes `debugStart()`, `debugTeleport(x, y, z, yaw)`,
`debugSimulate(seconds, held, press, view)` (steps the fixed simulation synchronously) and
`debugState()`. These are used for automated headless checks and don't affect normal play.
