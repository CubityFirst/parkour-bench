# ROOFTOP FLOW

A first-person rooftop parkour game for the browser, built with Three.js, TypeScript and Vite.
You sprint, jump, slide, vault, wall-run and climb across a bright white city of rooftops, red
traversal accents and blue glass towers, from the start line to a red finish gate.

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`), click **START GAME** and the mouse is captured.

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Type-checks (`tsc --noEmit`) and builds a static bundle to `dist/` |
| `npm run preview` | Serves the built bundle |
| `npm run typecheck` | Type-check only |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint (hold) |
| Space | Jump (hold for a higher jump), vault when close to a low obstacle, kick off walls |
| Ctrl / C | Slide (while running) |
| E | Vault / climb |
| R | Restart from the last checkpoint |
| Esc / P | Pause (frees the mouse) |

Browsers reserve **Ctrl+W** (close tab), so **C** is the safer slide key. If you enable
*Fullscreen + key lock* in the menu, supported browsers (Chrome and Edge) also let Ctrl be used safely.

### Moves

- **Sprint jumps**: horizontal momentum carries through the air. A flat sprint jump covers about 6 m.
- **Slide**: press Ctrl/C while running. You keep your speed, the camera drops and you fit under
  ducts about 1 m off the floor. You can jump out of a slide. If there's no room to stand when
  the slide ends, you crouch-walk out.
- **Wall run**: sprint, jump beside a **red wall** and hold **W**. Gravity is reduced for about
  1.5 s. Press **Space** to kick off. Each wall can be used once until you land.
- **Vault**: press **E** (or Space right in front of it) at a waist-high obstacle to hop over it
  without losing speed. Tall walls can't be vaulted.
- **Ledge climb**: jump at a ledge and keep holding **W** to pull yourself up. You can also climb
  chest-high ledges from the ground with Space or E. The crosshair turns into a red ring when a
  vault or ledge is in reach.

## The level

There is one continuous route of about 400 m, in six sections with a checkpoint at the start of each:

1. **Movement**: open rooftop with a vault box, a slide duct and a short gap
2. **Rooftop jumps**: drops and rises between rooftops, then a narrow bridge
3. **Slide**: low red ducts and a vent tunnel
4. **Wall run**: a 12 m gap beside a red wall
5. **Combination**: vault, then jump, slide, a second wall run and a ledge climb
6. **Final sprint**: a chain of jumps down to the red finish gate

Falling below the rooftops respawns you at the latest checkpoint. Your best time is saved in `localStorage`.
A clean run takes about 45 s; a typical first run takes 60–120 s.

## Settings

Main and pause menu: mouse sensitivity, camera motion (*Reduced* tones down head bob, roll, FOV
kick and landing dip), field of view, volume, bloom, and fullscreen with key lock.

## Architecture

```
src/
  main.ts                    boot + error screen
  game/Game.ts               renderer, post-processing, fixed-timestep loop, state flow, events → audio/camera/HUD
  game/GameState.ts          phases, settings + best-time persistence, time formatting
  game/Input.ts              keyboard / pointer-lock mouse state (edge + held), test injection hook
  player/PlayerPhysics.ts    AABB body, sub-stepped axis-separated collision, step-up, ground snap
  player/PlayerController.ts movement state machine: ground / air / slide / wallrun / vault / mantle
  player/ParkourSystem.ts    geometric queries: wall detection, vault planning, ledge planning, scripted paths
  player/FirstPersonCamera.ts eye height, head bob, FOV, roll, wall tilt, landing spring, action nods
  player/PlayerBody.ts       stylised first-person arms/legs drawn in an overlay pass
  world/CollisionWorld.ts    AABB solids + uniform grid broad phase
  world/Level.ts             the hand-built route (geometry merged per material + collision)
  world/Checkpoints.ts       checkpoint beacons, trigger zones
  world/Materials.ts         procedural world-space facade / roof shaders (no texture files)
  world/Sky.ts               gradient sky dome, clouds, sun + shadow-following, fog, PMREM env map
  world/CityGenerator.ts     deterministic instanced background city
  ui/HUD.ts, ui/Menu.ts      DOM HUD and menus
  audio/AudioManager.ts      procedural Web Audio sound effects
  styles/main.css
```

### Physics notes

- The simulation runs at a **fixed 120 Hz** with an accumulator. Rendering interpolates between
  the last two states, so jumps and landings behave the same at any frame rate.
- The world is made of axis-aligned boxes. Movement is resolved one axis at a time, in sub-steps
  of at most 12 cm (about a third of the player radius), so fast movement can't tunnel through geometry.
- Coyote time (0.12 s), jump buffering (0.16 s), variable jump height (extra gravity once you
  release Space while rising) and landing friction only on heavy drops keep movement forgiving
  and quick.
- Vaults and mantles follow a scripted path that is checked for clearance first, so they can't
  clip through geometry. Afterwards the collider is restored, or you crouch if there's no headroom.

### Testing hook

`window.__game` exposes a small deterministic API for headless testing: `start()`,
`teleport(x,y,z,yaw)`, `simulate(seconds, {forward, strafe, sprint, jump, slide, press, yaw})`
and `state()`. It steps the fixed simulation synchronously, so no real input devices are needed.
