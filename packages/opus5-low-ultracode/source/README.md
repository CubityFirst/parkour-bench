# ROOFTOP FLOW

A first-person parkour game for the browser — sprint, slide, vault and wall-run
across a bright white rooftop city. Built with **Three.js + TypeScript + Vite**,
no external models, no textures on disk, no backend.

![in-game](docs/screenshot.png)

---

## Running it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default <http://localhost:5173>) and click
**START RUN**. The game asks for pointer lock; press **Esc** to release the
cursor at any time.

```bash
npm run build     # type-check (tsc --noEmit) + production bundle into dist/
npm run preview   # serve the production build
```

Requires a desktop browser with WebGL2 (Chrome, Firefox or Edge).

---

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Shift` | Sprint |
| `Space` | Jump — hold for height, press again on a wall to jump off it |
| `Ctrl` / `C` | Slide |
| `E` | Vault / mantle |
| `R` | Respawn at the last checkpoint |
| `Esc` | Pause |

Mouse sensitivity and a **camera motion** slider (head bob, roll, FOV kick,
landing dip — all the way down to zero) are on the main menu and the pause menu,
and are saved to `localStorage` along with your best time.

---

## The level

One continuous route, roughly 700 m of rooftops running along +X. A clean run is
about **63 seconds**; a first run with mistakes lands comfortably inside the
60–120 s window. Eight checkpoints; falling respawns you at the last one.

| Section | What it teaches / tests |
|---|---|
| 1 — Tutorial | Running, sprinting, vaulting a red barrier, sliding under a duct, a short 4 m gap |
| 2 — Rooftop jumps | Three 6 m gaps, one with a 1.5 m step up |
| 3 — Slide corridor | Three low ducts in a row; momentum must be carried through all of them |
| 4 — Wall run | A 22 m gap that no jump can clear, with a red wall down the right-hand side |
| 5 — Combination | Vault → slide → jump → a second wall run, this one on the left |
| 6 — The run home | Cluttered rooftops, a third wall run, then four quick gaps to the finish gate |

**Runner Vision.** Red means *route*: jump pads at every gap edge, chevrons
pointing the way, the vaultable centre of each barrier, the wall-run faces, the
duct frames and the finish gate. Grey means *not that way* — the wings of each
barrier are too tall to vault, and the two dead-end lips before the wall runs are
blocked by waist-high concrete so the only opening is the red ledge beside the
wall.

---

## How it is put together

```
src/
  main.ts                    entry point + WebGL failure message
  game/
    Game.ts                  renderer, scene, lights, fixed-timestep loop, glue
    GameState.ts             phase, run timer, best time, persisted settings
  player/
    PlayerController.ts      the movement state machine (the core of the game)
    PlayerPhysics.ts         all tuning constants + acceleration/friction helpers
    ParkourSystem.ts         wall running, vaulting, ledge mantling
    FirstPersonCamera.ts     yaw/pitch + bob, roll, FOV, landing dip, wall tilt
    PlayerBody.ts            first-person arms and feet
    Input.ts                 keyboard + pointer lock
  world/
    CollisionWorld.ts        AABB broadphase grid + collide-and-slide resolution
    Level.ts                 the whole level, built from a small set of helpers
    CityGenerator.ts         instanced background skyline + procedural sky shader
    Checkpoints.ts           checkpoint chain and respawn
    Materials.ts             shared palette, procedural canvas textures
  ui/
    HUD.ts                   timer, speedometer, state tag, toasts, hints
    Menu.ts                  main menu, pause, finish screen
  audio/
    AudioManager.ts          every sound synthesised with the Web Audio API
  styles/main.css
```

### Movement

Physics runs on a **fixed 1/120 s timestep** accumulated independently of the
render loop, so jump heights and gap distances are identical at 30 fps and at
240 fps. Rendering interpolates nothing — at 120 Hz it does not need to.

Acceleration is Source-engine style: input only accelerates *along* the wish
direction up to the speed cap, so momentum perpendicular to the stick is
preserved. That is what makes air control feel like steering a body rather than
driving a cursor. Jumps have **coyote time** (0.13 s), **jump buffering**
(0.14 s) and variable height (holding `Space` lightens gravity while rising).

The numbers are chosen so the level can be reasoned about:

```
rise time        = JUMP_SPEED / GRAVITY = 8.6 / 24  ≈ 0.36 s
flat airtime                                        ≈ 0.72 s
sprint jump distance = 11.5 × 0.72                  ≈ 8.2 m     (gaps are 6 m)
```

### Collision

Everything in the world is an axis-aligned box in a uniform XZ grid. The player
is a vertical AABB moved **axis by axis**, with each axis substepped so no step
exceeds 40 % of the player's radius — sprinting into a thin railing cannot
tunnel through it. Axis-separated resolution gives collide-and-slide for free:
running into a wall at an angle keeps the tangential speed.

### Parkour

- **Wall running** — attaches when airborne, fast enough, travelling along a
  nearby vertical face and holding forward. Attachment is deliberately forgiving
  (a ~2.5 m band) and the player is then pulled flush to the wall, so the gap is
  a *close* rather than a leap of faith. Gravity during the run is a constant,
  heavily reduced 3.2 m/s² with a floor on descent speed, which makes the arc a
  fixed quantity the level is designed around: ~2.2 m of drop over a full 1.9 s
  run. Each wall can only be used once per airtime, so there is no way to climb
  a single wall forever.
- **Vaulting** fires on `E`, and automatically when sprinting into something low
  enough — demanding a frame-perfect key press to keep flow going would be a
  worse game.
- **Mantling** is automatic when drifting into a ledge at head height while
  falling, which doubles as a safety net on slightly short wall-run landings.

Vault and mantle are short scripted interpolations rather than simulated pushes.
That is intentional: they land identically every time, which matters far more
here than simulation purity.

### Rendering

One `BoxGeometry` instance is shared by every mesh in the level; materials are a
fixed library of eleven. The background city — roughly 370 towers — is three
`InstancedMesh` draw calls, generated from a seeded PRNG so the skyline is
identical every run. The sky is a single gradient shader on an inverted sphere
with a sun bloom term, and all surface detail (concrete grain, window bands,
grating) is drawn into canvas textures at startup. The shadow frustum is a tight
2048² box that follows the player.

### Audio

No files. Footsteps, landings and slides are filtered noise bursts over a shared
brown-noise buffer; jumps, checkpoints and the finish fanfare are short
oscillator blips; sprint wind is a continuously running band-passed noise loop
whose gain and cutoff track the player's speed.

---

## Verification

The level was validated by driving `PlayerController.fixedUpdate` directly with
a scripted input autopilot through the whole route: it completes in **63.1 s
with zero falls**, hitting all eight checkpoints. `npm run build` type-checks
clean under `strict` with `noUnusedLocals`/`noUnusedParameters`.
