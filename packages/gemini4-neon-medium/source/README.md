# ROOFTOP FLOW

A Mirror's Edge–inspired 3D first-person parkour game built with **Three.js**, **TypeScript**, and **Vite**.

## Features

- **Momentum-based first-person movement**: running, sprinting, variable-height jumping, coyote time, jump buffering, and air steering.
- **Full parkour suite**:
  - **Sliding (`Ctrl` / `C`)** under low red ventilation ducts with slide-jumping and headroom checks.
  - **Wall-Running** along left and right red wall-run surfaces with reduced gravity, camera tilt, and wall-jumping.
  - **Vaulting (`E`)** smoothly over waist-high red barriers while keeping forward momentum.
  - **Ledge Recovery / Mantling** onto nearby rooftop ledges when airborne.
- **Six-section rooftop course** (Movement Tutorial, Rooftop Jumps, Sliding Challenge, Wall Run, Parkour Combination, Final Sprint) with checkpoints, fall respawning, contextual hints, and a finish gate.
- **Procedural Mirror's Edge–inspired visuals**: bright white concrete rooftops, dark grates, vibrant red Runner Vision accents, blue-tinted glass skyscrapers, procedural sky dome, and an instanced city skyline.
- **Procedural Web Audio** sound effects (footsteps, jump, landing, sliding, sprint wind, vaulting, checkpoints, and finish fanfare).

## Controls

| Key | Action |
| --- | --- |
| `W A S D` | Move |
| `Mouse` | Look around |
| `Shift` | Sprint |
| `Space` | Jump / Wall-jump / Mantle |
| `Ctrl` / `C` | Slide |
| `E` | Vault low obstacles |
| `R` | Respawn at last checkpoint |
| `Esc` | Pause / unlock mouse |

## Installation & Local Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) in a modern desktop browser.

## Production Build

```bash
npm run build
npm run preview
```
