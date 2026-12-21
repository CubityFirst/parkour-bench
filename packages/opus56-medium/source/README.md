# PARAPET

A first-person rooftop running game for desktop browsers. One course, fifteen rooftops, six checkpoints and a clock. Built with Three.js, TypeScript and Vite; all art and sound is generated in code.

## Run it

Needs Node 22.18 or newer.

```bash
npm install
npm run dev
```

Open the address Vite prints and press **Start game**.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built game |
| `npm run verify` | Run the real physics over the real course without a browser |

## Controls

| Key | Action |
|---|---|
| WASD, mouse | Move, look |
| Shift | Sprint |
| Space | Jump (hold for height), leap off a wall, let go of a cable |
| C or Ctrl | Slide, crouch, roll out of a big drop |
| E | Vault, grab a cable from the ground |
| R | Back to the last checkpoint |
| Esc | Pause |

Wall runs, ledge climbs and cables start on their own when you jump at them holding W.

Ctrl + W closes a browser tab, and a page can only prevent that in fullscreen in Chrome and Edge. The game starts in fullscreen for that reason. In a window or in Firefox, slide with C.

## Where things are

- `src/player/config.ts`: every movement number.
- `src/player/`: controller, swept collision, move detection, camera, visible arms and legs.
- `src/world/Course.ts`: the course as plain data, shared by rendering, physics and `verify`.
- `src/world/`: collision grid, materials, sky, background city, checkpoints.
- `src/game/`: main loop, run state. `src/ui/`: HUD and menus. `src/audio/`: synthesised sound.
- `scripts/verify-course.ts`: completes the course at several takeoff timings and step rates, checks each mechanic, and fuzzes collision.

Physics runs at a fixed 120 Hz and is interpolated for display. After changing a movement number or the course, run `npm run verify`.
