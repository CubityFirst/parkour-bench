# Parapet

A first-person rooftop running game for desktop browsers. One continuous route across a white city: sprint, jump, slide, vault, wall-run, climb and ride a cable to the red arch.

Built with Three.js, TypeScript and Vite. All geometry, textures, sky and sound are generated in code; the only asset is the bundled Archivo typeface.

## Run it

Needs Node 20.19 or newer.

```bash
npm install
npm run dev
```

Open the address Vite prints. To build for hosting, run `npm run build` and serve `dist/` (it works from any sub-path). `npm run preview` serves the build locally.

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint (hold) |
| Space | Jump; hold for more height |
| Ctrl or C | Slide while running |
| E | Vault low obstacles; climb a ledge from standing |
| R | Back to the last checkpoint |
| Esc | Pause and free the mouse |

- **Wall run:** jump beside a wall and keep holding W. Space leaps off.
- **Climb:** hold W into a ledge while airborne.
- **Cable:** jump at it to grab on. Space or slide lets go.
- **Flow:** the red line under the timer. Linking moves fills it and raises top speed; stopping drains it.

In a browser tab, Ctrl+W closes the tab, which is easy to hit when sliding with Ctrl while running. Playing in full screen (on by default) prevents this in Chrome and Edge. In Firefox, or in a window, use C to slide.

## Code layout

```
src/
  main.ts                    Entry point
  game/Game.ts               Phases, fixed-step loop, run timing, rendering
  game/GameState.ts          Settings, best run, time formatting
  input/InputManager.ts      Keyboard, mouse and pointer lock to movement intent
  player/Tuning.ts           Every movement number, in metres and seconds
  player/PlayerController.ts One step of movement
  player/PlayerPhysics.ts    Running, sliding, jumping, landing
  player/ParkourSystem.ts    Wall run, vault, climb, cable
  player/FirstPersonCamera.ts, PlayerBody.ts
  world/CollisionWorld.ts    Axis-aligned solids and ramps in a grid
  world/Course.ts            The level, section by section
  world/CourseBuilder.ts     Roofs, ducts, markers and other pieces
  world/CityGenerator.ts     Surrounding city and skyline
  world/Level.ts             Turns the above into a scene
  render/                    Sky and haze, materials, geometry, post-processing
  ui/, audio/, styles/
tests/                       Movement checks and a full-route autopilot
```

Movement runs at a fixed 120 steps per second and is interpolated for display, so it behaves the same at any frame rate.

## Tests

```bash
npm test
```

Covers each move in isolation, collision under random input, and an autopilot that finishes the whole course using only normal controls, including with early and late timing. After changing `Tuning.ts` or `Course.ts`, run this to confirm the route still works.
