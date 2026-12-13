# ROOFTOP FLOW — implementation contract

A first-person parkour game (Mirror's Edge–inspired, original assets and level)
built with Vite + TypeScript + Three.js. This file is the single source of truth
for module boundaries and APIs. Several agents implement different modules in
parallel against this contract, so **the signatures here are binding**.

Already written and **must not be modified**:

- `src/core/Constants.ts` — every tuning value. Import from here, never hardcode.
- `src/core/Types.ts` — every shared type.
- `package.json`, `tsconfig.json`, `vite.config.ts`

---

## 0. Hard rules (apply to every file)

1. **Only `three` may be imported from node_modules.** No new dependencies. Three
   addons are allowed via `three/addons/...` (they ship with the package).
2. **Every relative import must carry the `.ts` extension**:
   `import { GRAVITY } from '../core/Constants.ts';`
   This is required so Node can run the physics headlessly via type-stripping.
3. **No `enum`, no `namespace`, no parameter properties (`constructor(private x)`),
   no decorators.** Node's type-stripping rejects them. Use `const` objects and
   string-union types instead.
4. Use `import type { ... }` for type-only imports (`isolatedModules` is on).
5. `strict`, `noUnusedLocals` and `noUnusedParameters` are on. Prefix a
   deliberately unused parameter with `_`.
6. **Three-free modules.** These files MUST NOT import `three`, touch `window`,
   `document` or any DOM/Web API:
   `src/core/MathUtils.ts`, `src/world/CollisionWorld.ts`, `src/world/Props.ts`,
   `src/world/LevelData.ts`, `src/player/PlayerPhysics.ts`,
   `src/player/ParkourSystem.ts`, `src/player/PlayerController.ts`,
   `src/dev/RouteRunner.ts`.
   They must also avoid `Math.random()` — the simulation has to be deterministic.
   (Use the seeded `rng()` from `MathUtils.ts` where randomness is wanted.)
7. Never allocate inside a per-step hot loop (reuse scratch objects/vectors).
8. Write real implementations. No TODOs, no stubs, no placeholder methods.
9. Comment the non-obvious movement maths; skip narrating the obvious.
10. **Write only the files you own.** Another agent owns every other file; if you
    need something from one, call the API below and trust it exists.

---

## 1. Visual direction

The two reference frames (Mirror's Edge) drive the look. Described precisely so
you can match them without seeing them:

**Reference A — looking down a zipline over the city.** Near-white and pale-blue
architecture, enormous depth: ten-plus layers of buildings receding into a
blue-white haze that washes out almost to the sky colour at distance. Glass
curtain-wall towers in cool desaturated blue-grey with strong horizontal floor
banding. Occasional saturated orange/red signage panels on building flanks, read
as small bright accents against all that white. The sky is a clean bright blue,
lighter near the horizon.

**Reference B — standing on a white rooftop.** The roof deck is near-white
concrete, almost blown out in the sun, with crisp dark blue-grey shadows (the
shadows are clearly *blue*, not grey — skylight fills them). Low white parapet
walls around the roof edge. In the middle of frame: a **red** lattice tower of
thin square tubes on a red base plate, a **red** utility cabinet with a louvred
vent face, and a flat **red** wedge/ramp. A black rubber grate mat lies on the
deck in the foreground. Behind: a mid-distance city of white and glass blocks,
some with orange/red accent bands, antenna masts, small orange flags on thin
poles, and a far skyline of glass towers fading into haze. Big fluffy white
clouds on a strong blue sky.

**Palette** (use these exact values; they are already partly in `Constants.ts`):

| role | hex | notes |
|---|---|---|
| roof deck | `#f2f4f4` | roughness .92, metalness 0 |
| parapet / kerb | `#e2e6e8` | slightly cooler |
| white wall | `#eef1f3` | |
| concrete | `#c3c9cd` | roughness .95 |
| glass | `#8fb6d6` | metalness .85, roughness .09, envMap |
| metal | `#d6dadd` | metalness .6, roughness .35 |
| dark metal | `#4a5258` | metalness .7, roughness .45 |
| **signal red** | `#d81f24` | roughness .45, metalness .05 |
| dark red | `#9c1419` | |
| rubber | `#2b2f33` | roughness .98 |
| sign | `#f6f3ee` | |

Red is reserved for traversal. If the player can vault it, wall-run it, land on
it or must aim at it, it is red; otherwise it is not. Never paint the floor of
the route red.

---

## 2. File ownership

| module | files | three? |
|---|---|---|
| **physics-core** | `src/core/MathUtils.ts`, `src/world/CollisionWorld.ts` | no |
| **player** | `src/player/PlayerPhysics.ts`, `src/player/ParkourSystem.ts`, `src/player/PlayerController.ts`, `src/dev/RouteRunner.ts` | no |
| **level-data** | `src/world/Props.ts`, `src/world/LevelData.ts` | no |
| **render-world** | `src/world/Materials.ts`, `src/world/Level.ts`, `src/world/Sky.ts`, `src/world/CityGenerator.ts` | yes |
| **camera-body** | `src/player/FirstPersonCamera.ts`, `src/player/PlayerBody.ts` | yes |
| **ui** | `index.html`, `src/styles/main.css`, `src/ui/HUD.ts`, `src/ui/Menu.ts` | no |
| **glue** | `src/core/Input.ts`, `src/game/Settings.ts`, `src/game/GameState.ts`, `src/world/Checkpoints.ts` | light |
| **audio** | `src/audio/AudioManager.ts` | no |
| *(integrator)* | `src/game/Game.ts`, `src/main.ts`, `tests/*` | — |

---

## 3. Module APIs

### 3.1 `src/core/MathUtils.ts` (physics-core)

```ts
export function clamp(v: number, lo: number, hi: number): number;
export function lerp(a: number, b: number, t: number): number;
/** Frame-rate independent exponential smoothing: moves `a` towards `b`. */
export function damp(a: number, b: number, rate: number, dt: number): number;
export function smoothstep(edge0: number, edge1: number, x: number): number;
/** Shortest signed angular difference b-a, wrapped to [-PI, PI]. */
export function angleDelta(a: number, b: number): number;
/** Horizontal length. */
export function len2(x: number, z: number): number;
/** Deterministic PRNG (mulberry32). */
export function makeRng(seed: number): () => number;
```

### 3.2 `src/world/CollisionWorld.ts` (physics-core)

The player is a **vertical cylinder**: feet at `(x, y, z)`, radius `r`, height `h`.
World boxes may be yaw-rotated; because the rotation is about Y, a vertical
cylinder stays a vertical cylinder in box-local space, so the test is exact:
transform the cylinder centre into box space, do circle-vs-rectangle in XZ plus
an interval overlap in Y, resolve along the axis of least penetration, rotate the
push-out back to world space.

```ts
export class CollisionWorld {
  constructor(brushes: Brush[]);
  readonly boxes: readonly CollisionBox[];

  /**
   * Move the cylinder by (dx,dy,dz) with collision response.
   * Order per substep: horizontal move + depenetrate, then vertical move +
   * depenetrate. Substeps are sized so no step exceeds radius*0.5, so a player
   * at 30 m/s cannot tunnel. `stepHeight > 0` lets the cylinder climb small
   * ledges without jumping (only while `grounded` was true on entry).
   * Writes into and returns `out`.
   */
  move(x: number, y: number, z: number,
       dx: number, dy: number, dz: number,
       radius: number, height: number,
       stepHeight: number, wasGrounded: boolean,
       out: CollisionResult): CollisionResult;

  /** Any solid overlapping this cylinder? Used for stand-up headroom checks. */
  overlaps(x: number, y: number, z: number, radius: number, height: number): boolean;

  /**
   * Highest solid top surface whose XZ footprint the cylinder overlaps, within
   * [y - maxDrop, y + 0.05]. Returns y = -Infinity and id = -1 when none.
   */
  groundBelow(x: number, y: number, z: number, radius: number, maxDrop: number):
    { y: number; id: number };

  /** Lowest solid underside above `y`, within maxRise. +Infinity when none. */
  ceilingAbove(x: number, y: number, z: number, radius: number, maxRise: number): number;

  /**
   * Look for a wall-runnable vertical face beside the player.
   * (sx, sz) is the unit side direction to probe towards (player's left or right).
   * Only boxes with `wallrun: true` are considered, the face must be near-vertical
   * and the player's feet must be between the box's bottom and top.
   * Returns null when nothing is in range. Writes into and returns `out`.
   */
  probeWall(x: number, y: number, z: number, radius: number, height: number,
            sx: number, sz: number, maxDist: number, out: WallHit): WallHit | null;

  /**
   * Scan forward along (dx,dz) for an obstacle whose top lies in
   * [y + minHeight, y + maxHeight] and which has clear space above it
   * (at least `clearance` metres of air, cylinder-shaped, above its top).
   * Used for both vaulting and mantling. Returns the nearest such hit.
   */
  probeLedge(x: number, y: number, z: number, radius: number,
             dx: number, dz: number, reach: number,
             minHeight: number, maxHeight: number, clearance: number,
             out: LedgeHit): LedgeHit | null;

  /** Debug/analysis helper: total solid box count. */
  get size(): number;
}
```

Implementation requirements:

- Build a **uniform spatial hash** over XZ (cell size ~6 m) at construction, so
  queries touch only nearby boxes. Store each box's world-space AABB (expanded
  for rotation) for the broad phase.
- `Brush.solid === false` boxes are skipped entirely.
- Depenetration must never push the player *up* through a wall: when resolving
  horizontally, only consider XZ axes; when resolving vertically, only Y.
- Landing on a top face must be detected reliably at any frame rate: during the
  vertical phase, if the cylinder was moving down and ends up penetrating a box's
  top by less than the step distance, snap the feet to the top face and report
  `grounded`.
- Step-up: during the horizontal phase, if a wall blocks movement, and the box's
  top is within `stepHeight` of the feet, and there is headroom at the stepped-up
  position, raise the feet to that top and continue instead of blocking.

### 3.3 `src/player/PlayerPhysics.ts` (player)

Owns the raw kinematic state and the base locomotion (accelerate, friction,
gravity, jump, collide). No parkour rules here.

```ts
export interface PlayerPhysicsState {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  grounded: boolean;
  groundId: number;
  colliderHeight: number;
  airTime: number;
  coyote: number;
  lastLandImpact: number;
  distanceTravelled: number;
}

export function createPhysicsState(): PlayerPhysicsState;

/** Quake-style ground acceleration towards a unit wish direction. */
export function accelerateGround(s: PlayerPhysicsState, wx: number, wz: number,
                                 maxSpeed: number, accel: number, dt: number): void;
/** Quake-style air acceleration with a projected wish-speed cap. */
export function accelerateAir(s: PlayerPhysicsState, wx: number, wz: number,
                              wishSpeed: number, accel: number, dt: number): void;
export function applyFriction(s: PlayerPhysicsState, friction: number, dt: number): void;
export function applyGravity(s: PlayerPhysicsState, scale: number, dt: number): void;

/**
 * Integrate position with collision. Updates grounded/airTime/coyote/
 * lastLandImpact/distanceTravelled. `stepHeight` is 0 while airborne.
 */
export function integrate(s: PlayerPhysicsState, world: CollisionWorld,
                          radius: number, stepHeight: number, dt: number): void;
```

### 3.4 `src/player/ParkourSystem.ts` (player)

Owns slide, wall run, vault and mantle as a small state machine operating on a
`PlayerPhysicsState` plus its own data. It emits `PlayerEvent`s into an array the
controller drains.

```ts
export interface ParkourState {
  mode: 'none' | 'slide' | 'wallrun' | 'vault' | 'mantle';
  slideTime: number;
  slideCooldown: number;
  wallrunTime: number;
  wallSide: -1 | 0 | 1;
  wallNormalX: number;
  wallNormalZ: number;
  wallId: number;
  lastWallId: number;
  lastWallTime: number;
  wallCoyote: number;
  /** 0..1 progress of a vault or mantle. */
  actionProgress: number;
  actionDuration: number;
  /** Interpolation endpoints for vault/mantle. */
  fromX: number; fromY: number; fromZ: number;
  toX: number; toY: number; toZ: number;
  /** Arc height for the scripted move. */
  arc: number;
  /** Speed to restore on exit. */
  exitSpeed: number;
}

export function createParkourState(): ParkourState;

/**
 * Run the parkour rules for one fixed step.
 *
 * Call order inside PlayerController.step:
 *   1. parkourPreMove(...)  — may start/stop slide, wall run, vault, mantle and
 *      may fully take over motion (returns true when it moved the player itself,
 *      in which case the controller must NOT run normal locomotion/integrate).
 *   2. normal locomotion + integrate (only if step 1 returned false)
 *   3. parkourPostMove(...) — may start a wall run or mantle based on the
 *      post-move situation.
 */
export function parkourPreMove(p: ParkourState, s: PlayerPhysicsState,
                               world: CollisionWorld, input: InputState,
                               yaw: number, dt: number,
                               events: PlayerEvent[]): boolean;

export function parkourPostMove(p: ParkourState, s: PlayerPhysicsState,
                                world: CollisionWorld, input: InputState,
                                yaw: number, dt: number,
                                events: PlayerEvent[]): void;

/** Target collider height for the current parkour mode. */
export function parkourColliderHeight(p: ParkourState): number;
```

Behaviour requirements (all constants from `Constants.ts`):

- **Slide**: starts on `slidePressed` while grounded with speed ≥ `SLIDE_MIN_SPEED`
  and `slideCooldown <= 0`. Entry speed is boosted as described in `Constants.ts`.
  Collider shrinks to `PLAYER_HEIGHT_SLIDE`. Friction `SLIDE_FRICTION`; limited
  steering (`SLIDE_STEER`). Ends when speed < `SLIDE_END_SPEED`, time >
  `SLIDE_MAX_TIME`, the slide key is released, or the player jumps — but only
  stands up when `world.overlaps()` says there is headroom; if there is not,
  stay sliding (crouched) until there is. Jumping out of a slide is allowed and
  keeps horizontal speed.
- **Wall run**: see `Constants.ts` for every threshold. Requires airborne, speed
  ≥ `WALLRUN_MIN_SPEED`, a `wallrun`-tagged wall within `WALLRUN_PROBE_DIST` to
  the left or right, the view not pointing into the wall
  (`|dot(forward, normal)| <= WALLRUN_MAX_FACING_DOT`), and the movement input
  pressing forward. Anti-exploit: the same `wallId` cannot be re-latched within
  `WALLRUN_SAME_WALL_LOCKOUT` seconds unless the player touched the ground in
  between. During the run, velocity is projected onto the wall tangent, gravity
  is scaled from `WALLRUN_GRAVITY_START` to `WALLRUN_GRAVITY_END` over
  `WALLRUN_MAX_TIME`, and vertical speed is clamped. Jump → wall jump impulse.
  Ends on timeout, losing the wall, hitting the ground, or releasing forward.
- **Vault**: on `interactPressed` (E) while grounded or just airborne, moving
  forward ≥ `VAULT_MIN_SPEED`, with a `probeLedge` hit flagged `vault` (or any
  obstacle in the vault height band). Scripted parabolic move over
  `VAULT_DURATION` from the current position to `farDist + VAULT_OVERSHOOT`
  ahead at the obstacle's top height, then restores `exitSpeed =
  speed * VAULT_SPEED_KEEP` in the facing direction. The destination **must be
  verified clear** with `world.overlaps()` before committing; if it is not, do
  not vault.
- **Mantle**: automatic when airborne, `vy <= MANTLE_MAX_RISE_SPEED`, pressing
  forward, and `probeLedge` finds a top in `[MANTLE_MIN_HEIGHT, MANTLE_MAX_HEIGHT]`
  with clearance. Also triggerable with E. Scripted move up-and-over across
  `MANTLE_DURATION`, ending standing on the ledge with `MANTLE_EXIT_SPEED`
  forward. Destination must be verified clear.
- Scripted moves (vault/mantle) set position directly and **must not** run normal
  collision; that is why `parkourPreMove` returns `true` for them.
- Every transition pushes the matching `PlayerEvent`.

### 3.5 `src/player/PlayerController.ts` (player)

```ts
export class PlayerController {
  constructor(world: CollisionWorld);
  /** Live state. Treat as read-only outside the controller. */
  readonly snapshot: PlayerSnapshot;
  /** Events produced since the last drain. Game drains this every frame. */
  readonly events: PlayerEvent[];

  /** Replace the collision world (level reload). */
  setWorld(world: CollisionWorld): void;
  /** Hard reset: position, yaw, zero velocity, clear all parkour state. */
  respawn(x: number, y: number, z: number, yaw: number): void;
  /** Mouse look. dx/dy are raw pixel deltas; sensitivity is the user multiplier. */
  applyLook(dx: number, dy: number, sensitivity: number): void;
  /** Absolute look, used by the autopilot. */
  setLook(yaw: number, pitch: number): void;
  /** One fixed physics step. */
  step(input: InputState, dt: number): void;
  /**
   * Fill `out` with the render-time snapshot interpolated between the previous
   * and current fixed steps. alpha is 0..1.
   */
  getInterpolated(alpha: number, out: PlayerSnapshot): PlayerSnapshot;
}

export function createSnapshot(): PlayerSnapshot;
```

`step` order: resolve stance height → `parkourPreMove` → (if not taken over)
build wish direction from `input` + `yaw`, accelerate, friction, gravity, jump
(with coyote + buffer + variable height), `integrate` → `parkourPostMove` →
update `snapshot` (and stash the previous for interpolation) → emit footstep
events every `~2.1 m` of ground distance.

### 3.6 `src/dev/RouteRunner.ts` (player)

A deterministic autopilot used by `tests/level.test.mjs` to prove the level is
completable, and by `window.__rf.autopilot(true)` in the browser.

```ts
export class RouteRunner {
  constructor(route: readonly RouteNode[]);
  reset(index?: number): void;
  get index(): number;
  get done(): boolean;
  /** Produce the next step's input. Writes into and returns a reused BotOutput. */
  update(snap: PlayerSnapshot, dt: number): BotOutput;
}
```

Behaviour: steer `desiredYaw` towards the current node (turn-rate limited to
~7 rad/s so it never teleports its aim), hold forward, hold sprint unless the
node says otherwise, and fire the node's `action` when the horizontal distance to
the node drops below `actionAt`. Advance to the next node when within `radius`
horizontally **and** within 3 m vertically. For `jump`, press and hold jump for
~0.12 s. For `slide`, hold the slide key for ~0.5 s. For `wallrun`, keep forward
held and press jump once near the far end of the wall. Keep pitch at 0.

### 3.7 `src/world/Props.ts` (level-data)

Reusable prop kits. Each returns `Brush[]` in **world space** so the level file
reads as a list of placements. All of these are seen in the references.

```ts
/** A rooftop slab plus the tower body under it, down to y = -400. */
export function roofSlab(opts: {
  x: number; z: number; w: number; d: number; top: number;
  /** Parapet height, 0 for none. Default 1.0. */
  parapet?: number;
  /** Sides that get a parapet. Default all. */
  parapetSides?: Array<'north' | 'south' | 'east' | 'west'>;
  /** Facade look under the slab. Default 'wall'. */
  facade?: MaterialKey;
  /** Skip the tower body (for a free-floating platform). */
  noTower?: boolean;
  tag?: string;
}): Brush[];

/** Red lattice/antenna tower on a red base plate (reference B). */
export function redLatticeTower(x: number, z: number, baseY: number, height: number): Brush[];
/** Red utility cabinet with a louvred face. Vaultable. */
export function redCabinet(x: number, z: number, baseY: number, rotY?: number): Brush[];
/** Flat red wedge ramp, rises along +X rotated by rotY. Climbable via steps. */
export function redRamp(x: number, z: number, baseY: number, w: number, len: number, rise: number, rotY: number): Brush[];
/** White/metal air-conditioning unit with a grille. Vaultable when low. */
export function acUnit(x: number, z: number, baseY: number, w: number, d: number, h: number, rotY?: number): Brush[];
/** Long ventilation duct running along X or Z. `red` makes it a runner-vision duct. */
export function ventDuct(x: number, z: number, baseY: number, length: number, height: number, axis: 'x' | 'z', red: boolean): Brush[];
/** Rooftop stair housing with a red door. */
export function stairHousing(x: number, z: number, baseY: number, w: number, d: number, h: number, doorFace: 'north' | 'south' | 'east' | 'west'): Brush[];
/** Black rubber grate mat lying on the deck (decorative, not solid). */
export function grateMat(x: number, z: number, y: number, w: number, d: number): Brush[];
/** Thin railing: posts + two rails. Solid. */
export function railing(x: number, z: number, length: number, axis: 'x' | 'z', y: number, red: boolean): Brush[];
/** Pipe run along a roof (cylinder approximated by a thin box). */
export function pipeRun(x: number, z: number, y: number, length: number, axis: 'x' | 'z', red: boolean): Brush[];
/** A wall-runnable panel: tall red-striped surface tagged wallrun. */
export function wallrunPanel(opts: {
  x: number; z: number; baseY: number; length: number; height: number;
  axis: 'x' | 'z'; thickness?: number;
}): Brush[];
/** Small orange/red flag on a thin pole (decorative). */
export function flagPole(x: number, z: number, baseY: number, height: number): Brush[];
/** A narrow bridge/plank between two roofs. */
export function bridge(x1: number, z1: number, x2: number, z2: number, y: number, width: number, red: boolean): Brush[];
/** Skylight: glass box set into the deck (solid, slippery-looking but normal). */
export function skylight(x: number, z: number, y: number, w: number, d: number): Brush[];
```

Props must be built from `Brush` objects only and must set `vault: true` on
anything in the 0.45–1.4 m height band that the player is meant to vault, and
`wallrun: true` on wall-run surfaces.

### 3.8 `src/world/LevelData.ts` (level-data)

```ts
export const LEVEL: LevelDef;
/** Convenience: every brush, already flattened. */
export function buildLevel(): LevelDef;
```

See §4 for the level design brief. `LEVEL` must be a module-level constant built
by calling the prop kit functions.

### 3.9 `src/world/Materials.ts` (render-world)

```ts
export class MaterialLibrary {
  constructor(renderer: THREE.WebGLRenderer, envMap: THREE.Texture | null);
  get(key: MaterialKey): THREE.Material;
  /** Material used for the instanced background city. */
  get cityWhite(): THREE.Material;
  get cityGlass(): THREE.Material;
  get cityAccent(): THREE.Material;
  dispose(): void;
}
```

Materials are `MeshStandardMaterial` (glass gets `metalness .85 / roughness .09`
plus the env map). Generate the louvre/grille/band detail with small
`CanvasTexture`s built procedurally — no external image files. Textures must be
created once and shared.

### 3.10 `src/world/Level.ts` (render-world)

```ts
/**
 * Build the level meshes. Brushes are grouped by material and merged into one
 * BufferGeometry per material (so the whole level is ~10 draw calls).
 */
export function buildLevelMeshes(def: LevelDef, materials: MaterialLibrary): THREE.Group;
/** Checkpoint + finish marker visuals, returned separately so they can animate. */
export function buildMarkers(def: LevelDef, materials: MaterialLibrary): {
  group: THREE.Group;
  /** Called every frame with elapsed seconds and the active checkpoint index. */
  update: (time: number, activeCheckpoint: number) => void;
};
export function disposeGroup(group: THREE.Group): void;
```

Merging: build one `BoxGeometry(1,1,1)`, clone+transform per brush with a
`Matrix4`, and merge with `BufferGeometryUtils.mergeGeometries`. Shadows: the
merged mesh per material gets `castShadow`/`receiveShadow` from the majority flag
— split into two merged meshes per material (casters and non-casters) rather than
losing the distinction.

### 3.11 `src/world/Sky.ts` (render-world)

```ts
export interface SkySystem {
  group: THREE.Group;
  /** PMREM env map generated from the sky, for glass reflections. */
  envMap: THREE.Texture;
  update(dt: number): void;
  dispose(): void;
}
export function createSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene): SkySystem;
```

A large inverted sphere with a custom `ShaderMaterial` gradient
(`SKY_TOP_COLOR` → `SKY_HORIZON_COLOR`, plus a soft sun disc glow around
`SUN_DIRECTION`), rendered with `side: BackSide`, `depthWrite: false`,
`fog: false`, and `renderOrder` so it draws behind everything. Add 2–3 layers of
slow-drifting cloud billboards using a procedurally generated soft-noise
`CanvasTexture` with alpha — big and fluffy like the reference, high above the
horizon. Generate `envMap` by rendering the sky into a `WebGLCubeRenderTarget`
once and running it through `PMREMGenerator`.

### 3.12 `src/world/CityGenerator.ts` (render-world)

```ts
export interface CityBackdrop {
  group: THREE.Group;
  dispose(): void;
}
/**
 * Instanced background city filling the view outside the playable bounds.
 * Deterministic (seeded) so screenshots are reproducible. Non-solid: this is
 * never added to the CollisionWorld.
 */
