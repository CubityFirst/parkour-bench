# WHITELINE

A first-person rooftop parkour time trial for desktop browsers, built with Three.js, TypeScript and Vite.
All geometry, textures and sounds are generated in code.

## Run it

Needs Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

Open the address Vite prints and press **Start Game**.

| Command | What it does |
|---|---|
| `npm run build` | Type-checks, then writes a static build to `dist/` |
| `npm run preview` | Serves that build |
| `npm test` | Headless movement checks, plus scripted runs of the whole course |

## Controls

| Key | Action |
|---|---|
| WASD, mouse | Move, look |
| Shift | Sprint |
| Space | Jump (hold for height), jump off a wall or cable |
| C or Ctrl | Slide |
| E | Vault a low obstacle |
| R | Back to the last checkpoint |
| Esc | Pause |

Wall runs, ledge climbs and cable grabs start by themselves: jump at them and hold W.

Browsers reserve Ctrl + W for closing the tab. The game blocks that in fullscreen where the browser allows it
(Chrome and Edge). In a normal window, slide with C; the browser asks before closing a tab in the middle of a run.

## Code map

- `src/game` - main loop, run state, input, settings, renderer
- `src/player` - body physics, movement state machine, parkour moves, camera, visible body
- `src/world` - level data, collision, checkpoints, meshes, city, sky, materials
- `src/ui`, `src/audio`, `src/styles` - HUD and menus, synthesised sound, CSS
- `tests` - route bot and checks

Movement values are in `TUNING` in `src/player/PlayerTypes.ts`. The course is plain data in `src/world/Level.ts`;
run `npm test` after changing either one.
