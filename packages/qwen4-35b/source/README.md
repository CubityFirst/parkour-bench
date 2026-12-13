# ROOFTOP FLOW

A **Mirror's Edge–inspired first-person rooftop parkour game** that runs entirely in
the browser. Sprint, jump, slide, vault and wall-run across a minimalist futuristic
city of white rooftops, red navigation accents and blue glass skyscrapers — built with
**Three.js + TypeScript + Vite**, with 100% procedural geometry, materials and sound.

## Run it

```bash
npm install
npm run dev
```

Then open the printed URL (usually `http://localhost:5173`) in Chrome, Firefox or Edge
and click **START RUN**. Your mouse will be captured; press **Esc** to pause.

Production build:

```bash
npm run build     # type-check + bundle into dist/
npm run preview   # serve the production build
```

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump / leap off walls (hold for higher jumps) |
| Ctrl or C | Slide |
| E | Vault (sprinting into low obstacles vaults automatically) |
| R | Restart from checkpoint |
| Esc | Pause |

## The level

One continuous rooftop route (~60–120 s run):

1. **Movement tutorial** — start roof, first vault, first gap
2. **Rooftop jumps** — three buildings, momentum matters
3. **Slide challenge** — full-width vent barriers at 1.15 m clearance
4. **Wall run** — a 14 m gap crossed along a tall red slab; SPACE to leap off
5. **Combination** — bridge vault, jumps, pipe-gantry slide
6. **Final sprint** — quick hops to the red FINISH gate

Checkpoints (red portals) save after each major section; falling respawns you at the
last one. Red pipes, signs, chevrons and gates mark the intended route
("Runner Vision" style). Best time is saved locally.

## Settings

From the main menu: mouse sensitivity slider and a **reduce camera motion** option
(dampens head bob, roll, FOV kick and wall-run tilt). Both persist in `localStorage`.

## Architecture

```
src/
  main.ts                  bootstrap
  game/
    Game.ts                renderer, scene, state machine, fixed-step loop
    GameState.ts           menu / playing / paused / finished
    Input.ts               keyboard + pointer-lock mouse
  player/
    PlayerPhysics.ts       AABB body integration + collision (120 Hz)
    ParkourSystem.ts       slide, wall-run, vault, ledge mantle
    PlayerController.ts    movement intent → acceleration → moves → events
    FirstPersonCamera.ts   look, bob, roll, FOV, landing dip
    PlayerModel.ts         stylized sprinting/vaulting arms
  world/
    Level.ts               the six-section rooftop route + props + signs
    CollisionWorld.ts      static AABB collider registry + probes
    CityGenerator.ts       instanced background skyline, clouds, flags
    Checkpoints.ts         checkpoint portals + respawn logic
    ProceduralTextures.ts  canvas-generated roof/concrete/glass/sign textures
  ui/
    HUD.ts                 crosshair, timer, hints, notifications, fade
    Menu.ts                menu/pause/finish overlays + settings
  audio/
    AudioManager.ts        Web Audio synthesized SFX (no asset files)
  styles/main.css
```

Movement runs on a fixed 120 Hz timestep with per-axis AABB collision resolution,
so sprinting never tunnels through geometry and behaviour is identical at any
frame rate.