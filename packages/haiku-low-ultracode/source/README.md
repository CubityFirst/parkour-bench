# ROOFTOP FLOW

A Mirror's Edge–inspired first-person parkour game built with Three.js, TypeScript and Vite. Everything is procedural: no external models, textures or audio files.

## Run

```bash
npm install
npm run dev      # development server
npm run build    # type-check + production build
npm run preview  # serve the production build
```

Open the URL Vite prints. Click **Start Game** to capture the mouse.

## Controls

| Key | Action |
|---|---|
| WASD | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump (hold for higher; press again at a wall to wall-jump) |
| Ctrl / C | Slide (start while sprinting) |
| E | Vault / mantle |
| R | Restart from the latest checkpoint |
| M | Mute sound |
| Esc | Pause / unlock mouse |

## Level

Six sections running along -Z, with checkpoints at each section start and a red finish gate at the end:

1. Movement tutorial: small vault block and a short gap.
2. Rooftop jumps: 4 m gaps at different heights.
3. Slide challenge: overhead beams that must be slid under.
4. Wall run: a 10 m gap that can only be crossed by running along the red wall.
5. Combination: vault, gap, and a ledge mantle.
6. Final sprint to the finish gate.

Falling off a roof respawns you at the latest checkpoint. Best time is saved in `localStorage`.

## Layout

- `src/main.ts`: entry point
- `src/game/`: main loop (`Game.ts`), run state (`GameState.ts`), input (`Input.ts`)
- `src/player/`: physics, parkour and vault/mantle (`PlayerController.ts`), camera effects (`FirstPersonCamera.ts`)
- `src/world/`: AABB collision (`CollisionWorld.ts`), level and city (`Level.ts`)
- `src/ui/`: HUD and menus
- `src/audio/`: Web Audio sound effects
- `src/styles/main.css`: overlays and HUD styling

Movement runs on a fixed 120 Hz timestep, independent of frame rate.
