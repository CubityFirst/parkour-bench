# ROOFTOP FLOW

A fast, fluid **first-person rooftop parkour game** for the browser, inspired by
the movement, level design and bright minimalist aesthetic of *Mirror's Edge*.
Sprint, jump, slide, vault and wall-run across a white-and-red skyline — one
continuous route, from a start rooftop to a glowing red finish gate.

Built with **Three.js + TypeScript + Vite**. No external assets: all geometry,
materials, and sound are generated procedurally.

## Running it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (it opens automatically). Click **Start Run** and
move the mouse to lock the pointer.

To make a production build:

```bash
npm run build      # type-checks then bundles to dist/
npm run preview    # serve the production build
```

## Controls

| Key | Action |
|---|---|
| **WASD** | Move |
| **Mouse** | Look |
| **Shift** | Sprint (hold) |
| **Space** | Jump (hold longer = higher) |
| **Ctrl / C** | Slide |
| **E** | Vault / mantle |
| **R** | Restart from last checkpoint |
| **Esc** | Pause / release mouse |

Vaulting and ledge-mantling also trigger automatically, and wall running starts
when you sprint into a **red wall** in mid-air.

## The level

Six connected sections, tuned so a clean run takes roughly 60–120 seconds:

1. **Warm-up** – running, sprinting, jumping, a vault crate and a first gap.
2. **Rooftop jumps** – sprint-jumps between buildings, red markers on the key edges.
3. **Slide** – chain slides under red overhead ducts, keeping momentum.
4. **Wall run** – a gap too wide to jump; run the long red wall across it.
5. **Combination** – vault, slide and a second wall run strung together.
6. **Final sprint** – quick jumps into the red finish gate.

Checkpoints are placed after each major section; falling off respawns you at the
last one with your run timer still going. Your best time is saved locally.

## Architecture

```
src/
  main.ts                  bootstrap
  core/Input.ts            keyboard + mouse + pointer lock
  game/Game.ts             renderer, scene, lights, loop, state machine
  game/GameState.ts        phase, settings, timer, best-time persistence
  player/
    PlayerController.ts     orchestrates physics + parkour + camera + body
    PlayerPhysics.ts        state, movement model, AABB integration, constants
    ParkourSystem.ts        slide, wall run, vault, mantle, step-up
    FirstPersonCamera.ts    mouse look + head bob, roll, FOV, landing, tilt
    PlayerBody.ts           subtle first-person arms
  world/
    Level.ts                the six-section course + checkpoints + finish
    CityGenerator.ts        gradient sky + instanced background skyline
    CollisionWorld.ts       AABB sweep collision, ground/wall/ledge probes
    Checkpoints.ts          ordered respawn points
    Materials.ts            shared palette + geometry helpers
  ui/HUD.ts                 crosshair, timer, speed, section, toasts
  ui/Menu.ts                menu, controls, pause, finish screens
  audio/AudioManager.ts     procedural Web Audio SFX + wind
  styles/main.css           UI styling
```

### Design notes

- **Fixed timestep** (120 Hz) physics decoupled from render framerate, so jumps
  and collisions behave identically regardless of FPS.
- **Movement model** is a lightweight Quake-style accelerate/friction pair:
  responsive, momentum-preserving, with limited air control.
- **Collision** approximates the player as a vertical AABB swept axis-by-axis
  against level boxes, sub-stepped so high speed never tunnels through walls.
- Movement values and gap distances are tuned together so every jump is
  physically possible, with ledge-mantling as a forgiveness mechanic.
