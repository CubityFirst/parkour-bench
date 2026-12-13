# ROOFTOP FLOW

A Mirror's Edge–inspired 3D first-person parkour game built with **Three.js**, **TypeScript**, and **Vite**.

## Features
- **Momentum-based first-person movement**: Sprinting, variable-height jumping with coyote time and jump buffering, sliding under low obstacles, left/right wall-running & wall-jumping, vaulting (`E`), and automatic ledge mantling.
- **Mirror's Edge visual aesthetic**: Bright white concrete rooftops, cerulean sky, reflective blue-tinted glass skyscrapers, instanced city skyline, and vibrant red Runner Vision navigation cues.
- **Complete 6-section rooftop course**: Tutorial, Rooftop Jumps, Sliding Gauntlet, Wall Run, Parkour Combination, and Final Sprint with checkpoints, fall respawn, and a Finish Arch.
- **HUD, Menus & Procedural Web Audio**: Minimalist timer/speed HUD, contextual hints, sensitivity & reduced-motion settings, local best-time tracking, and procedural Web Audio SFX.

## Controls
| Key | Action |
|---|---|
| `WASD` | Move |
| `Mouse` | Look around |
| `Shift` | Sprint |
| `Space` | Jump / Wall Jump |
| `Ctrl` / `C` | Slide |
| `E` | Vault over red obstacles |
| `R` | Restart from checkpoint |
| `Esc` | Pause / Unlock mouse |

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```