export function createCity(bounds: LevelDef['bounds'], materials: MaterialLibrary): CityBackdrop;
```

Requirements: 3–4 `InstancedMesh`es (white block, glass tower, accent band, roof
clutter), ~700–1200 instances total, placed in a ring from the edge of the
playable bounds out to ~1400 m, with heights and widths falling off with
distance so the skyline reads as a real city. Keep the inner 40 m clear of the
play area. Towers extend downwards well below the play area so there is no
visible bottom edge. No instance may intersect the playable bounds.

### 3.13 `src/player/FirstPersonCamera.ts` (camera-body)

```ts
export class FirstPersonCamera {
  constructor(camera: THREE.PerspectiveCamera);
  /** 0 = all optional motion off, 1 = full. From settings. */
  setMotionScale(scale: number): void;
  /** Called once per rendered frame with the interpolated snapshot. */
  update(snap: PlayerSnapshot, dt: number): void;
  /** Feed player events for the landing dip, vault lurch, etc. */
  onEvent(event: PlayerEvent): void;
  reset(snap: PlayerSnapshot): void;
}
```

Implements: smooth yaw/pitch application, speed-dependent FOV
(`FOV_BASE` + sprint/slide bonuses, damped at `FOV_LERP`), head bob driven by
`snap.stridePhase` - which advances PI per footstep event, so the vertical dip
lands exactly on the footfall (vertical `HEADBOB_AMPLITUDE`, lateral
`HEADBOB_LATERAL` at half the rate, scaled by speed so walking is subtle) -
strafe roll (`STRAFE_ROLL`), wall-run roll towards the wall
(`WALLRUN_CAMERA_ROLL`, eased in/out over ~0.18 s), a landing dip spring
(`LAND_DIP_*`) kicked with a velocity impulse so it eases in rather than
popping, and short pitch/roll lurches on take-off, vault and mantle. All
optional motion multiplied by `motionScale`. Step smoothing is the exception:
`CollisionWorld.move` lifts the feet onto a ledge within one fixed step, and
the rig holds that rise back and pays it off over ~0.2 s regardless of
`motionScale`, because it removes motion rather than adding it.
Camera position = feet + `snap.eyeHeight` + bob + dip - stepOffset.

### 3.14 `src/player/PlayerBody.ts` (camera-body)

```ts
export class PlayerBody {
  constructor(camera: THREE.PerspectiveCamera);
  readonly group: THREE.Group;
  setVisible(v: boolean): void;
  update(snap: PlayerSnapshot, dt: number): void;
  onEvent(event: PlayerEvent): void;
  dispose(): void;
}
```

Low-poly white forearms/hands attached to the camera (child of the camera, in
view space) with a dedicated near-clip-safe scale. Procedural arm swing while
sprinting, both arms forward during a vault, one arm reaching towards the wall
during a wall run, hands reaching up during a mantle. Legs/shoes (white trousers,
red-and-black shoes like the reference) visible only when `pitch < -0.55` rad, so
they never obstruct the view. **Must never cover the crosshair region.** Render
the body group with `renderOrder` high and a camera layer that is excluded from
shadow casting.

### 3.15 `src/ui/HUD.ts` (ui)

```ts
export class HUD {
  constructor(root: HTMLElement);
  setVisible(v: boolean): void;
  setTime(seconds: number): void;
  setSpeed(mps: number): void;
  setState(state: MoveState, sprinting: boolean): void;
  /** Checkpoint banner, auto-hides after ~2 s. */
  showCheckpoint(name: string, index: number, total: number): void;
  /** Contextual hint, or null to clear. */
  showHint(text: string | null): void;
  setStats(fps: number, visible: boolean): void;
  /** Red vignette flash on respawn. */
  flashRespawn(): void;
  /** Progress 0..1 along the route. */
  setProgress(p: number): void;
  dispose(): void;
}
```

### 3.16 `src/ui/Menu.ts` (ui)

```ts
export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartLevel(): void;
  onRestartCheckpoint(): void;
  onQuitToMenu(): void;
  onSettingsChange(settings: GameSettings): void;
}

