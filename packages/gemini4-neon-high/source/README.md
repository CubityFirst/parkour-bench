# ROOFTOP FLOW

A Mirror's Edge–inspired 3D first-person rooftop parkour game built with **Three.js**, **TypeScript**, and **Vite**.

Sprint, jump, slide, vault, ledge-mantle, and wall-run across a bright, sunlit futuristic skyline guided by crimson Runner Vision architecture.

## Installation & Local Development

Requires **Node.js 18+** and **npm**.

```bash
npm install
npm run dev
```

Then open the local URL printed by Vite (default `http://localhost:5173`) in a modern desktop browser (Chrome, Edge, or Firefox).

### Production Build & Typecheck

```bash
npm run typecheck
npm run build
npm run preview
```

## Controls

| Key | Action |
|---|---|
| **W A S D** | Move |
| **Mouse** | Look around (Pointer Lock) |
| **Shift** | Sprint (builds momentum) |
| **Space** | Jump (hold for higher jump) / Wall-Jump |
| **Ctrl / C** | Slide while sprinting / Crouch |
| **E** | Vault over red obstacles |
| **R** | Restart from latest checkpoint |
| **Esc** | Pause / unlock mouse |

## Level Sections

1. **01 // Launch Deck** — Starting rooftop tutorial for sprinting, vaulting, jumping, and sliding.
2. **02 // Skyline Gaps** — Rooftop-to-rooftop sprint leaps, narrow steel skybridge, and red launch ramps.
3. **03 // Vent Corridor** — High-speed sliding challenge with low red ventilation ducts and a downhill slide ramp.
4. **04 // Glass Canyon** — Left- and right-side wall-running across wide urban chasms.
5. **05 // Runner Gauntlet** — Chained parkour combination of vaults, jumps, wall-runs, slides, and stepped ledge mantles.
6. **06 // Apex Run** — Fast final rooftop sprint culminating in the towering crimson Finish Arch.

## Project Architecture

```
src/
├── main.ts                      # Application entry point
├── styles/main.css              # Minimalist HUD & menu styling
├── game/
│   ├── Game.ts                  # Renderer, lighting, fixed-timestep loop, scene lifecycle
│   └── GameState.ts             # Game phases, settings & localStorage best-time tracking
├── player/
│   ├── PlayerController.ts      # Pointer lock, keyboard/mouse input, orchestrator
│   ├── PlayerPhysics.ts         # Physics constants, player state & event structs
│   ├── ParkourSystem.ts         # Sprint, jump, slide, wall-run, vault & ledge recovery
│   ├── FirstPersonCamera.ts     # Dynamic FOV, head bob, wall-run tilt, landing spring
│   └── PlayerBody.ts            # Stylized first-person arms & slide legs
├── world/
│   ├── Materials.ts             # Procedural canvas textures & sunlit sky dome shader
│   ├── CollisionWorld.ts        # Axis-aligned box & continuous slope ramp collision queries
│   ├── Level.ts                 # Complete 6-section rooftop level geometry & colliders
│   ├── CityGenerator.ts         # Instanced background skyline, cranes & rooftop flags
│   └── Checkpoints.ts           # Checkpoint triggers, hints & finish line detection
├── ui/
│   ├── HUD.ts                   # Timer, speed, crosshair, contextual prompts & toasts
│   └── Menu.ts                  # Start menu, controls modal, pause & finish screens
└── audio/
    └── AudioManager.ts          # Procedural Web Audio API footsteps, wind, slide & chimes
```
