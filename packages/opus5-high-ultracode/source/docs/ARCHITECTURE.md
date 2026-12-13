# ROOFTOP FLOW — module contract

This document is the single source of truth for module boundaries. Every file below
has a fixed public API. Implement **only** the files you are assigned; import the rest.

## Ground rules

- **TypeScript, `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitOverride`.**
  Unused imports/params are hard compile errors. Prefix intentionally unused params with `_`.
- **Imports must carry the `.ts` extension**: `import { Vec3 } from '../core/Vec3.ts';`
  (`allowImportingTsExtensions` is on). `three` is imported as `import * as THREE from 'three';`
- **three.js is `^0.180`.** Use `renderer.outputColorSpace = THREE.SRGBColorSpace`,
  `THREE.ACESFilmicToneMapping`, `material.color` values are sRGB hex. No post-processing
  passes from `examples/jsm` unless you also keep the build dependency-free (they are
  bundled with three, so `three/examples/jsm/...` is allowed, but prefer not to).
- **No external assets.** No image/audio/model files, no network requests, no fonts beyond
  system/CSS-defined font stacks. Everything procedural.
- **No `any`.** No `@ts-ignore`. No `document.requestFullscreen`, no `navigator.keyboard.lock`.
- Physics/collision code must not import `three` (it runs head-less in tests). Rendering code may.
- Deterministic: never call `Math.random()` at construction time — use `makeRng(seed)` from
  `core/MathUtils.ts` so the city is identical on every load.

## Already written (do not modify)

| File | Contents |
|---|---|
| `src/core/Constants.ts` | every tunable value; read it before tuning anything |
| `src/core/MathUtils.ts` | `clamp lerp damp moveTowards smoothstep easeOutCubic easeInOutSine angleDelta hash01 makeRng formatTime` |
| `src/core/Vec3.ts` | mutable vector used by physics |
| `src/core/Input.ts` | `Input` class, actions: `forward back left right jump sprint slide vault restart` |
| `src/world/CollisionWorld.ts` | AABB world + broadphase + `moveBox` / `raycast` / `overlapBox` / `boxFits` / `groundUnder` / `floorBelow` |
| `src/game/GameState.ts` | `GamePhase`, `Settings`, settings + best-time persistence, `PlayerEvents` |
| `src/player/PlayerState.ts` | `MoveMode`, `Stance`, `PlayerState`, `createPlayerState()`, `forwardX/Z`, `rightX/Z` |
| `src/world/Materials.ts` | `MaterialLibrary` - all shared materials, procedural textures, `box()`/`cylinder()` helpers, shared `unitBox`/`unitCylinder`/`unitPlane` geometries |

### CollisionWorld quick reference

```ts
const F_SOLID = 1, F_WALLRUN = 2, F_NO_CLIMB = 4, F_PASSTHROUGH = 8;
const DEFAULT_FLAGS = F_SOLID | F_WALLRUN;

world.addBox(minX,minY,minZ, maxX,maxY,maxZ, flags?, tag?): Collider
world.addBoxCS(cx,cy,cz, sx,sy,sz, flags?, tag?): Collider   // centre + full size
world.build(): void
world.moveBox(pos: Vec3 /* FEET, mutated */, radius, height, delta: Vec3, wasGrounded, allowStepUp?): MoveResult
world.raycast(ox,oy,oz, dx,dy,dz, maxDist, mask?): RayHit | null
world.overlapBox(minX,minY,minZ,maxX,maxY,maxZ, mask?): Collider[]
world.boxFits(feetX,feetY,feetZ, radius, height): boolean
world.groundUnder(pos: Vec3, radius, tol): Collider | null
world.floorBelow(x,y,z, radius, maxDrop): number | null

interface MoveResult { grounded; groundCollider: Collider|null; ceiling; walls: WallContact[]; blocked; stepped }
interface WallContact { nx: number; nz: number; collider: Collider }  // normal points toward the player
interface RayHit { distance; collider: Collider; nx; ny; nz }
```

**Player position is the FEET position** (centre of the bottom face of the collision box).
The collision box is `radius`-half-width on X and Z and `height` tall upward from the feet.

---

## World coordinate conventions

- `+X` is the **primary direction of travel** through the level. The player starts near
  `x = 0` and finishes near `x = 430`.
- `+Y` is up. Playable rooftops live between `y = 36` and `y = 62`.
- `+Z` is lateral. Playable geometry stays within `|z| <= 70`.
- Background city occupies `x ∈ [-700, 1100]`, `z ∈ [-700, 700]`, and must leave a clear
  corridor around the playable route (no background building within 55 m of the route spine).