export class Menu {
  constructor(root: HTMLElement, settings: GameSettings, callbacks: MenuCallbacks);
  showMain(bestTime: number | null): void;
  showPause(): void;
  showFinish(timeSeconds: number, bestSeconds: number | null, isNewBest: boolean): void;
  showControls(): void;
  hide(): void;
  get visible(): boolean;
  dispose(): void;
}
```

Screens: **main** (title `ROOFTOP FLOW`, subtitle, START / CONTROLS / SETTINGS,
best time), **controls** (the key table), **settings** (sensitivity slider,
camera-motion slider, volume slider, high-quality toggle, stats toggle),
**pause** (RESUME / RESTART CHECKPOINT / RESTART LEVEL / SETTINGS / MAIN MENU),
**finish** (`LEVEL COMPLETE`, time, best, NEW BEST badge, RESTART / MAIN MENU).
All buttons must have `type="button"` and `data-action` attributes, plus stable
`id`s so the headless test can click them:
`#btn-start`, `#btn-controls`, `#btn-settings`, `#btn-resume`,
`#btn-restart-checkpoint`, `#btn-restart-level`, `#btn-quit`, `#btn-finish-restart`,
`#btn-finish-menu`, `#btn-back`.

### 3.17 `index.html` + `src/styles/main.css` (ui)

