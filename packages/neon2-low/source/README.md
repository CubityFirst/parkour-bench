# SKYLINE STRIDE

A fast, minimalist 3D first-person rooftop parkour game built with **Three.js**, **TypeScript**, and **Vite**.

## Features
- **Momentum-based first-person movement**: Sprinting, variable-height jumping, coyote time, jump buffering, and air steering.
- **Full parkour moveset**: Sliding underneath low ventilation ducts, left/right wall-running with wall-jumps, vaulting over red barriers, and automatic ledge mantling.
- **Six-section rooftop course**: Tutorial rooftop, rooftop jump sequence, sliding corridor, wall-run canyon, parkour combination, and final sprint to the finish arch.
- **Minimalist skyline aesthetic**: Crisp white architecture, reflective glass skyscrapers, bright blue sky, and signal-red route markers.
- **Procedural Web Audio**: Footsteps, jump/landing, slide friction, sprint wind, checkpoint chimes, and finish fanfare.

## Installation & Local Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in a modern desktop browser.

## Production Build

```bash
npm run build
npm run preview
```

## Controls
- **W A S D**: Move
- **Mouse**: Look around
- **Shift**: Sprint
- **Space**: Jump / Wall-jump
- **Ctrl / C**: Slide
- **E**: Vault low obstacles
- **R**: Restart from last checkpoint
- **Esc**: Pause / Unlock mouse