- `yaw = 0` means looking down `+X`. Forward is `(cos yaw, 0, sin yaw)` and the camera uses
  `rotation.y = -(yaw + PI/2)`, which puts **`+Z` on the right of the screen**. Yaw therefore
  increases turning **right**, and the right vector is `forward x up = (-sin yaw, 0, cos yaw)`.
  An earlier draft of this document had both of those backwards; that single error mirrored
  A/D strafing, mouse look, `wallSide`, the camera roll, the HUD wall indicator and the view
  model's reaching arm simultaneously, and no amount of internally-consistent physics testing
  catches it. `tests/browser-smoke.mjs` now asserts the handedness directly.

---

## Files to implement

### A. `src/player/PlayerPhysics.ts`, `src/player/ParkourSystem.ts`, `src/player/PlayerController.ts`

```ts
// PlayerState.ts is ALREADY WRITTEN. Import from it, do not redeclare:
//   import { createPlayerState, forwardX, forwardZ, rightX, rightZ,
//            type MoveMode, type PlayerState, type Stance } from './PlayerState.ts';
// For reference, PlayerState looks like this:
export interface PlayerState {
  position: Vec3;        // feet, authoritative
  prevPosition: Vec3;    // feet at the start of the last fixed step (render interpolation)
  velocity: Vec3;
  yaw: number;           // written by FirstPersonCamera, read by physics
  pitch: number;
  grounded: boolean;
  mode: MoveMode;
  stance: Stance;
  height: number;        // current collision height
  eyeHeight: number;     // smoothed eye offset above the feet
  speed: number;         // horizontal speed, m/s
  sprinting: boolean;
  wallSide: -1 | 0 | 1;  // -1 = wall on the player's left, +1 = right
  wallNormalX: number;   // unit normal pointing away from the wall
  wallNormalZ: number;
  wallRunTime: number;
  slideTime: number;
  airTime: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  /** 0..1, how far through a vault/mantle animation we are. */
  actionProgress: number;
  /** Distance fallen on the last landing, used for camera kick. */
  landImpact: number;
  events: PlayerEvents;
  /** Index of the most recently reached checkpoint. */
  checkpoint: number;
  alive: boolean;
}

export class PlayerController {
  readonly state: PlayerState;
  constructor(world: CollisionWorld, input: Input, settings: Settings);
  /** Hard reset: zeroes velocity and all parkour state. */
  respawn(x: number, y: number, z: number, yaw: number): void;
  /** One fixed physics step. `dt` is always FIXED_DT. */
  fixedUpdate(dt: number): void;
  /** True while a scripted move (vault/mantle) owns the player. */
  get inScriptedMove(): boolean;
}
```

Requirements — this is the most important module in the game:

- Fixed timestep only. No `performance.now()` inside.
- `prevPosition` is copied from `position` at the **start** of every `fixedUpdate`.
- Acceleration/friction model: build a `wishDir` from input in the yaw frame, accelerate
  towards `wishDir * targetSpeed` with `GROUND_ACCEL`, apply `GROUND_FRICTION` when there is
  no input. In the air use `AIR_ACCEL` scaled by `AIR_CONTROL` and **never increase** the
  horizontal speed beyond what the player had on take-off unless they are below `WALK_SPEED`
  (so momentum is preserved, not farmed).
- Variable jump height via the three gravity constants. Coyote time + jump buffering.
- Slide: entering requires `SLIDE_ENTRY_SPEED`; adds `SLIDE_BOOST` capped at `SLIDE_MAX_SPEED`;
  lowers collision height to `PLAYER_HEIGHT_SLIDE`; decays with `SLIDE_FRICTION`; exits on
  timeout / low speed / key release **only when `world.boxFits` says there is headroom**;
  jumping out of a slide is allowed and keeps the slide's speed.
- Wall run: probe left and right with `world.raycast` at `WALLRUN_PROBE_DIST`; require
  airborne, horizontal speed `>= WALLRUN_MIN_SPEED`, wall tall enough
  (`WALLRUN_MIN_WALL_HEIGHT` above the feet), collider has `F_WALLRUN`, and the player's
  look/motion direction within `WALLRUN_MAX_ANGLE` of the wall tangent. Project velocity onto
  the wall tangent, apply `WALLRUN_GRAVITY`, cap at `WALLRUN_MAX_TIME`, lock out re-latching
  the *same collider* for `WALLRUN_SAME_WALL_LOCKOUT` **until the player touches the ground**
  (this is the anti-infinite-wall-run rule — a different wall is always allowed).
