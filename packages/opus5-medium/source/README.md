# ROOFTOP FLOW

A first-person rooftop parkour game for the browser — bright white architecture,
blue sky, red route markers, and a momentum-based movement system you can chain
sprints, slides, vaults and wall runs through.

Built with **Three.js + TypeScript + Vite**. No engine, no backend, no downloaded
assets: every mesh, material, sound and texture is generated at runtime.

---

## Running it

```bash
npm install
npm run dev
```

Vite prints a local URL (default <http://localhost:5173>) and opens it. Click
**START RUN**, then click the canvas if the pointer ever unlocks.

```bash
npm run build      # typecheck + production bundle into dist/
npm run preview    # serve the production build
npm run typecheck  # tsc --noEmit only
```

Requires Node 18+ and a desktop browser with WebGL2 (Chrome, Firefox, Edge).

---

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump — hold for height, press again on a wall to leap off |
| `Ctrl` / `C` | Slide |
| `E` | Vault / mantle (both also trigger automatically) |
| `R` | Restart from the last checkpoint |
| `Esc` | Pause / release the mouse |

---

## The movement system

All of it runs on a **fixed 120 Hz timestep** so behaviour is identical at any
frame rate, with a swept-AABB body resolved axis by axis in substeps (fast
movement cannot tunnel through geometry).

- **Running** — Quake-style directional acceleration, so momentum is preserved
  rather than reset every time you change direction. 6.2 m/s walking,
  11.2 m/s sprinting.
- **Jumping** — 9.25 m/s launch under 26 m/s² gravity: a sprint jump covers
  about **8 m** of flat ground. Releasing `Space` early cuts the rise.
  Coyote time (0.14 s) and jump buffering (0.16 s) make edges forgiving.
- **Air control** — you can fully redirect your momentum mid-air, but never
  *create* it: horizontal speed is clamped to whatever you left the ground with.
- **Sliding** — gives a 1.22× speed boost, decays with low friction, shrinks the
  collision box to 0.95 m so you fit under the red ducts, and you can jump out of
  it with all the momentum intact. If a low ceiling blocks standing up you
  crouch-walk out instead of getting stuck.
- **Wall running** — attaches to a vertical surface beside you while airborne
  and moving parallel to it above 6.6 m/s. Gravity ramps back in over 1.55 s so
  every wall run ends in a controlled arc, you can leap off with `Space`, and the
  same wall cannot be re-used until you touch the ground again.
- **Vaulting** — scans ahead for a low obstacle with a reachable top, clear air
  above and a far side within reach, then arcs you over it on a Bézier path with
  your speed handed back on the other side. Fires automatically at sprint speed.
- **Ledge recovery** — the same scan, for lips between 0.15 m and 2.0 m above
  your feet. Jumps that fall just short get caught instead of dropped.

Camera feedback — head bob, landing dip, strafe roll, wall-run tilt, speed FOV
and a vault flourish — all scales with the **Camera motion** slider, down to zero.

---

## The level

One continuous route, ~470 m of rooftops in six sections, each ending in a
checkpoint gate. Falling respawns you at the last one with velocity cleared.

1. **Tutorial** — a wide roof with a vault obstacle, a slide duct and the first gap.
2. **Rooftop jumps** — four roofs at different heights, 5.5–6.6 m apart.
3. **Slide run** — a long roof under four red ducts, chained at speed.
4. **Wall run** — a 13 m gap that no jump can cross, with a red wall beside it.
5. **Combination** — vault, slide, a second (mirrored) wall run, then three
   stepping-stone pillars.
6. **Final sprint** — three roofs and a red finish gate.

Every required gap was verified clearable by a plain sprint jump from the edge
(no ledge grab needed); required rises are kept at 0.4 m because a jump that
gains 1.2 m only carries 6.1 m instead of 8 m.

**Runner vision:** red is used only where it means something — vault obstacles,
slide ducts, wall-run surfaces, take-off strips, direction chevrons, checkpoint
bands and the finish gate. The rest of the city stays white, grey and glass.

---

## Architecture

```
src/
  main.ts                    entry point
  game/
    Game.ts                  renderer, scene, fixed-timestep loop, triggers
    GameState.ts             settings + best time persistence, run stats
  player/
    PlayerController.ts      state machine and all movement tuning
    PlayerPhysics.ts         swept-AABB body with step-up
    ParkourSystem.ts         vault / mantle / wall-run detection
    FirstPersonCamera.ts     yaw-pitch plus every procedural camera effect
    PlayerBody.ts            low-poly first-person arms
    Input.ts                 keyboard + pointer lock
  world/
    Level.ts                 the six sections, laid out around the jump numbers
    CollisionWorld.ts        AABB colliders in a uniform grid
    CityGenerator.ts         instanced background skyline
    Materials.ts             shared palette + mesh/collider builder
    Props.ts                 ducts, vents, railings, towers, markers
    Checkpoints.ts           ordered triggers and their gates
    Sky.ts                   gradient + cloud sky shader, sun, PMREM environment
  ui/        HUD.ts, Menu.ts
  audio/     AudioManager.ts procedural Web Audio effects
  styles/    main.css
```

**Performance** — ~730 draw calls and ~23 k triangles per frame: one shared unit
cube scaled per prop, a single instanced mesh per background building type, a
player-following shadow frustum, pixel ratio capped at 1.75, and bloom that can
be switched off in Settings.
