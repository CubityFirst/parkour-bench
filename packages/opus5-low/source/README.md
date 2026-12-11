# ROOFTOP FLOW

A first-person parkour run across the rooftops of a bright, minimalist city.
Sprint, slide, vault and wall-run your way through six sections and beat your
best time.

Built with **Three.js + TypeScript + Vite**. No backend, no external assets —
every mesh, material, sky and sound effect is generated at runtime.

## Running it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default <http://localhost:5180>) in a desktop
browser, click **START RUN**, and allow the pointer lock.

```bash
npm run build     # type-check + production bundle into dist/
npm run preview   # serve the production build
```

Requires a browser with WebGL 2 — current Chrome, Firefox or Edge.

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump (hold for height, press again on a wall to jump off) |
| `Ctrl` / `C` | Slide |
| `E` | Vault the obstacle ahead |
| `R` | Respawn at the last checkpoint |
| `Esc` | Pause / release the mouse |

Mouse sensitivity, reduced camera motion and sound are in the main menu and
the pause menu; they persist in `localStorage` along with your best time.

## How to run it well

Speed is distance. Sprinting gives a flat jump of about 6.8 m, which is what
every gap is sized against — so arrive at each red take-off lip at full speed
rather than stopping to line the jump up.

- **Sliding** boosts you above sprint speed and bleeds off slowly, so a slide
  into a jump is the fastest way across a gap. You can jump straight out of a
  slide and keep the boost, and holding `Ctrl` as you land chains into a new one.
- **Wall running** needs you airborne, moving over ~5.5 m/s, and travelling
  roughly along the wall. Jump into the red band and hold your line; the run
  holds your height for up to 1.45 s. `Space` kicks you off the wall.
- **Vaulting** (`E`) carries your momentum over an obstacle. The crosshair
  turns red when something ahead is vaultable.
- Low ledges mantle automatically when you're falling just below them.

Red means *route*: take-off lips, wall-run bands, vault crates, lane stripes
and the finish gate. Everything else is scenery.

## The level

| Section | What it teaches |
|---|---|
| 01 Warm-up | Running, sprinting, a vault crate, a slide tunnel |
| 02 Rooftop jumps | Sprint jumps between three buildings |
| 03 Slide | Three ventilation ducts to slide under without losing speed |
| 04 Wall run | A 12 m gap crossable only by running the red wall |
| 05 Combination | Vault, jump, slide, then a right-hand wall run |
| 06 Final sprint | Three quick gaps into the red finish gate |

Six checkpoints along the way; falling off respawns you at the last one. A
clean run takes roughly 60–90 seconds.

## Architecture

```
src/
  main.ts                     entry point, WebGL failure fallback
  game/Game.ts                renderer, scene, lighting, fixed-timestep loop
  game/GameState.ts           phase, run timer, persisted settings & best time
  player/PlayerController.ts  movement state machine and all tuning constants
  player/PlayerPhysics.ts     swept-AABB mover with sub-stepping
  player/ParkourSystem.ts     wall / vault / ledge geometric probes
  player/FirstPersonCamera.ts look angles, head bob, FOV, roll, landing dip
  player/PlayerBody.ts        procedural first-person arms and feet
  player/Input.ts             keyboard + mouse state
  world/Level.ts              the hand-authored level
  world/CollisionWorld.ts     static AABBs, spatial hash, ray/overlap queries
  world/CityGenerator.ts      instanced background skyline
  world/Materials.ts          shared geometry, materials, sky, environment map
  world/Checkpoints.ts        checkpoint volumes and progression
  ui/HUD.ts  ui/Menu.ts       in-game overlay and DOM screens
  audio/AudioManager.ts       Web Audio synthesised sound effects
  styles/main.css             HUD and menu styling
```

### Notes on the implementation

**Fixed timestep.** Movement runs at a fixed 120 Hz step accumulated against
the frame time, so jump heights and gap distances are identical at 30 or 144
FPS. Rendering, mouse look and camera effects run per frame. A stalled tab
drops its backlog rather than fast-forwarding the player through geometry.

**Collision.** Everything solid is an axis-aligned box in a uniform spatial
hash. The player is a box resolved one axis at a time (Y, then X, then Z),
with each move split into sub-steps no larger than half the player radius —
at sprint speed that makes tunnelling through thin walls impossible. Small
lips up to 0.42 m are stepped over automatically so parapets and deck markings
never trip you.

**Wall running.** `rayHorizontal` returns the outward face normal, which the
controller uses to snap the player to a fixed stand-off from the wall on
attach. Without that snap, whether a run took depended on landing inside a
~20 cm band, which read as the mechanic being unreliable rather than as a
missed input.

**Movement tuning** lives entirely in the constants at the top of
`PlayerController.ts`. The level is designed around those numbers, so changing
one means re-checking the gaps in `Level.ts`.