- Vault (`E`, also auto-triggered when sprinting into a vaultable obstacle while holding
  forward): forward raycast finds a box with top between `VAULT_MIN_HEIGHT` and
  `VAULT_MAX_HEIGHT` above the feet and depth `<= VAULT_MAX_DEPTH`, with clear space on the
  far side. Interpolate the player over it in `VAULT_DURATION`, exit with at least
  `VAULT_EXIT_SPEED` forward.
- Mantle: when airborne/falling near a ledge whose top is between `MANTLE_MIN_HEIGHT` and
  `MANTLE_MAX_HEIGHT` above the feet with `MANTLE_CLEARANCE` of free space above it,
  smoothly place the player on top over `MANTLE_DURATION`.
- Scripted moves (vault/mantle) move the player along an interpolated path and must verify
  the destination with `world.boxFits` **before** starting, so they can never clip the player
  into geometry.
- Set `state.events` flags exactly once per occurrence. `footstep` fires on a distance-based
  cadence while grounded and moving.
- Never let `position`/`velocity` become NaN; if they do, snap back to the last safe spot.

`ParkourSystem.ts` holds the slide/wallrun/vault/mantle detection + state machines;
`PlayerPhysics.ts` holds the integrate/accelerate/friction/collide helpers;
`PlayerController.ts` owns `PlayerState` and orchestrates them. Split however is cleanest,
but all three files must exist and `PlayerController` must expose the API above.

### B. `src/player/FirstPersonCamera.ts`, `src/player/ViewModel.ts`

```ts
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  constructor(input: Input, settings: Settings);
  /** Consumes mouse delta and writes state.yaw / state.pitch. Call once per RENDER frame
   *  BEFORE the fixed physics steps. */
  updateLook(state: PlayerState, dt: number): void;
  /** Positions the camera, applies bob / roll / FOV / landing kick.
   *  `alpha` is the 0..1 interpolation factor between prevPosition and position. */
  updateTransform(state: PlayerState, dt: number, alpha: number): void;
  setAspect(aspect: number): void;
  resetSmoothing(state: PlayerState): void;   // after a respawn
}

export class ViewModel {
  readonly group: THREE.Group;   // added as a child of the camera
  constructor(settings: Settings);
  update(state: PlayerState, dt: number): void;
  dispose(): void;
}
```

- Mouse look at render rate, pitch clamped to `PITCH_LIMIT`, sensitivity from `settings`.
- Head bob (`HEADBOB_*`), strafe roll (`CAMERA_STRAFE_ROLL`), wall-run roll
  (`CAMERA_WALLRUN_ROLL`, towards the wall), slide roll, landing dip driven by
  `state.landImpact`, FOV from `FOV_BASE` + speed, vault/mantle camera arc.
- `settings.reduceMotion` must cut bob/roll/kick to near zero but keep FOV and look.
- `ViewModel`: simple low-poly white forearms/hands using shared `BoxGeometry`, visible
  during sprint (subtle arm swing), vault (both hands reach forward/down), wall run (one arm
  towards the wall), and a landing flex. Rendered on `layer 1` with a dedicated near-plane
  trick is **not** required — just keep the geometry small and close (0.3–0.6 m) and never
  let it cover the crosshair. Must be togglable off by `settings.reduceMotion === false`? No:
  always on, but very subtle.

### C. `src/world/Environment.ts`, `src/world/CityGenerator.ts`

`Materials.ts` is ALREADY WRITTEN - read it, use it, do not modify it. For reference:

