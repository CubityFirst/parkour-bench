# ROOFTOP FLOW

A fast, momentum-based 3D first-person rooftop parkour game inspired by *Mirror's Edge*, built with **Three.js**, **TypeScript**, and **Vite**.

## Features

- **Responsive Momentum Parkour Controller** (120 Hz fixed-timestep physics)
  - Sprinting with smooth acceleration, dynamic FOV, and momentum preservation
  - Variable-height jumping with coyote time and jump buffering
  - Sliding beneath low red ventilation ducts with headroom-aware stand-up & slide-jumping
  - Left-side and right-side wall running with camera tilt, wall jumping, and anti-exploit cooldowns
  - Smooth hand-planted vaulting (`E`) over low obstacles (blocking tall walls)
  - Automatic ledge recovery / mantling when jumps land just below a rooftop edge
  - Signature red steel zipline ride soaring across a skyscraper canyon
- **Mirror's Edge–Inspired Aesthetic**
  - Sun-drenched white architectural rooftops, dark parapet lips, skylight grates, crisp red Runner Vision navigation accents, reflective blue glass skyscrapers, fluttering rooftop flags, procedural daylight sky dome, and cool sky-blue bounce shadows
- **Complete 6-Section Rooftop Level (60–120s target run)**
  1. Movement Tutorial
  2. Rooftop Jumps & Skybridge
  3. Sliding Challenge
  4. Wall Run Canyon
  5. Parkour Combination
  6. Final Sprint, Zipline & Finish Arch
- **UI, Local Best Times & Procedural Web Audio**
  - Minimalist HUD, run timer, speed flow indicator, checkpoint notifications, contextual prompts, settings (mouse sensitivity, reduced camera motion, audio mute), and zero-asset Web Audio movement sound effects.

## Installation & Local Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) in Chrome, Firefox, or Edge.

### Production Build

```bash
npm run build
npm run preview
```

## Controls

| Key | Action |
|---|---|
| `WASD` | Move |
| `Mouse` | Look around |
| `Shift` | Sprint |
| `Space` | Jump / Wall Jump / Dismount Zipline |
| `Ctrl` / `C` | Slide |
| `E` | Vault / Grab Zipline |
| `R` | Restart from latest checkpoint |
| `Esc` | Pause / unlock mouse |
