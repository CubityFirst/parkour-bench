# ROOFTOP FLOW

A fast, minimalist **3D first-person rooftop parkour game** inspired by *Mirror's Edge*, built with **Three.js**, **TypeScript**, and **Vite**.

Sprint, jump, slide, vault, wall-run, mantle, and ride diagonal skyline ziplines across a sunlit futuristic city of white rooftops, vibrant red Runner Vision accents, and reflective glass skyscrapers.

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) in a modern desktop browser (Chrome, Edge, or Firefox).

To create a production build and verify TypeScript:

```bash
npm run build
npm run preview
```

## Controls

| Key | Action |
|---|---|
| `WASD` / Arrow Keys | Move |
| `Mouse` | Look around (Pointer Lock) |
| `Shift` | Sprint |
| `Space` | Jump / Wall-jump / Release zipline |
| `Ctrl` / `C` | Slide |
| `E` | Vault obstacle / Attach zipline |
| `R` | Restart from latest checkpoint |
| `Esc` | Pause / Unlock mouse |

## Level Sections

Target completion time: **60–120 seconds**.

1. **Movement Tutorial** — Sprinting runway, vault barrier, first jump gap, low red ventilation duct slide, and catwalk bridge.
2. **Rooftop Jumps** — Multi-tier rooftop leaps ending with a dramatic diagonal skyline zipline launched off a red curved ramp and steel lattice tower.
3. **Sliding Challenge** — High-speed rooftop sequence of low red overhead ventilation ducts and skylight grates.
4. **Wall Run** — Right wall-run, left wall-run, and a wall-to-wall canyon transfer across gaps unreachable by normal jumps.
5. **Parkour Combination** — Continuous chain of vaulting, sliding, wall-running, ramp climbing, and jumping.
6. **Final Sprint & Finish** — Second 46m glass-canyon zipline leading into a final sprint combo and the red Finish Portal archway.

## Architecture

- `src/main.ts` — Entry point.
- `src/game/Game.ts` — Renderer, daylight scene, fixed-timestep loop, dynamic sun shadow tracking, and state transitions.
- `src/game/GameState.ts` — Settings, timer formatting, and `localStorage` persistence for best time and preferences.
- `src/player/PlayerPhysics.ts` — Shared physics constants, sub-stepped AABB/ramp collision resolution, coyote time, and jump buffering.
- `src/player/ParkourSystem.ts` — Slide, wall-run, vault, ledge mantle, and zipline state machines.
- `src/player/FirstPersonCamera.ts` — Mouse look, dynamic FOV, subtle head bob, wall-run tilt, landing impact, and stylized hands/legs viewmodel.
- `src/player/PlayerController.ts` — Input handling, Pointer Lock management, and physics/parkour orchestration.
- `src/world/Materials.ts` — Procedural canvas PBR textures (concrete, grates, horizontal window bands, reflective glass towers, directional wall-run chevrons, sky dome shader).
- `src/world/CollisionWorld.ts` — Collision solids, linear ramps, wall-run surfaces, vaultables, ziplines, checkpoints, and hint volumes.
- `src/world/Level.ts` — Hand-crafted 6-section parkour course.
- `src/world/CityGenerator.ts` — Instanced skyline of mid-rise office buildings, reflective skyscrapers, tower cranes, billboards, and animated fluttering rooftop flags.
- `src/world/Checkpoints.ts` — Checkpoint beacons and respawn management.
- `src/audio/AudioManager.ts` — Lightweight procedural Web Audio API sound synthesizer.
- `src/ui/HUD.ts` & `src/ui/Menu.ts` — Minimal HUD, timer, contextual hints, main menu, controls modal, pause menu, and finish screen.
- `src/styles/main.css` — Clean white/black/red visual design.