`index.html`: `<canvas id="game-canvas">`, `<div id="hud-root">`,
`<div id="menu-root">`, `<div id="loading">`, `<script type="module" src="/src/main.ts">`.
Title `ROOFTOP FLOW`. Must include `<meta charset="utf-8">` and a viewport meta.
No inline JS beyond nothing — all logic lives in modules.

CSS: clean modern sans stack (`"Inter", "Helvetica Neue", Arial, sans-serif`),
white/black/grey with `#d81f24` accents, heavy letter-spacing on the title,
`backdrop-filter: blur()` panels, a minimal 4-tick crosshair with a 2 px centre
dot, large light-weight timer in the top-centre, speed readout bottom-left,
checkpoint banner centre, hints bottom-centre. Everything `pointer-events: none`
except menus. Must not use any web font that requires a network fetch.

### 3.18 `src/core/Input.ts` (glue)

```ts
export class Input {
  constructor(target: HTMLCanvasElement);
  /** Sample and clear edge flags + accumulated look deltas. */
  consume(out: InputState): InputState;
  /** Look deltas accumulated since the last consume (already in out). */
  setEnabled(enabled: boolean): void;
  /** When set, consume() returns this instead of real input (autopilot/tests). */
  setOverride(provider: (() => InputState) | null): void;
  requestLock(): void;
  exitLock(): void;
  get locked(): boolean;
  onLockChange: ((locked: boolean) => void) | null;
  onPauseKey: (() => void) | null;
  onRestartKey: (() => void) | null;
  dispose(): void;
}
export function createInputState(): InputState;
```