```ts
export class MaterialLibrary {
  readonly roofWhite: THREE.Material;      // bright white rooftop deck
  readonly roofGravel: THREE.Material;     // slightly greyer roof variant
  readonly concrete: THREE.Material;       // parapets, kerbs
  readonly wallWhite: THREE.Material;      // building side walls (playable)
  readonly wallPanel: THREE.Material;      // panelled / ribbed wall
  readonly glass: THREE.Material;          // blue-tinted reflective glass
  readonly metalDark: THREE.Material;      // vents, grates, machinery
  readonly metalLight: THREE.Material;     // ducting, railings
  readonly red: THREE.Material;            // the Runner-Vision red
  readonly redDark: THREE.Material;
  readonly redEmissive: THREE.Material;    // finish marker / checkpoint pylons
  readonly grate: THREE.Material;          // dark perforated roof grate
  readonly skylight: THREE.Material;       // translucent white glass
  readonly cityWhite: THREE.Material;      // background buildings
  readonly cityGlass: THREE.Material;
  readonly cityDark: THREE.Material;
  readonly cityFar: THREE.Material;
  readonly unitBox: THREE.BoxGeometry;      // 1x1x1 centred, scale per mesh
  readonly unitCylinder: THREE.CylinderGeometry;  // r=0.5 h=1
  readonly unitPlane: THREE.PlaneGeometry;
  box(mat, cx, cy, cz, sx, sy, sz): THREE.Mesh;   // centre + full size, shadows on
  cylinder(mat, cx, cy, cz, radius, height): THREE.Mesh;
  dispose(): void;
}

// Environment.ts
export class Environment {
  constructor(scene: THREE.Scene, settings: Settings);
  /** Called once per render frame; drives nothing expensive. */
  update(dt: number, cameraPos: THREE.Vector3): void;
  /** The directional light, exposed so the level can size its shadow frustum. */
  readonly sun: THREE.DirectionalLight;
  setQuality(high: boolean): void;
  dispose(): void;
}

// CityGenerator.ts
export class CityGenerator {
  /** Builds the background skyline. All meshes are instanced/merged; must add
   *  NOTHING to the CollisionWorld. */
  constructor(materials: MaterialLibrary);
  readonly group: THREE.Group;
  dispose(): void;
}
```

Visual target (see `reference/ref-1-zipline.png`, `reference/ref-2-rooftop.png`):
bleached white rooftops under a strong sun, deep blue sky fading to a pale haze at the
horizon, blue-tinted glass towers, and small saturated red objects that read as route
markers. Sky must be a procedural gradient (shader or vertex-coloured dome) — no textures.
Fog colour `COLOR_FOG`, `FOG_NEAR`/`FOG_FAR` from Constants. Shadow map 2048 (1024 on low
quality), shadow camera sized to roughly 120 m around the player — the `Environment` should
re-centre the shadow camera on `cameraPos` each frame.

Background city: a few hundred buildings via **InstancedMesh** (3–4 instanced meshes total:
white block, glass tower, dark tower, rooftop cap), deterministic from `makeRng(1337)`,
with the clear corridor described above. Also include far "atmospheric" silhouettes and a
handful of red rooftop accents so the skyline reads as the same world.

### D. `src/world/Level.ts`, `src/world/Checkpoints.ts`

```ts
export interface CheckpointDef {
  index: number;
  name: string;              // shown in the HUD toast, e.g. "SECTION 2 - ROOFTOP JUMPS"
  spawnX: number; spawnY: number; spawnZ: number;
  spawnYaw: number;
  /** Axis aligned trigger volume, world space. */
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
}

export class Level {
  readonly group: THREE.Group;
  readonly collision: CollisionWorld;
  readonly checkpoints: CheckpointDef[];
  readonly finish: { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number };
  readonly start: { x: number; y: number; z: number; yaw: number };
  /** Below this Y the player is respawned. */
  readonly killY: number;
  /** Hint strings keyed by checkpoint index, shown briefly on arrival. */
  readonly hints: string[];
  constructor(materials: MaterialLibrary);
  /** Per-frame animation of level props (pulsing finish marker etc.). */
  update(time: number): void;
  dispose(): void;
}

export class CheckpointSystem {
  constructor(level: Level);
  /** Returns the newly reached checkpoint index, or -1. */
  test(x: number, y: number, z: number): number;
  readonly current: number;
  reset(): void;
  /** True when the player is inside the finish volume. */
  testFinish(x: number, y: number, z: number): boolean;
  update(dt: number): void;   // animates checkpoint pylons
}
```

**Level design brief** — exactly six sections along `+X`, target 60–120 s:

1. `x 0 → 60` — **tutorial roof**. Wide (z ±14). Low red crate to vault, one 4.5 m gap, a
   low red duct to slide under. Teach without text walls.
2. `x 60 → 150` — **rooftop jumps**. 3–4 roofs at different heights with gaps of
   **4.5–6.0 m** (max 6.0; the sprint jump covers ~7.1 m). Red parapet caps mark take-offs.
3. `x 150 → 220` — **slide gauntlet**. A roof with a row of low red ventilation ducts with
   `0.95 m` clearance underneath (standing height is 1.8, slide height 0.9) and side walls
   that funnel you. Momentum must survive.
4. `x 220 → 285` — **wall run**. A gap of **11.5 m** (impossible to jump) with a long red
   wall-run surface along one side (`F_SOLID | F_WALLRUN`, at least 14 m long, 5 m tall,
   its face flush with the run line) and a landing roof with generous depth.
