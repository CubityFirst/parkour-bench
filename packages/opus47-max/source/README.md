# ROOFTOP FLOW

A first-person rooftop parkour run, built with **Three.js + TypeScript + Vite**.
Inspired by Mirror's Edge: bright white architecture, blue sky, red route accents.
Sprint, jump, slide, wall-run, vault, and mantle across six rooftop sections to the finish gate.

## Running

```bash
npm install
npm run dev
```

Then open the URL printed by Vite (default `http://127.0.0.1:5178`).

## Controls

| Key                 | Action                        |
|---------------------|-------------------------------|
| `W A S D`           | Move                          |
| Mouse               | Look (click to lock)          |
| `Shift`             | Sprint                        |
| `Space`             | Jump (hold = higher)          |
| `Ctrl` / `C`        | Slide (while sprinting)       |
| `E`                 | Vault / mantle                |
| `R`                 | Respawn at last checkpoint    |
| `Esc`               | Pause / release mouse         |

Wall-running triggers automatically when you jump alongside a red wall with enough forward speed.

## Build

```bash
npm run build
npm run preview
```

## Project layout

```
src/
  main.ts                    # entry point
  game/
    Game.ts                  # orchestrator, render loop, state transitions
    GameState.ts             # mode machine, settings, timers, localStorage
  player/
    Input.ts                 # keyboard/mouse with pointer-lock
    PlayerPhysics.ts         # fixed-timestep physics & movement states
    ParkourSystem.ts         # intent-driven vault/mantle scheduling
    FirstPersonCamera.ts     # FOV, bob, roll, tilt, landing dip
    PlayerController.ts      # ties player + physics + camera together
    PlayerBody.ts            # subtle first-person arms
  world/
    CollisionWorld.ts        # AABB sweep & resolve, wall-run probing
    Checkpoints.ts           # per-section checkpoint triggers + finish
    Sky.ts                   # vertex-coloured sky dome, sun, hemi
    CityGenerator.ts         # procedural background skyline
    Level.ts                 # 6-section rooftop course
  ui/
    HUD.ts                   # timer, section, hints, speed, toast
    Menu.ts                  # main menu, pause, finish, controls
  audio/
    AudioManager.ts          # procedural SFX (Web Audio)
  styles/
    main.css                 # Mirror's-Edge inspired white/red UI
```