Key map: `KeyW/ArrowUp` forward, `KeyS/ArrowDown` back, `KeyA/ArrowLeft` left,
`KeyD/ArrowRight` right, `Space` jump, `ShiftLeft/ShiftRight` sprint,
`ControlLeft/ControlRight/KeyC` slide, `KeyE` interact, `KeyR` restart at
checkpoint (via `onRestartKey`), `Escape` pause (via `onPauseKey`).
`preventDefault()` on Space and the arrows so the page never scrolls.
Pointer lock: `target.requestPointerLock()`; track `document.pointerLockElement`
and fire `onLockChange`. Release all keys on blur and on lock loss.
**Never call `requestFullscreen()` or `navigator.keyboard.lock()`** — headless
tests disable both and the game must not depend on them.

### 3.19 `src/game/Settings.ts` (glue)

```ts
export function defaultSettings(): GameSettings;
export function loadSettings(): GameSettings;
export function saveSettings(s: GameSettings): void;
```
Persist to `localStorage[STORAGE_SETTINGS]`; tolerate corrupt/absent data.

### 3.20 `src/game/GameState.ts` (glue)

```ts
export class GameState {
  phase: GamePhase;
  /** Elapsed run time in seconds; only advances while playing. */
  time: number;
  checkpoint: number;
  finished: boolean;
  bestTime: number | null;
  reset(): void;
  startRun(): void;
  tick(dt: number): void;
  finish(): { time: number; best: number; isNewBest: boolean };
  loadBest(): void;
}
```
Best time persists to `localStorage[STORAGE_BEST_TIME]` as a number of seconds.

