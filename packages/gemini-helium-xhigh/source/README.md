# ROOFTOP FLOW

A first-person 3D rooftop parkour game built with **Three.js**, **TypeScript**, and **Vite**, inspired by the crisp daylight architecture, momentum-based traversal, and high-contrast red Runner Vision aesthetic of Mirror's Edge.

## Features

- **Momentum-based first-person movement** on a fixed `120 Hz` physics timestep:
  - Responsive WASD movement & Shift sprinting
  - Variable-height jumping with coyote time (`0.14s`) and jump buffering (`0.15s`)
  - Sliding (`Ctrl` / `C`) with low collision height, speed boost, friction decay, headroom safety, and slide-jump momentum carry
  - Left- and right-side wall running with reduced gravity, camera tilt, and directional wall jumps
  - Vaulting (`E`, or `Space` right into a vault rail while moving forward) with smooth arc transition and first-person hand plant
  - Automatic ledge recovery / mantling onto reachable rooftop edges
  - Sweeping **zipline** cable traversal with curved red launch ramp, steel truss pylon, and first-person leg/shoe view
- **Complete 6-section rooftop course** (~60–100s run) with 6 checkpoints, split times, contextual hints, and a skyline Finish Monument with saved personal best time (`localStorage`).
- **Procedural sunlit city & materials**:
  - Canvas-generated white concrete panels, dark metallic floor grates, red Runner Vision chevron wall-run panels, louvered overhead ventilation ducts, reflective glass curtain-wall skyscrapers, orange/blue accent mid-rise offices, modernist billboards, and red construction cranes
  - Procedural sky dome shader with drifting cumulus clouds and matching `PMREM` environment reflections
  - Instanced city skyline batches for smooth 60 FPS performance
  - Fluttering rooftop wind flags and optional subtle sunlit bloom
- **Procedural Web Audio SFX**: surface-aware footsteps, jump/launch whooshes, velocity-scaled landings, slide scrape, speed-reactive wind bed, zipline cable hum, checkpoint chime, and finish chord.

## Controls

| Key | Action |
|---|---|
| `W A S D` | Move / strafe |
| `Mouse` | Look around (Pointer Lock) |
| `Shift` | Sprint |
| `Space` | Jump / Wall jump / Release zipline |
| `Ctrl` / `C` | Slide underneath ventilation ducts |
| `E` | Vault obstacle / Grab zipline at ramp |
| `R` | Respawn at latest checkpoint |
| `Esc` | Pause / Unlock mouse |

## Local Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

## Build & Type Check

```bash
npm run build
npm run preview
```

## Project Structure

```text
src/
  main.ts                     Entry point
  game/
    Game.ts                   Renderer, lighting, loop, state & triggers
    GameState.ts              Types, persistence & time formatting
  player/
    PlayerController.ts       Input handling & fixed-timestep accumulator
    PlayerPhysics.ts          Constants, state & event structs
    ParkourSystem.ts          Pure movement & parkour simulation
    FirstPersonCamera.ts      Head bob, roll, FOV, landing impact & vault dip
    PlayerBody.ts             First-person arms, hands, pants & running shoes
  world/
    Materials.ts              Procedural textures, sky dome & PMREM env map
    CollisionWorld.ts         Boxes, ramps, wall-run panels, ziplines & triggers
    Level.ts                  Complete 6-section rooftop course builder
    CityGenerator.ts          Hand-framed hero towers & instanced skyline
    Checkpoints.ts            Checkpoint pads, beacons & reset state
  ui/
    HUD.ts                    Crosshair, timer, speed bar, pips, hints & toasts
    Menu.ts                   Main menu, pause menu, settings & finish screen
  audio/
    AudioManager.ts           Procedural Web Audio SFX synthesizer
  styles/
    main.css                  Minimalist white/charcoal/red interface styling
```
