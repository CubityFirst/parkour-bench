# CRESTLINE

A fast, momentum-driven 3D first-person rooftop parkour game built with **Three.js**, **TypeScript**, and **Vite**.

Sprint, jump, slide, vault, mantle, wall-run, and ride a skyline zipline across a sunlit minimalist metropolis of bright white architecture, glass skyscrapers, and high-contrast Signal Red route cues.

## Quick Start

```bash
npm install
npm run dev
```

Open the local Vite URL printed in your terminal (typically `http://localhost:5173`) in a modern desktop browser (Chrome, Edge, or Firefox).

### Production Build

```bash
npm run build
npm run preview
```

## Controls

| Key | Action |
|---|---|
| `W A S D` | Move |
| `Mouse` | Look around (Pointer Lock) |
| `Shift` | Sprint / build momentum |
| `Space` | Jump / wall kick / dismount zipline |
| `Ctrl` / `C` | Slide under low ventilation ducts |
| `E` | Vault obstacles / grab zipline |
| `R` | Restart from latest checkpoint |
| `Esc` | Pause / unlock mouse |

## Course Overview

Six continuous rooftop sections designed for a **60–120 second** run:

1. **Rooftop Departure** — Sprint, vault, slide, and your first rooftop leap.
2. **Skyline Gaps** — Staggered high-rise jumps, narrow skybridge, and a Signal Red launch ramp.
3. **Ventilation Deck** — Continuous high-speed slides under low ducts chained with a vault and alley jump.
4. **Canyon Wall Run** — Uncrossable rooftop chasms spanned via right-side and left-side wall-run panels.
5. **Skyline Combo & Zipline** — Chained vault, slide, terrace ascent, wall run, and a 54 m downtown zipline crossing.
6. **Final Sprint** — High-speed finale across launch ramps and a final wall run onto the Extraction Helipad Plaza.

## Architecture

- `src/game/` — Main game loop, fixed-timestep simulation, settings persistence, and run stats.
- `src/player/` — Collision-aware physics, parkour state machine, dynamic FPS camera, input controller, and stylized first-person body rig.
- `src/world/` — Procedural PBR canvas textures, sunlit sky dome shader, AABB/ramp/zipline collision world, six-section course builder, checkpoints, and instanced background skyline generator.
- `src/audio/` — Procedural Web Audio synthesizer (footsteps, landings, jump whoosh, slide friction, wind rush, zipline hum, checkpoints, finish chord).
- `src/ui/` — Minimalist HUD, menus, split timer, and accessibility settings (mouse sensitivity, reduced camera motion, audio mute).
