# Rooftop Flow

A first-person rooftop parkour game built with Three.js, TypeScript, and Vite. Sprint, slide, wall-run, vault, and mantle your way across a skyline in a single continuous run.

## Running it

```
npm install
npm run dev
```

Open the printed local URL in a browser. Click **Start Game** to lock the pointer and begin.

Other scripts:

```
npm run build    # type-check and produce a production build in dist/
npm run preview  # serve the production build locally
```

## Controls

- `WASD` — move
- Mouse — look
- `Shift` — sprint
- `Space` — jump (hold longer for a higher jump; also exits a wall-run)
- `Ctrl` / `C` — slide
- `E` — vault over waist-height obstacles
- `Esc` — pause / release the pointer
- `R` — respawn at the last checkpoint

Ledges just out of jump range are climbed automatically when you hit them with enough speed.

## Tech

Three.js scene graph and rendering, a custom fixed-timestep kinematic AABB physics/collision system (no external physics engine), procedural Web Audio sound effects, and a hand-authored level split into six sections (tutorial, rooftop jumps, slide corridor, wall run, parkour combination, final sprint). Best completion time is saved to `localStorage`.