### 3.21 `src/world/Checkpoints.ts` (glue)

```ts
export class CheckpointSystem {
  constructor(def: LevelDef);
  get active(): number;
  get total(): number;
  /** Returns the newly activated checkpoint, or null. Only ever moves forward. */
  update(x: number, y: number, z: number): CheckpointDef | null;
  atFinish(x: number, y: number, z: number): boolean;
  /** Hint volume the player is inside, or null. Each `once` hint fires once. */
  hintAt(x: number, y: number, z: number): HintDef | null;
  spawn(): { x: number; y: number; z: number; yaw: number };
  reset(): void;
}
```

### 3.22 `src/audio/AudioManager.ts` (audio)

```ts
export class AudioManager {
  constructor();
  /** Must be called from a user gesture before any sound plays. */
  resume(): void;
  setVolume(v: number): void;
  get volume(): number;
  /** React to a player event (footstep, jump, land, slide, wall run, vault). */
  handle(event: PlayerEvent): void;
  /** Continuous wind, driven by normalised speed 0..1. */
  setWind(intensity: number): void;
  checkpoint(): void;
  finish(): void;
  uiClick(): void;
  /** Stop continuous sources (pause / menu). */
  suspendAmbient(): void;
  dispose(): void;
}
```

All sounds are synthesised with the Web Audio API — no files. Footsteps:
filtered noise burst with a short decay, pitch jittered deterministically.
Jump: short rising sine blip. Land: low thump whose gain scales with impact
speed. Slide: looping filtered noise with a sweeping band-pass, gated by the
slide state. Wind: looping noise through a low-pass whose cutoff and gain track
speed. Checkpoint: two-note rising chime. Finish: a short major arpeggio.
Create the `AudioContext` lazily — **never** in the constructor, so the module
can be imported without a user gesture. Guard every method against a missing or
suspended context.

