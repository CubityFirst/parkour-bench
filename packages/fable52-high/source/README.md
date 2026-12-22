# FLEETFOOT

A first-person rooftop parkour game for the desktop browser. Sprint, jump, slide, vault and
wall-run one continuous line across a bright white city, from the warm-up roof to the red gate.

Built with Three.js, TypeScript and Vite. Everything is procedural: no models, textures or audio
files are downloaded, and there is no backend.

## Run it

```bash
npm install
npm run dev
```

Open the address Vite prints (http://localhost:5173 by default), press **Start Run** and click
the view if the browser asks to capture the mouse.

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type-checks, then builds to `dist/` |
| `npm run preview` | Serves the production build |
| `npm run test:route` | Headless course and physics check (see below) |

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint (or set Sprint to *Always* in the menu) |
| Space | Jump. Hold for height, tap for a short hop. Leaps off a wall mid wall-run |
| C or Ctrl | Slide. Crouches when slow |
| E | Vault low obstacles, climb ledges |
| R | Restart from the last checkpoint |
| Esc | Pause and release the mouse |

Windowed browsers reserve Ctrl+W for closing the tab, so **C** is the safer slide key. The game
asks for confirmation before the tab closes mid-run, and the Fullscreen button captures those
shortcuts where the browser allows it.

## How to move

- **Red marks the line.** Ducts to vault, slots to slide through, walls to run, ledges to grab,
  pads to jump from. A faint red column of light stands over the next checkpoint.
- **Wall-run:** jump alongside a red wall and keep holding W. Gravity eases off for about two
  seconds. Space leaps away from the wall; letting the run fade also carries you across.
- **Ledges:** if a jump comes up short and the edge is within reach, you pull yourself up.
- **Slides** carry your sprint speed and add a small burst. Hold slide through a landing to roll
  the momentum straight into the ground. Jumping out of a slide keeps the speed.
- Jumps are buffered and forgiven for a moment after leaving an edge, and an early **E** is
  remembered for a few strides.

## The course

Six sections with a checkpoint after each. Expect a first clean run to land around 60 to 100 seconds; the
scripted reference line finishes in about 48.

1. **Warm-up** - sprint, vault a duct, slide under a vent housing, clear a short gap.
2. **Gaps** - rooftop jumps, a turn, a narrow beam, a ledge to pull up onto, two stepping stacks.
3. **Undercut** - four vent housings with slide slots in different places.
4. **The Wall** - a 14 m gap that only the wall-run crosses.
5. **Link-up** - vault, raised deck, wall-run on the other side, land into a slide.
6. **Home stretch** - five descending roofs and the finish gate.

Your best time is stored in the browser.

## Settings

Mouse sensitivity, volume, camera motion (Full or Reduced, which tones down head bob, tilt,
landing dips and the speed field of view) and sprint mode. Settings persist locally.

Render quality steps down automatically (shadow resolution, pixel ratio) if frames stay slow.

## Project layout

```
src/
  main.ts                    entry point
  game/Game.ts               renderer, fixed 120 Hz loop, game flow
  game/GameState.ts          phases, settings, best time, run stats
  game/Input.ts              keyboard and mouse with latched key edges
  player/MovementConfig.ts   every movement tuning value
  player/PlayerController.ts movement state machine (ground, air, slide, wall-run, vault)
  player/PlayerPhysics.ts    swept box collision, stepping, ground checks
  player/ParkourSystem.ts    wall and ledge detection, vault and climb planning
  player/FirstPersonCamera.ts camera effects
  player/PlayerBody.ts       arms, legs and the runner's shadow
  world/LevelData.ts         the course as plain data
  world/Level.ts             course meshes, lighting, checkpoint markers
  world/CityGenerator.ts     background city
  world/CollisionWorld.ts    static box colliders on a grid
  world/Checkpoints.ts       checkpoint progress
  world/Materials.ts         procedural textures and materials
  world/GeometryBatcher.ts   merges the level into one mesh per material
  world/Sky.ts               sky dome, clouds, environment map
  ui/HUD.ts, ui/Menu.ts      overlay and menus
  audio/AudioManager.ts      synthesised sound
scripts/
  route-bot.ts               scripted runner
  route-check.ts             headless course and physics check
```

The player simulation and the level description have no rendering or DOM dependencies, so the
same code runs in the browser and in Node.

## Checking the course

`npm run test:route` runs the real player controller through the real level collision with a
scripted runner. It fails if the course cannot be finished, if a checkpoint is missed, if any
parkour move goes unused, if a 400 m/s body passes through a 5 cm wall, if a long fall passes
through the floor, or if jump distance depends on the physics step rate.

Appending `?debug` to the URL exposes `window.__fleetfoot` with `debugStep`, `debugTeleport` and
`debugState` for automated browser checks.
