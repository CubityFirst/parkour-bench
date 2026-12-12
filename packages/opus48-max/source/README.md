# ROOFTOP FLOW

A fast, first-person **rooftop parkour game** for the browser, inspired by the
movement, level design and bright minimalist aesthetic of *Mirror's Edge*.
Sprint, jump, slide, vault, wall-run and mantle your way across a white
futuristic skyline — chase the clock and beat your best time.

Built from scratch with **Three.js + TypeScript + Vite**. No game engine, no
paid assets, no backend — all geometry, materials, physics and audio are
generated procedurally.

![Gameplay](shots/10-bright.png)

## Quick start

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default <http://localhost:5173>) and click
**START RUN**. Click the view to lock the mouse; press **Esc** to pause.

### Production build

```bash
npm run build     # typecheck (tsc) + bundle (vite)
npm run preview   # serve the built game locally
```

## Controls

| Key | Action |
|---|---|
| **WASD / Arrows** | Move |
| **Mouse** | Look |
| **Shift** | Sprint |
| **Space** | Jump (hold for a higher jump) |
| **Ctrl / C** | Slide |
| **E** | Vault / interact |
| **R** | Restart at last checkpoint |
| **Esc** | Pause / unlock mouse |

## Movement & parkour

Movement is momentum-based (a Quake-style accelerate/friction model) running on
a **fixed 120 Hz timestep**, so it feels identical at any frame rate.

- **Sprint & momentum** — smooth acceleration; speed widens the FOV for a sense of pace.
- **Jumping** — variable height (tap vs. hold), coyote time and jump buffering for forgiving, snappy jumps.
- **Sliding** — crouches the collider, boosts and preserves momentum, slips under low ducts, and you can jump out of it.
- **Wall-running** — attach to tall walls while airborne and carrying speed, reduced gravity, camera tilt, and a wall-jump to launch off. Used to cross gaps too wide to jump.
- **Vaulting** — press **E** to vault low red obstacles while keeping your speed.
- **Ledge mantle** — automatically pull up onto ledges you *almost* reached.

Camera feel includes head-bob, speed FOV, strafe roll, wall-run tilt and a
landing dip — all scalable via the **Reduce camera motion** setting.

## The course

One continuous route across six sections (target run: ~60–120 s):

1. **Tutorial** — run, sprint, jump, vault and slide on the opening rooftop.
2. **Rooftop Jumps** — sprint-jump between buildings, guided by red flags.
3. **Sliding Challenge** — slide under a run of red ventilation ducts without losing speed.
4. **Wall Run** — a gap too wide to jump; run the long red wall across it.
5. **Parkour Combination** — vault, wall-run and slide chained together.
6. **Final Sprint** — quick jumps to a bold red finish line.

**Runner Vision**: important traversal objects are picked out in red (ducts,
vault barriers, wall-run surfaces, finish line) to read the route at a glance.
Checkpoints activate after each section; falling respawns you at the latest one.
Your best time is saved locally.

## Architecture

```
src/
  main.ts                    entry point
  config.ts                  all movement / visual tuning constants
  game/
    Game.ts                  renderer, loop, lights, bloom, state wiring
    GameState.ts             run timer + best-time persistence
  player/
    Input.ts                 keyboard/mouse → logical actions
    Player.ts                authoritative player state
    PlayerPhysics.ts         accel/friction + AABB move-and-slide
    ParkourSystem.ts         wall/vault/ledge detection + scripted moves
    PlayerController.ts       fixed-step movement state machine
    FirstPersonCamera.ts     mouse look + FOV/bob/roll/dip
    PlayerBody.ts            subtle first-person arms
  world/
    CollisionWorld.ts        AABB world: overlap, ground probe, raycast
    Materials.ts             shared geometry + materials + window texture
    Level.ts                 the six-section course + checkpoints + finish
    CityGenerator.ts         instanced background skyline
    Sky.ts                   gradient sky + sun glow
    Checkpoints.ts           progress, hints, finish & fall detection
  ui/
    HUD.ts                   crosshair, timer, speed, toasts, hints
    Menu.ts                  main / controls / pause / finish screens
    Settings.ts              persisted settings
  audio/
    AudioManager.ts          procedural Web Audio SFX
  styles/main.css            HUD + menu styling
```

## Performance notes

- One shared unit-box geometry is scaled per mesh; materials are shared.
- The background city is two `InstancedMesh`es (hundreds of towers, two draw calls).
- The sun's shadow frustum follows the player for crisp shadows along the long course.
- Bloom and audio can be toggled in the menu; reduce-motion lowers camera effects.

Runs at 60 FPS on an average modern laptop in Chrome, Firefox and Edge.