---

## 4. Level design brief (level-data)

One continuous level, **60–120 s** for a clean run, six sections, U-shaped so the
city reads as one block and the finish overlooks the start.

Coordinate frame: +X is the first leg, the route then turns to +Z, then runs back
along −X. Y is up; the starting roof deck is `y = 0`. All "Y" below means the
**top surface** of a roof.

| § | name | X | Z | Y | content |
|---|---|---|---|---|---|
| 1 | THE DECK | −28 → 16 | −14 → 14 | 0 | start, stair housing with red door behind spawn, red lattice tower, red cabinet (vault), AC units, grate mats, a 1.1 m red cabinet to vault at X≈−2, a low duct at X≈8 to slide under (clearance 1.15 m), parapets |
| 1 | — | 20 → 36 | −11 → 11 | −0.6 | first gap **4.0 m**; checkpoint 1 at X≈22 |
| 2 | SKYLINE LEAP | 41 → 56 | −8 → 14 | −0.6 | gap **5.4 m**, red landing strip markers at the take-off edges |
| 2 | — | 62 → 78 | −2 → 20 | −2.2 | gap **6.2 m**, drop 1.6 m |
| 2 | — | 84 → 100 | 2 → 24 | −3.6 | gap **6.5 m**; checkpoint 2 at X≈86 |
| 3 | VENTS | 105 → 140 | 0 → 26 | −3.6 | gap **5.0 m**; a slide corridor: 3 red ducts at 1.15 m clearance spanning the route with clear 8–10 m run-ups between them, plus two vaultable AC units off the slide line; checkpoint 3 at X≈107 |
| 4 | THE SPAN | 145 → 158 | 4 → 24 | −3.6 | gap **5.0 m** onto a short approach roof |
| 4 | — | gap 158 → **170.5** | | | **12.5 m gap — impossible to jump.** A wall-run panel (`wallrunPanel`) 16 m long, 7 m tall runs along the north side at Z≈6, starting at X≈156. Land on the far roof. Red stripes mark the runnable face. |
| 4 | — | 170.5 → 190 | 2 → 30 | −2.0 | landing roof; checkpoint 4 at X≈174 |
| 4→5 | turn | 176 → 196 | 30 → 62 | −2.0 → 0 | route turns to **+Z**: two roofs with gaps **5.8 m** and **6.0 m**, a 2.0 m mantle onto a raised deck (teaches ledge recovery), red pipes guiding the turn |
| 5 | THE COMBINATION | 196 → 150 | 64 → 86 | 0 → +1.5 | route now runs **−X**. Chain: sprint → vault red cabinet → 6.2 m gap → slide under a duct → wall run a 12 m panel across a **10.5 m** gap → mantle 1.8 m → land. Checkpoint 5 near X≈190, Z≈70 |
| 5 | — | 150 → 96 | 64 → 90 | +1.5 | staggered roofs, gaps 5.5–6.5 m, one narrow 2.4 m-wide bridge, railings, a red ramp |
| 6 | FINAL SPRINT | 96 → 4 | 70 → 94 | +1.5 → +6 | checkpoint 6 at X≈94; five fast roofs, gaps 5.0–6.8 m, two descending jumps that let a fast player carry speed, a final 2.2 m mantle up onto the finish tower |
| 6 | FINISH | ≈ 0 | ≈ 86 | +6 | finish tower roof with a large red finish gate/marker; finish trigger spans the gate |