5. `x 285 → 370` — **combination**. Sprint → vault a red barrier → wall run a short wall →
   land → slide under a duct → jump a 5.5 m gap. Add a mantle-able 2.0 m ledge.
6. `x 370 → 440` — **final sprint**. Narrow bridge, two quick 5 m gaps, finish on a roof
   with a tall glowing red finish gate spanning the route.

Rules: no gap wider than 6.0 m except the designed 11.5 m wall-run gap. Every landing roof
is at least 8 m deep in `+X`. Red is used only on surfaces the player should touch. Add
parapets/railings along the edges that are **not** part of the route, so the route reads.
Checkpoints: one at the start plus one at the beginning of each of sections 2–6 (6 total),
each with a red pylon pair you run between.

Also add generous "catch" geometry? **No** — falling off is a respawn, that is intended.
Set `killY` to roughly `lowestPlayableY - 10`.

### E. `index.html`, `src/styles/main.css`, `src/ui/HUD.ts`, `src/ui/Menu.ts`

```ts
export class HUD {
  constructor(root: HTMLElement);
  setTime(seconds: number): void;
  setSpeed(mps: number): void;
  showCheckpoint(name: string, index: number, total: number): void;
  showHint(text: string, seconds?: number): void;
  setState(state: PlayerState): void;     // crosshair/vignette reacts to mode
  setVisible(v: boolean): void;
  /** White flash on respawn. */
  flashRespawn(): void;
  update(dt: number): void;
  dispose(): void;
}

export class Menu {
  constructor(root: HTMLElement, settings: Settings);
  onStart: (() => void) | null;
  onResume: (() => void) | null;
  onRestart: (() => void) | null;
  onQuit: (() => void) | null;             // back to main menu
  onSettingsChanged: ((s: Settings) => void) | null;
  showMain(bestTime: number | null): void;
  showPause(): void;
  showFinish(time: number, best: number | null, isNewBest: boolean): void;
  hide(): void;
  readonly visible: boolean;
  dispose(): void;
}
```

- `index.html` contains `#app` (canvas mount), `#hud`, `#menu` containers and loads
  `/src/main.ts` as a module. Title: `ROOFTOP FLOW`.
- Style: white/black/grey + the single red `#e8232a`. Clean geometric sans
  (`font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif` — system stack, no webfont).
  Big tracked-out uppercase headings, thin rules, lots of whitespace. The menu sits over a
  blurred/darkened view of the game.
- HUD: tiny crosshair (a dot plus four ticks that splay slightly with speed), run timer
  top-centre in a tabular-numerals mono-ish face, speed readout, checkpoint toast,
  contextual hint line, subtle speed vignette.
- Main menu needs: Start, Controls (expandable panel listing the key table), a mouse
  sensitivity slider, a "Reduce camera motion" toggle, an audio toggle. Settings changes
  call `onSettingsChanged` with the mutated settings object.
- Finish screen: `LEVEL COMPLETE`, the time, the best time, `NEW BEST` badge when applicable,
  Restart + Main Menu buttons.
- **All buttons must be real `<button>` elements and keep working with the mouse unlocked.**
- Add `data-testid` attributes: `start-button`, `restart-button`, `resume-button`,
  `hud-timer`, `finish-screen`, `menu-root`.

### F. `src/audio/AudioManager.ts`

```ts
export class AudioManager {
  constructor(settings: Settings);
  /** Must be called from a user gesture (the Start button). */
  resume(): Promise<void>;
  setEnabled(v: boolean): void;
  /** Consumes PlayerEvents and plays the matching one-shots. */
  update(state: PlayerState, dt: number): void;
  checkpoint(): void;
  finish(): void;
  menuClick(): void;
  respawn(): void;
  dispose(): void;
}
```

Web Audio API only, fully synthesised (noise bursts + filtered oscillators): footsteps
(pitch varies with surface-free randomness), jump, landing (louder with impact), slide
(looping filtered noise whose gain follows slide speed), wind (looping noise whose gain and
filter follow player speed), wall-run scrape, checkpoint chime, finish fanfare. Master gain
~0.35, everything ducked and short. Never throw if `AudioContext` is unavailable.

---

## Integration (written by the orchestrator — do not create these)

`src/game/Game.ts`, `src/main.ts`. Frame order:

```
input.takeMouseDelta -> camera.updateLook(state)
accumulator loop: player.fixedUpdate(FIXED_DT); checkpoints.test(...); finish test; kill test
camera.updateTransform(state, dt, alpha)
viewModel.update / hud.update / audio.update / level.update / environment.update
renderer.render
input.endFrame()
```
