# ROOFTOP FLOW

A Mirror's-Edge-inspired first-person rooftop parkour game that runs in the browser.
Three.js + TypeScript + Vite, Pointer Lock controls, custom fixed-timestep physics and
collision, procedurally generated materials and synthesized audio (no external assets).

## Run it

```bash
npm install
npm run dev        # dev server (http://localhost:5173 by default)
npm run build      # type-check + production build to dist/ (relative base, runs from any folder)
npm run preview    # serve the production build
```

Click **START**, then click the game to capture the mouse. `Esc` pauses and releases the mouse.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for a higher jump, tap for a hop); jump toward a wall in the air to wall-run, jump again to kick off |
| C or Ctrl | Slide (C is the safest: browsers reserve Ctrl+W) |
| E | Vault over low obstacles (jumping at them works too) |
| R | Restart the run |
| Esc | Pause |

Parkour system: sprint, variable jump height, coyote time, jump buffering, slide (with
momentum boost, slide-jump and landing-slide), wall-run (limited duration, one run per wall
face per jump), vault, ledge mantle/climb, hard-landing speed loss.

## Level

One 6-section rooftop route (about 60-120 s): roof run and first gaps, a vault, a slide under
ducts, a ledge climb, two wall-run gaps (right then left wall), and a final chain of
long jumps to the finish arch. Red "runner vision" accents mark the intended route.
6 checkpoints; falling respawns you at the last one. The finish screen shows your time and
the best time (saved in `localStorage` under `rooftop-flow-best-time`).

## Options

Mouse sensitivity, camera motion (reduce-motion cuts bob/tilt/FOV effects) and volume are
in the menu and the pause screen, and are persisted in `localStorage`.

## Code layout

```
src/main.ts              entry, exposes window.game (debug helpers: debugStart/debugTeleport/debugSimulate/debugState)
src/game/                Game loop (fixed 120 Hz step + render interpolation), settings, run state
src/player/              PlayerPhysics (AABB collision), ParkourSystem (slide/wall-run/vault/mantle),
                         PlayerController, Input, FirstPersonCamera (bob/roll/FOV/landing), PlayerBody (arms/legs view-model)
src/world/               LevelLayout (pure data), Level (merged geometry + collision), CollisionWorld (grid hash),
                         CityGenerator (neighbour buildings + instanced skyline), Materials (canvas textures), Sky, Checkpoints
src/audio/               AudioManager (Web Audio synthesis)
src/ui/                  HUD and menu/pause/finish screens
```

Performance notes: level geometry is merged per material, skyline is instanced with a
fog-aware shader, collision queries use a coarse spatial grid, and the HUD touches the DOM only
when values change.