Rules:

- **Every gap must be crossable.** Use the reach table in `Constants.ts`. Never
  exceed **7.0 m** for a level jump, or **5.5 m** for a jump that also rises
  (and never rise more than 1.2 m on a jump). Descending jumps may be longer:
  add `sqrt(2*drop/GRAVITY) * SPRINT_SPEED` to the budget. The two wall-run gaps
  are deliberately beyond jump range.
- Landing roofs must give at least **6 m** of run-out past the near edge.
- Every roof the route uses must be at least **8 m** wide across the line of
  travel, except the deliberate narrow bridge (2.4 m) in §5.
- Parapets: a parapet is 1.0 m tall and 0.35 m thick, placed on roof edges the
  route does **not** cross. **Never put a parapet on a take-off or landing edge**
  — the route must be clean. Use red kerb strips instead to mark those edges.
- Runner vision: red marks take-off edges (a 0.08 m-tall red strip inset 0.3 m
  from the edge), vaultable objects, wall-run faces, slide-under ducts, and the
  finish gate. Nothing else is red.
- 6 checkpoints plus the start spawn. `checkpoints[0]` is the start
  (trigger may be a zero-size box the player is already inside).
- 8–12 hints, placed so each new mechanic is explained once, e.g.
  `"WASD to move  ·  SHIFT to sprint"`, `"E to vault"`, `"CTRL to slide"`,
  `"Jump at the wall and hold W to run along it"`.
- `bounds` must enclose everything with ~10 m of slack.
- `route` must have a node for every take-off, landing, slide, vault, wall run
  and mantle, in order, ending at the finish trigger. This is what the
  completability test drives.
- Decorate for the reference look: flag poles along parapets, antenna masts,
  skylights, pipe runs, AC units, grate mats, a few red wedge ramps, orange/red
  sign panels on the tower facades. Aim for **visual density without clutter on
  the running line** — the player's path must stay clean.

---

## 5. Integration points you can rely on

The integrator writes `src/game/Game.ts` and `src/main.ts`. It will:

- create the renderer (`antialias: true`, `toneMapping: ACESFilmicToneMapping`,
  `toneMappingExposure: 1.05`, `outputColorSpace: SRGBColorSpace`,
  `shadowMap.enabled`, `PCFSoftShadowMap`, pixel ratio clamped to 2),
- call `createSky`, `new MaterialLibrary(renderer, sky.envMap)`,
  `buildLevelMeshes(LEVEL, materials)`, `createCity(LEVEL.bounds, materials)`,
- build `new CollisionWorld(LEVEL.brushes)` and `new PlayerController(world)`,
- run the fixed-step loop (`FIXED_DT`, accumulator, `MAX_STEPS_PER_FRAME`),
  calling `input.consume()` → `controller.applyLook()` → `controller.step()`,
- drain `controller.events` into the camera, body and audio each frame,
- drive `CheckpointSystem`, `HUD`, `Menu`, `GameState`,
- expose a test hook `window.__rf` (see below).

`window.__rf` (added by the integrator; listed so nobody duplicates it):
`{ start(), autopilot(on), snapshot(), state(), time(), checkpoint(), finished(), teleport(x,y,z,yaw), fps() }`.
