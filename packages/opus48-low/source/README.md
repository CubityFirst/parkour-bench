# ROOFTOP FLOW

A first-person **parkour** game inspired by the movement and clean white-and-red aesthetic of Mirror's Edge, built with **Three.js + TypeScript + Vite**. Sprint, jump, slide, vault, and wall-run across an original rooftop course high above a procedural city.

## Run it

```bash
npm install
npm run dev
```

Then open the printed `http://localhost:5173/` URL and click **START RUN** (click the canvas to lock the mouse).

Build a production bundle with `npm run build` (runs a TypeScript type-check first) and preview it with `npm run preview`.

## Controls

| Key | Action |
|---|---|
| WASD | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for height) / Wall-jump |
| Ctrl / C | Slide |
| E | Vault |
| R | Restart from last checkpoint |
| Esc | Pause |

## The run

Six continuous sections — tutorial roof, rooftop gap-jumps, a ridge, a slide gallery of low red beams, a wall-run crossing, a mixed parkour stretch, and a final sprint to the red finish gate. Checkpoints activate automatically; falling off respawns you at the last one. Best time is saved locally.

## Architecture

```
src/
  main.ts                  entry
  game/Game.ts             renderer, scene, lighting, fixed-timestep loop, checkpoints/finish
  player/Player.ts         physics, parkour state machine, first-person camera effects, hands
  player/Input.ts          keyboard + pointer-lock mouse input
  world/CollisionWorld.ts  AABB collision, ground/wall/trigger queries
  world/Level.ts           procedural level geometry, red markers, background city
  ui/HUD.ts  ui/Menu.ts    HUD, main menu, pause, finish screen
  audio/AudioManager.ts    procedural Web Audio SFX (footsteps, jump, wind, etc.)
  styles/main.css          menus + HUD styling
```

Movement runs on a fixed 120 Hz timestep independent of render frame rate for consistent, frame-rate-stable physics. Geometry and materials are shared, and the background skyline uses instanced meshes.
