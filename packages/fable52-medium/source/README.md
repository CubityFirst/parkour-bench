# DAWNLINE

A small first-person rooftop free-running game for the browser: sprint, jump, slide, vault,
climb and wall-run across one hand-built course high above a bright white city.
Built with Three.js, TypeScript and Vite. No external assets — geometry, textures and sound
are all generated in code.

## Run it

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173), press **Start Game** and click to capture the mouse.

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds to `dist/` |
| `npm run preview` | Serves the production build |
| `npm run sim` | Headless bot runs the whole course through the real physics at 60/120/144/240 Hz |
| `npm run test:browser` | Builds must exist first. Headless Chrome plays the course and reports runtime errors (set `CHROME_PATH` if Chrome is elsewhere) |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump (hold for full height, tap for a hop) |
| Ctrl / C | Slide |
| E | Vault low obstacles, climb ledges |
| R | Restart from checkpoint |
| Esc (or P) | Pause / release mouse |

- **Wall-run:** sprint, jump next to a wall and keep holding W. Space leaps off. Red panels mark the walls that matter.
- **Ledge recovery:** if you come up just short of a rooftop, keep holding W and you pull yourself up.
- **Slide:** hold it through a landing to chain straight into a slide. In Chrome, Ctrl+W closes the tab, so **C** is the safer slide key.

Mouse sensitivity and a reduced camera-motion option are in the main and pause menus. Best time is stored in `localStorage`.

## The course

1. **Tutorial roof** – a red block to vault, a duct to slide under, a short gap.
2. **Rooftops** – three sprint jumps, then a narrow red beam.
3. **Vent row** – three slide gates, offset so you steer between them.
4. **The wall** – a gap too wide to jump; run along the glass tower.
5. **Crossing** – vault, jump, wall-run on the left, slide, climb.
6. **Last leg** – three downhill jumps, one last vault, the red arch.

Checkpoints sit at the start of each section; falling returns you to the latest one.

## Code layout

```
src/
  main.ts
  game/     Game.ts (loop, flow), GameState.ts (settings, best time), Input.ts
  player/   PlayerController.ts (movement state machine), PlayerPhysics.ts (tuning, collision sweep),
            ParkourSystem.ts (wall + ledge detection), FirstPersonCamera.ts, PlayerBody.ts
  world/    Level.ts (course data), CollisionWorld.ts, LevelMeshes.ts, Materials.ts,
            CityGenerator.ts (sky, skyline), Checkpoints.ts
  ui/       HUD.ts, Menu.ts
  audio/    AudioManager.ts (Web Audio synthesis)
  styles/   main.css
tools/      simulate.ts, browser-test.ts, route.ts (bot route)
```

Physics runs at a fixed 120 Hz step and the camera interpolates between steps. The player, physics and
level data have no rendering or DOM dependencies, which is what lets `npm run sim` drive them directly.
Movement values live in `TUNING` in `src/player/PlayerPhysics.ts`; the course in `src/world/Level.ts`
is laid out around those numbers.
