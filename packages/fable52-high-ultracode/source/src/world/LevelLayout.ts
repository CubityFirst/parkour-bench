/**
 * The one level of ROOFTOP FLOW, as pure data.
 *
 * `buildLevelLayout()` returns every box, decoration, checkpoint, hint zone
 * and the finish trigger. No three.js, no DOM: the same data feeds the mesh
 * builder, the collision world, the checkpoint logic and the route tests.
 *
 * THE ROUTE (an inverted U, about 450 m, seen from above with -Z = north):
 *
 *   1. MOVEMENT TUTORIAL  roof A, heading north: hop a low cable tray, vault a
 *                         red wall, slide under a red duct, easy 3 m gap to B.
 *   2. ROOFTOP JUMPS      B -> C (gap), red beam bridge C -> D, turn east,
 *                         drop D -> E, jump + mantle up the red ledge onto F,
 *                         gap F -> G.
 *   3. SLIDING CHALLENGE  roof G, heading east: three sets of red ducts.
 *   4. WALL RUN           off a red plank, 13 m gap G -> H along the red wall
 *                         of tower W (wall on the LEFT).
 *   5. COMBINATION        heading south: gap H -> I, vault through the window
 *                         under a duct, 13 m wall-run gap I -> J along the red
 *                         wall of tower W2 (wall on the RIGHT), slide under a
 *                         duct, gap J -> K.
 *   6. FINAL SPRINT       heading west: a descending staircase of five roofs
 *                         K -> L1 .. L5, through the red finish gate.
 *
 * All numbers are designed against the MEASURED movement capabilities
 * (`npx tsx tests/capabilities.ts`) and verified by the scripted runner in
 * tests/route.test.ts:
 *   - plain jumps use at most ~75 % of the measured clean sprint-jump gap,
 *   - the two wall-run gaps (13 m) are beyond any plain jump (a sprint jump
 *     with ledge grab reaches 7.2 m, the best measured trick 9.5 m, and no
 *     slide-hop chain crosses even a 12 m gap) and well inside a single wall
 *     run (about 18 m without a wall jump, 22 m with one): a run that begins
 *     at the end of the plank arrives 1.4 m or more past the far edge,
 *   - slide ducts leave 1.05 - 1.15 m of clearance (standing needs 1.8 m,
 *     sliding 0.9 m); they are flagged noClimb (no mantle, no vault, no landing
 *     on them by the airborne step-up), their tops are higher than a jump from
 *     a parapet reaches, and no machine stands close enough in front of one to
 *     serve as a launch pad, so the only way past is underneath,
 *   - no roof can be reached out of order, and no off-route roof can be
 *     landed on (each is far taller, or below the kill height).
 *
 * WALL RUNS happen where the wall is RED and nowhere else: every building is
 * flagged noWallRun except the stretch of the two wall-run towers that spans
 * the gap (from the end of the take-off plank to a few metres over the landing
 * roof). Jumping anywhere on the approach is therefore just a jump, the wall
 * run starts by itself once the runner is past the end of the plank (jumping
 * or simply running off it), and its whole length is spent over the gap.
 *
 * Sun note: the sun stands in the south-east (+X, +Z), so both wall-run walls
 * (facing +Z and +X) are sunlit.
 */
import type {
  BoxStyle,
  CheckpointDef,
  DecorItem,
  FacadeKind,
  HintZone,
  LevelBox,
  LevelLayout,
  MaterialKey,
  TriggerBox,
  Vec3Tuple,
} from '../core/types';

// ---------------------------------------------------------------------------
// Directions (player yaw convention: yaw 0 looks down -Z, positive turns left)
// ---------------------------------------------------------------------------

export const YAW_NORTH = 0; // -Z
export const YAW_WEST = Math.PI / 2; // -X
export const YAW_SOUTH = Math.PI; // +Z
export const YAW_EAST = -Math.PI / 2; // +X

// ---------------------------------------------------------------------------
// Route geometry (single source of truth for the layout AND the route tests)
// ---------------------------------------------------------------------------

/** Footprint and walkable height of a rooftop. "North" is -Z, "east" is +X. */
export interface RoofRect {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  /** Y of the walkable surface. */
  readonly top: number;
}

function rect(x0: number, x1: number, z0: number, z1: number, top: number): RoofRect {
  return { x0, x1, z0, z1, top };
}

/** Street level far below the roofs. */
const STREET_Y = 0;

/** The rooftops the route runs over, in route order. */
export const ROOFS = {
  /** Start / tutorial roof. */
  A: rect(-11, 11, -30, 26, 110),
  /** Checkpoint 1, after the easy first gap. */
  B: rect(-9, 9, -51.4, -33, 109.5),
  C: rect(-8, 8, -72, -56, 108.5),
  /** Reached over the beam bridge; the route turns east here. */
  D: rect(-8, 8, -100, -84, 108.5),
  /**
   * Three metres below D (the drop). Kept narrow and well east of C so that
   * nobody can cut the corner from C straight down to E.
   */
  E: rect(12.5, 37.5, -99, -85, 105.5),
  /** Abuts E and stands 2.6 m taller: the climbable ledge. */
  F: rect(37.5, 53.4, -99, -85, 108.1),
  /** The sliding roof. The first wall-run take-off is the red plank at its north-east corner. */
  G: rect(58, 112, -99, -85, 107.1),
  /** Landing of the first wall run; the route turns south here. */
  H: rect(129, 151, -99, -79, 106.6),
  /** Vault, then the second wall-run take-off (the red plank at its south-west corner). */
  I: rect(135.5, 145.5, -75, -56.6, 106.6),
  /** Landing of the second wall run, with the last slide duct. */
  J: rect(135.5, 151.5, -39.6, -17.6, 106.1),
  /** Checkpoint 5; the route turns west here. */
  K: rect(124, 150, -13, 9, 105.1),
  /** The descending staircase of the final sprint. */
  L1: rect(107, 119, -5, 9, 103.6),
  L2: rect(90, 102, -5, 9, 102.1),
  L3: rect(73, 85, -5, 9, 100.6),
  L4: rect(56, 68, -5, 9, 99.1),
  /** Finish roof. */
  L5: rect(29, 51, -8, 12, 97.6),
} as const;

/** The red beam bridge between C and D. */
export const BRIDGE = rect(-0.7, 0.7, ROOFS.D.z1, ROOFS.C.z0, ROOFS.C.top);

/** Width of the red take-off planks that run along the wall-run walls. */
const PLANK_WIDTH = 1.2;
const PLANK_LENGTH = 4;
/**
 * The parapet opening in front of a plank is this much wider than the plank,
 * so a runner who is a little off line is not stopped by the parapet's end
 * (their box still overlaps the plank, so they stay on it).
 */
const PLANK_OPENING_MARGIN = 0.5;
/** Take-off plank of the first wall run: sticks out east from G along the wall of tower W. */
export const PLANK_4 = rect(ROOFS.G.x1, ROOFS.G.x1 + PLANK_LENGTH, ROOFS.G.z0, ROOFS.G.z0 + PLANK_WIDTH, ROOFS.G.top);
/** Take-off plank of the second wall run: sticks out south from I along the wall of tower W2. */
export const PLANK_5 = rect(ROOFS.I.x0, ROOFS.I.x0 + PLANK_WIDTH, ROOFS.I.z1, ROOFS.I.z1 + PLANK_LENGTH, ROOFS.I.top);

/** Tower whose south face (z = G.z0) is the first wall-run wall. */
const TOWER_W = rect(101, 143, -113, ROOFS.G.z0, 121);
/** Tower whose east face (x = I.x0) is the second wall-run wall. It runs on along the whole west side of J. */
const TOWER_W2 = rect(121.5, ROOFS.I.x0, -66, ROOFS.J.z1, 120);
/** The runnable (red) wall continues this far over the landing roof, so a run that arrives high is carried onto it. */
const WALL_RUN_OVER_LANDING = 3;
/** Stretch (along X) of tower W's south face that can be wall-run: from the end of the plank to just over H. */
export const WALL_RUN_4: readonly [number, number] = [PLANK_4.x1, ROOFS.H.x0 + WALL_RUN_OVER_LANDING];
/** Stretch (along Z) of tower W2's east face that can be wall-run: from the end of the plank to just over J. */
export const WALL_RUN_5: readonly [number, number] = [PLANK_5.z1, ROOFS.J.z0 + WALL_RUN_OVER_LANDING];

/** Name prefix of every box that belongs to a wall-run tower (the tests remove them to prove the gaps need the walls). */
export const WALL_RUN_TOWER_PREFIX = 'wallrun-tower-';

/** Centre lines the route follows on each leg. */
export const LANES = {
  /** x of the northbound leg (roofs A - D). */
  north: 0,
  /** z of the eastbound leg (roofs D - G). */
  east: -92,
  /** z of the wall-hugging take-off lane of the first wall run (0.6 m from the wall). */
  wallRun4: ROOFS.G.z0 + 0.6,
  /** x of the southbound leg on H and I (close to the wall lane, so the line to the plank is nearly straight). */
  south: 137.5,
  /** x of the wall-hugging take-off lane of the second wall run. */
  wallRun5: ROOFS.I.x0 + 0.6,
  /** x of the take-off from J. */
  southExit: 138.5,
  /** z of the westbound final sprint. */
  west: 2,
} as const;

/** A low thing the runner has to vault or hop. Extents are along the travel direction. */
export interface LowObstacle {
  readonly from: number;
  readonly to: number;
  /** Height of its top above the roof. */
  readonly height: number;
}

export const TUTORIAL_CURB: LowObstacle = { from: -3.5, to: -3.0, height: 0.45 };
export const TUTORIAL_VAULT: LowObstacle = { from: -12.6, to: -12.0, height: 1.0 };
export const COMBO_VAULT: LowObstacle = { from: -68.1, to: -67.5, height: 1.0 };

/** A duct the runner has to slide under. */
export interface SlideObstacle {
  readonly name: string;
  /** Roof it stands on. */
  readonly roof: RoofRect;
  /** Travel axis: the runner moves along +X ('x'), -Z ('-z') or +Z ('z'). */
  readonly travel: 'x' | 'z' | '-z';
  /** Extent of the duct along the travel axis (world coordinates, from < to). */
  readonly from: number;
  readonly to: number;
  /** Free height between the roof and the underside of the duct. */
  readonly clearance: number;
  /** Coordinate across the travel axis of the lane the route uses. */
  readonly lane: number;
}

/**
 * Height of a slide duct's body. Its top (2.15 - 2.25 m above the roof) is out
 * of reach of a jump from the 0.6 m parapets the ducts cross (0.6 + 1.32 m of
 * jump apex = 1.92 m; the airborne step-up does not apply to noClimb boxes).
 */
const DUCT_THICKNESS = 1.1;

/**
 * The duct that crosses roof I right above the vault barrier, leaving a window
 * to vault through: a jump hits the duct, so the barrier needs E.
 */
export const VAULT_WINDOW = {
  /** Underside of the duct above the roof (the tucked body passes 1.06 - 1.96 m up). */
  clearance: 2.25,
  thickness: 0.7,
} as const;

export const SLIDE_OBSTACLES: readonly SlideObstacle[] = [
  { name: 'tutorial-duct', roof: ROOFS.A, travel: '-z', from: -22.5, to: -21, clearance: 1.15, lane: LANES.north },
  { name: 'slide-duct-1', roof: ROOFS.G, travel: 'x', from: 71, to: 72.6, clearance: 1.15, lane: LANES.east },
  { name: 'slide-duct-2', roof: ROOFS.G, travel: 'x', from: 82.5, to: 85.5, clearance: 1.05, lane: LANES.east },
  { name: 'slide-duct-3a', roof: ROOFS.G, travel: 'x', from: 95.5, to: 96.7, clearance: 1.15, lane: LANES.east },
  { name: 'slide-duct-3b', roof: ROOFS.G, travel: 'x', from: 98.2, to: 99.4, clearance: 1.15, lane: LANES.east },
  { name: 'combo-duct', roof: ROOFS.J, travel: 'z', from: -29, to: -27.4, clearance: 1.15, lane: LANES.southExit },
];

/** One jump of the intended route, for the design-rule tests and the report. */
export interface RouteJump {
  readonly name: string;
  readonly kind: 'plain' | 'wallrun';
  /** Free distance between the take-off edge and the landing edge. */
  readonly gap: number;
  /** Landing height minus take-off height (negative = lower). */
  readonly rise: number;
  /** Length of the landing roof along the direction of travel. */
  readonly landingRoom: number;
}

function jumpAlongX(name: string, kind: RouteJump['kind'], from: RoofRect, to: RoofRect): RouteJump {
  // Works for both directions: the gap is the free space between the two footprints along X.
  const gap = to.x0 >= from.x1 ? to.x0 - from.x1 : from.x0 - to.x1;
  return { name, kind, gap, rise: to.top - from.top, landingRoom: to.x1 - to.x0 };
}

function jumpAlongZ(name: string, kind: RouteJump['kind'], from: RoofRect, to: RoofRect): RouteJump {
  const gap = to.z0 >= from.z1 ? to.z0 - from.z1 : from.z0 - to.z1;
  return { name, kind, gap, rise: to.top - from.top, landingRoom: to.z1 - to.z0 };
}

export const ROUTE_JUMPS: readonly RouteJump[] = [
  jumpAlongZ('A -> B (tutorial gap)', 'plain', ROOFS.A, ROOFS.B),
  jumpAlongZ('B -> C', 'plain', ROOFS.B, ROOFS.C),
  jumpAlongX('D -> E (drop)', 'plain', ROOFS.D, ROOFS.E),
  jumpAlongX('F -> G', 'plain', ROOFS.F, ROOFS.G),
  jumpAlongX('G -> H (wall run, wall on the left)', 'wallrun', PLANK_4, ROOFS.H),
  jumpAlongZ('H -> I', 'plain', ROOFS.H, ROOFS.I),
  jumpAlongZ('I -> J (wall run, wall on the right)', 'wallrun', PLANK_5, ROOFS.J),
  jumpAlongZ('J -> K', 'plain', ROOFS.J, ROOFS.K),
  jumpAlongX('K -> L1', 'plain', ROOFS.K, ROOFS.L1),
  jumpAlongX('L1 -> L2', 'plain', ROOFS.L1, ROOFS.L2),
  jumpAlongX('L2 -> L3', 'plain', ROOFS.L2, ROOFS.L3),
  jumpAlongX('L3 -> L4', 'plain', ROOFS.L3, ROOFS.L4),
  jumpAlongX('L4 -> L5 (finish roof)', 'plain', ROOFS.L4, ROOFS.L5),
];

/** Height of the climbable ledge between E and F (needs jump + mantle: E from the ground reaches only 2.25 m). */
export const LEDGE_HEIGHT = ROOFS.F.top - ROOFS.E.top;

/** X of the finish gate on roof L5. */
export const FINISH_GATE_X = 37;

/**
 * The layout plus one extra the checkpoint system uses: for every checkpoint,
 * the height below which a fall is hopeless while that checkpoint is active.
 * It sits a few metres under the lowest roof reachable from there, so a
 * missed jump respawns after well under a second instead of a long fall.
 */
export interface RouteLevelLayout extends LevelLayout {
  /** Indexed like `checkpoints`. Never below `killY`, never rising along the route. */
  readonly sectionKillY: readonly number[];
}

/** A fall counts as lost this far below the lowest roof of the current section. */
const KILL_MARGIN = 7;

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------

/**
 * Thickness of a roof slab (the walkable 'roof' box on top of a building body).
 * Thick enough that a runner hanging just inside ledge-grab range still has
 * the slab's face (not the recessed body) in front of the upper body.
 */
const SLAB = 0.8;
const PARAPET_HEIGHT = 0.6;
const PARAPET_THICKNESS = 0.35;
const RAILING_HEIGHT = 1.1;
const RAILING_THICKNESS = 0.1;
/** Railings stand this far in from the roof edge. */
const RAILING_INSET = 0.12;

/** 'n' = the edge at z0 (north), 's' = z1, 'w' = x0, 'e' = x1. */
type Side = 'n' | 's' | 'w' | 'e';
type Span = readonly [number, number];

interface EdgeSpec {
  kind: 'parapet' | 'railing';
  /** Stretches (world coordinate along the edge) left open: route openings, or where a taller wall stands. */
  gaps?: readonly Span[];
}

type EdgeMap = Partial<Record<Side, EdgeSpec>>;

/** `whole` minus every span in `gaps`, as a sorted list of the remaining stretches. */
function subtractSpans(whole: Span, gaps: readonly Span[]): Span[] {
  let pieces: Span[] = [whole];
  for (const [gapFrom, gapTo] of gaps) {
    const next: Span[] = [];
    for (const [from, to] of pieces) {
      if (gapTo <= from || gapFrom >= to) {
        next.push([from, to]);
        continue;
      }
      if (gapFrom > from) next.push([from, gapFrom]);
      if (gapTo < to) next.push([gapTo, to]);
    }
    pieces = next;
  }
  return pieces.filter(([from, to]) => to - from > 0.05);
}

/** Small deterministic random source for the dressing of off-route roofs. */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class LayoutBuilder {
  readonly boxes: LevelBox[] = [];
  readonly decor: DecorItem[] = [];

  box(
    name: string,
    min: Vec3Tuple,
    max: Vec3Tuple,
    mat: MaterialKey,
    style: BoxStyle = 'plain',
    extra: Partial<LevelBox> = {},
  ): void {
    this.boxes.push({ min, max, mat, style, name, ...extra });
  }

  /**
   * A building: a facade body from the street up, with a walkable roof slab
   * on top. `inset` pulls the body in under the slab (a small cornice); wall
   * run / climb walls use 0 so the face is one flat plane.
   * Buildings are not wall-run surfaces (see the note on wall runs at the top).
   */
  tower(name: string, r: RoofRect, facade: FacadeKind, inset = 0.2, slabMat: MaterialKey = 'white'): void {
    this.box(
      `${name}:body`,
      [r.x0 + inset, STREET_Y, r.z0 + inset],
      [r.x1 - inset, r.top - SLAB, r.z1 - inset],
      facade === 'glass' ? 'glass' : 'white',
      'building',
      { facade, noWallRun: true },
    );
    this.box(`${name}:roof`, [r.x0, r.top - SLAB, r.z0], [r.x1, r.top, r.z1], slabMat, 'roof', { noWallRun: true });
  }

  /**
   * A wall-run tower: a flush building whose body is cut into up to three
   * pieces along `axis`, so that only the stretch `runnable` (world
   * coordinates along that axis) can be wall-run. The pieces share their
   * planes, so the walls stay flat and continuous.
   */
  wallRunTower(name: string, r: RoofRect, facade: FacadeKind, axis: 'x' | 'z', runnable: Span): void {
    const from = axis === 'x' ? r.x0 : r.z0;
    const to = axis === 'x' ? r.x1 : r.z1;
    const pieces: Array<[string, number, number, boolean]> = [
      ['body-before', from, runnable[0], false],
      ['body', runnable[0], runnable[1], true],
      ['body-after', runnable[1], to, false],
    ];
    for (const [part, a, b, canRun] of pieces) {
      if (b - a < 0.05) continue;
      const min: Vec3Tuple = axis === 'x' ? [a, STREET_Y, r.z0] : [r.x0, STREET_Y, a];
      const max: Vec3Tuple = axis === 'x' ? [b, r.top - SLAB, r.z1] : [r.x1, r.top - SLAB, b];
      this.box(`${name}:${part}`, min, max, facade === 'glass' ? 'glass' : 'white', 'building', canRun ? { facade } : { facade, noWallRun: true });
    }
    this.box(`${name}:roof`, [r.x0, r.top - SLAB, r.z0], [r.x1, r.top, r.z1], 'white', 'roof', { noWallRun: true });
  }

  /**
   * Low parapet walls or railings along the chosen edges of a roof. Edges
   * that are not listed stay completely open (landing edges of the route).
   */
  edges(name: string, r: RoofRect, map: EdgeMap): void {
    // Stretches along the north and south edges first: the east / west pieces
    // stop short of them so corners never overlap.
    const spansOf = (side: Side): Span[] => {
      const spec = map[side];
      if (!spec) return [];
      const alongX = side === 'n' || side === 's';
      return subtractSpans(alongX ? [r.x0, r.x1] : [r.z0, r.z1], spec.gaps ?? []);
    };
    const thicknessOf = (side: Side): number => (map[side]?.kind === 'railing' ? 0 : PARAPET_THICKNESS);
    const northSpans = spansOf('n');
    const southSpans = spansOf('s');
    const westSpans = spansOf('w');
    const eastSpans = spansOf('e');
    const coversCorner = (spans: Span[], x: number): boolean => spans.some(([from, to]) => x >= from - 1e-6 && x <= to + 1e-6);

    for (const side of ['n', 's', 'w', 'e'] as const) {
      const spec = map[side];
      if (!spec) continue;
      const alongX = side === 'n' || side === 's';
      const railing = spec.kind === 'railing';
      const thickness = railing ? RAILING_THICKNESS : PARAPET_THICKNESS;
      const inset = railing ? RAILING_INSET : 0;
      const height = railing ? RAILING_HEIGHT : PARAPET_HEIGHT;
      let index = 0;
      for (let [from, to] of spansOf(side)) {
        if (!alongX) {
          // Trim where a north / south parapet already fills the corner.
          const cornerX = side === 'w' ? r.x0 : r.x1;
          if (from <= r.z0 + 1e-6 && coversCorner(northSpans, cornerX)) from = r.z0 + thicknessOf('n');
          if (to >= r.z1 - 1e-6 && coversCorner(southSpans, cornerX)) to = r.z1 - thicknessOf('s');
        } else if (railing) {
          // A railing along the north / south edge stops at the east / west parapets
          // (those run the full length when the corner is not taken by a parapet).
          if (from <= r.x0 + 1e-6 && coversCorner(westSpans, side === 'n' ? r.z0 : r.z1)) from = r.x0 + thicknessOf('w');
          if (to >= r.x1 - 1e-6 && coversCorner(eastSpans, side === 'n' ? r.z0 : r.z1)) to = r.x1 - thicknessOf('e');
        }
        if (to - from < 0.05) continue;
        let min: Vec3Tuple;
        let max: Vec3Tuple;
        if (side === 'n') {
          min = [from, r.top, r.z0 + inset];
          max = [to, r.top + height, r.z0 + inset + thickness];
        } else if (side === 's') {
          min = [from, r.top, r.z1 - inset - thickness];
          max = [to, r.top + height, r.z1 - inset];
        } else if (side === 'w') {
          min = [r.x0 + inset, r.top, from];
          max = [r.x0 + inset + thickness, r.top + height, to];
        } else {
          min = [r.x1 - inset - thickness, r.top, from];
          max = [r.x1 - inset, r.top + height, to];
        }
        this.box(`${name}:${spec.kind}-${side}${index++}`, min, max, railing ? 'metal' : 'white', railing ? 'railing' : 'plain');
      }
    }
  }

  /**
   * Stairwell hut with a door slab (visual only) on one face. A red door is a
   * "this way" landmark; dark doors are just doors.
   */
  stairHut(name: string, x0: number, z0: number, x1: number, z1: number, floor: number, doorSide: Side, doorMat: MaterialKey): void {
    const height = 2.9;
    this.box(`${name}:body`, [x0, floor, z0], [x1, floor + height, z1], 'panel', 'plain', { noWallRun: true });
    this.box(`${name}:cap`, [x0 - 0.15, floor + height, z0 - 0.15], [x1 + 0.15, floor + height + 0.14, z1 + 0.15], 'white', 'roof', { noWallRun: true });
    const doorWidth = 1.1;
    const doorHeight = 2.15;
    const depth = 0.05;
    const frame = 0.09;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    // A dark frame plate flat on the wall, and the door slab on top of it (`inner`..`outer` = distance from the wall).
    const slab = (grow: number, inner: number, outer: number, mat: MaterialKey, part: string): void => {
      const half = doorWidth / 2 + grow;
      const top = floor + doorHeight + grow;
      let min: Vec3Tuple;
      let max: Vec3Tuple;
      if (doorSide === 'n') {
        min = [cx - half, floor, z0 - outer];
        max = [cx + half, top, z0 - inner];
      } else if (doorSide === 's') {
        min = [cx - half, floor, z1 + inner];
        max = [cx + half, top, z1 + outer];
      } else if (doorSide === 'w') {
        min = [x0 - outer, floor, cz - half];
        max = [x0 - inner, top, cz + half];
      } else {
        min = [x1 + inner, floor, cz - half];
        max = [x1 + outer, top, cz + half];
      }
      this.box(`${name}:${part}`, min, max, mat, 'plain', { collide: false });
    };
    slab(frame, 0, depth * 0.5, 'dark', 'door-frame');
    slab(0, depth * 0.5, depth, doorMat, 'door');
  }

  acUnit(name: string, x0: number, z0: number, x1: number, z1: number, floor: number, height = 1.3): void {
    this.box(name, [x0, floor, z0], [x1, floor + height, z1], 'metal', 'acUnit');
  }

  /** A raised skylight: a low framed glass pane (low enough to walk over). */
  skylight(name: string, x0: number, z0: number, x1: number, z1: number, floor: number): void {
    this.box(name, [x0, floor, z0], [x1, floor + 0.22, z1], 'glass', 'glassPanel');
  }

  /**
   * A ventilation duct spanning a roof from edge to edge, carried on posts,
   * that the runner has to slide under. `redSpan` (across the travel axis) is
   * painted red where the route passes; the rest is white (a whole roof width
   * of red would be a wall of it at eye level). All pieces are noClimb: the
   * only way past is underneath.
   */
  slideDuct(o: SlideObstacle, redSpan: Span | null, postsAt: readonly number[]): void {
    const r = o.roof;
    const bottom = r.top + o.clearance;
    const top = bottom + DUCT_THICKNESS;
    const alongX = o.travel === 'x';
    // Extent across the travel direction: the whole roof width.
    const acrossFrom = alongX ? r.z0 : r.x0;
    const acrossTo = alongX ? r.z1 : r.x1;
    const piece = (part: string, from: number, to: number, mat: MaterialKey): void => {
      if (to - from < 0.05) return;
      const min: Vec3Tuple = alongX ? [o.from, bottom, from] : [from, bottom, o.from];
      const max: Vec3Tuple = alongX ? [o.to, top, to] : [to, top, o.to];
      this.box(`${o.name}:${part}`, min, max, mat, 'vent', { noClimb: true, noWallRun: true });
    };
    if (redSpan) {
      piece('left', acrossFrom, redSpan[0], 'white');
      piece('red', redSpan[0], redSpan[1], 'red');
      piece('right', redSpan[1], acrossTo, 'white');
    } else {
      piece('red', acrossFrom, acrossTo, 'red');
    }
    // Posts: slim legs under the duct (centred on its depth).
    const mid = (o.from + o.to) / 2;
    const half = Math.min(0.2, (o.to - o.from) / 2);
    postsAt.forEach((across, i) => {
      const min: Vec3Tuple = alongX ? [mid - half, r.top, across - 0.15] : [across - 0.15, r.top, mid - half];
      const max: Vec3Tuple = alongX ? [mid + half, bottom, across + 0.15] : [across + 0.15, bottom, mid + half];
      this.box(`${o.name}:post${i}`, min, max, 'gray', 'plain', { noClimb: true, noWallRun: true });
    });
  }

  /**
   * A thin red deck (bridge beam, take-off plank). `girders` are the two
   * steel beams under its long edges; they are visual only.
   */
  redDeck(name: string, r: RoofRect, alongX: boolean): void {
    const thickness = 0.3;
    this.box(`${name}:deck`, [r.x0, r.top - thickness, r.z0], [r.x1, r.top, r.z1], 'red', 'roof');
    const girder = (part: string, offset: number): void => {
      const min: Vec3Tuple = alongX ? [r.x0, r.top - 0.85, offset] : [offset, r.top - 0.85, r.z0];
      const max: Vec3Tuple = alongX ? [r.x1, r.top - thickness, offset + 0.18] : [offset + 0.18, r.top - thickness, r.z1];
      this.box(`${name}:${part}`, min, max, 'gray', 'plain', { collide: false });
    };
    if (alongX) {
      girder('girder-a', r.z0 + 0.12);
      girder('girder-b', r.z1 - 0.3);
    } else {
      girder('girder-a', r.x0 + 0.12);
      girder('girder-b', r.x1 - 0.3);
    }
  }

  mark(shape: 'arrow' | 'chevrons' | 'stripe' | 'rect', x: number, y: number, z: number, width: number, length: number, yaw: number, mat: MaterialKey = 'red'): void {
    this.decor.push({ type: 'floorMark', shape, center: [x, y, z], width, length, yaw, mat });
  }

  /**
   * Red markings of a jump-off point: a solid band on the very edge and a row
   * of chevrons leading to it. (x, z) is the point on the edge, `yaw` the
   * jump direction, `width` the width of the opening.
   */
  takeOff(x: number, y: number, z: number, yaw: number, width: number): void {
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    this.mark('rect', x - forwardX * 0.3, y, z - forwardZ * 0.3, width, 0.5, yaw);
    this.mark('chevrons', x - forwardX * 3.4, y, z - forwardZ * 3.4, Math.min(1.8, width * 0.6), 3.6, yaw);
  }

  pipe(from: Vec3Tuple, to: Vec3Tuple, radius: number, mat: MaterialKey): void {
    this.decor.push({ type: 'pipe', from, to, radius, mat });
  }

  /**
   * Scenery for a roof the route never touches: a parapet all round plus a
   * few machines, picked deterministically from `seed`.
   */
  dressOffRouteRoof(name: string, r: RoofRect, seed: number): void {
    const random = createRandom(seed);
    this.edges(name, r, { n: { kind: 'parapet' }, s: { kind: 'parapet' }, w: { kind: 'parapet' }, e: { kind: 'parapet' } });
    const width = r.x1 - r.x0;
    const depth = r.z1 - r.z0;
    // The stair core stands near the south edge; the machines keep to the rest of the roof.
    const coreDepth = 3.5;
    const coreZ = r.z1 - 1.7 - coreDepth;
    const coreX = r.x0 + 1.5 + random() * Math.max(0, width - 7);
    this.box(`${name}:core`, [coreX, r.top, coreZ], [coreX + 4, r.top + 3.2, coreZ + coreDepth], 'panel', 'plain', { noWallRun: true });
    this.decor.push({ type: 'antenna', base: [coreX + 2, r.top + 3.2, coreZ + coreDepth / 2], height: 6 + random() * 6 });
    // A row of AC units along the longer axis, north of the core.
    const freeDepth = coreZ - 1 - r.z0;
    const units = 2 + Math.floor(random() * 3);
    const alongX = width >= depth;
    for (let i = 0; i < units; i++) {
      const t = (i + 0.5) / units;
      const cx = alongX ? r.x0 + 2 + t * (width - 4) : r.x0 + 2.2 + random() * Math.max(0, width - 4.4);
      const cz = alongX ? r.z0 + 2 + random() * Math.max(0, freeDepth - 3.2) : r.z0 + 2 + t * Math.max(0, freeDepth - 3.2);
      this.acUnit(`${name}:ac${i}`, cx - 1.1, cz - 0.8, cx + 1.1, cz + 0.8, r.top, 1.2 + random() * 0.4);
    }
    // An exhaust fan beside the core.
    const fanRadius = 0.9 + random() * 0.3;
    const fanX = coreX + 4 + fanRadius + 0.8 < r.x1 - 0.6 ? coreX + 4 + fanRadius + 0.8 : coreX - fanRadius - 0.8;
    this.decor.push({ type: 'fan', center: [fanX, r.top, coreZ + coreDepth / 2], radius: fanRadius });
  }
}

// ---------------------------------------------------------------------------
// Triggers
// ---------------------------------------------------------------------------

/** A trigger volume standing on a floor: from half a metre below it to 4.5 m above. */
function zone(x0: number, x1: number, z0: number, z1: number, floor: number): TriggerBox {
  return { min: [Math.min(x0, x1), floor - 0.5, Math.min(z0, z1)], max: [Math.max(x0, x1), floor + 4.5, Math.max(z0, z1)] };
}

// ---------------------------------------------------------------------------
// The level
// ---------------------------------------------------------------------------

export function buildLevelLayout(): RouteLevelLayout {
  const b = new LayoutBuilder();
  const { A, B, C, D, E, F, G, H, I, J, K, L1, L2, L3, L4, L5 } = ROOFS;
  const [tutorialDuct, duct1, duct2, duct3a, duct3b, comboDuct] = SLIDE_OBSTACLES as readonly [
    SlideObstacle,
    SlideObstacle,
    SlideObstacle,
    SlideObstacle,
    SlideObstacle,
    SlideObstacle,
  ];
  const hints: HintZone[] = [];
  const hint = (trigger: TriggerBox, text: string): void => {
    hints.push({ trigger, text });
  };

  // =========================================================================
  // 1. MOVEMENT TUTORIAL - roof A, heading north (-Z) along x = 0
  // =========================================================================
  b.tower('roof-A', A, 'office');
  b.edges('roof-A', A, {
    s: { kind: 'parapet' },
    w: { kind: 'parapet' },
    e: { kind: 'parapet' },
    n: { kind: 'parapet', gaps: [[-3, 3]] },
  });
  // The stair hut the runner "came out of", right behind the start.
  b.stairHut('roof-A:hut', -3, 21.8, 3, 25.65, A.top, 'n', 'dark');
  b.decor.push({ type: 'antenna', base: [1.8, A.top + 3.04, 24.2], height: 7 });
  const innerWest = A.x0 + PARAPET_THICKNESS;
  const innerEast = A.x1 - PARAPET_THICKNESS;

  // Hop: a low cable tray across the roof (red where the route crosses it).
  {
    const o = TUTORIAL_CURB;
    const y1 = A.top + o.height;
    b.box('tutorial-curb:left', [innerWest, A.top, o.from], [-2, y1, o.to], 'metal', 'vent');
    b.box('tutorial-curb:red', [-2, A.top, o.from], [2, y1, o.to], 'red', 'vent');
    b.box('tutorial-curb:right', [2, A.top, o.from], [innerEast, y1, o.to], 'metal', 'vent');
  }
  // Vault: a waist-high dividing wall (red where the route crosses it).
  {
    const o = TUTORIAL_VAULT;
    const y1 = A.top + o.height;
    b.box('tutorial-vault:left', [innerWest, A.top, o.from], [-2.5, y1, o.to], 'white');
    b.box('tutorial-vault:red', [-2.5, A.top, o.from], [2.5, y1, o.to], 'red');
    b.box('tutorial-vault:right', [2.5, A.top, o.from], [innerEast, y1, o.to], 'white');
  }
  // Slide: a big duct across the whole roof.
  b.slideDuct(tutorialDuct, [-4, 4], [innerWest + 0.15, -4.2, 4.2, innerEast - 0.15]);

  // Dressing, all clear of the central lane (|x| < 4).
  b.acUnit('roof-A:ac0', 5.6, 15.2, 8.0, 17.0, A.top);
  b.acUnit('roof-A:ac1', 5.6, 17.8, 8.0, 19.6, A.top);
  b.acUnit('roof-A:ac2', 5.6, 6.4, 9.4, 8.2, A.top, 1.5);
  b.skylight('roof-A:skylight0', -9.4, 14.5, -5.6, 19.5, A.top);
  b.skylight('roof-A:skylight1', -9.4, 6.5, -5.6, 11.5, A.top);
  b.skylight('roof-A:skylight2', -9.4, -9.6, -5.6, -5.6, A.top);
  b.acUnit('roof-A:ac3', 6.2, -9.4, 8.6, -7.6, A.top);
  // The tall machines stand BEHIND the duct (north of it): in front of it they would be launch pads onto its top.
  b.acUnit('roof-A:ac4', 6.2, -27.4, 9.6, -25.4, A.top, 1.5);
  b.box('roof-A:vent-stack', [-8.6, A.top, -26.8], [-7.2, A.top + 1.7, -25.4], 'metal', 'vent');
  // A red pipe along the west parapet leads the eye up the roof.
  b.pipe([innerWest + 0.14, A.top + 0.42, 21], [innerWest + 0.14, A.top + 0.42, -29.4], 0.09, 'red');
  // A white duct runs from the hut to the east parapet and along it to a riser.
  b.box('roof-A:vent-run0', [3.15, A.top, 23], [innerEast - 0.7, A.top + 0.5, 23.7], 'white', 'vent');
  b.box('roof-A:vent-run1', [innerEast - 0.7, A.top, 10.5], [innerEast, A.top + 0.5, 23.7], 'white', 'vent');
  b.box('roof-A:vent-riser', [innerEast - 0.9, A.top, 9.5], [innerEast, A.top + 1.5, 10.5], 'metal', 'vent');
  b.pipe([innerEast - 0.12, A.top + 0.3, 9.2], [innerEast - 0.12, A.top + 0.3, -3.9], 0.07, 'metal');
  b.mark('arrow', 0, A.top, 12, 1.5, 4.2, YAW_NORTH);
  b.mark('chevrons', 0, A.top, -8.4, 1.6, 3.2, YAW_NORTH);
  b.mark('chevrons', 0, A.top, -17.4, 1.6, 3.2, YAW_NORTH);
  b.takeOff(0, A.top, A.z0, YAW_NORTH, 6);

  hint(zone(A.x0, A.x1, 13, A.z1, A.top), '[W][A][S][D] Move   [MOUSE] Look');
  hint(zone(A.x0, A.x1, 5, 13, A.top), '[SHIFT] Sprint');
  hint(zone(A.x0, A.x1, TUTORIAL_CURB.to, 5, A.top), '[SPACE] Jump');
  hint(zone(A.x0, A.x1, TUTORIAL_VAULT.to, TUTORIAL_CURB.from, A.top), '[E] Vault');
  // C first: Ctrl + W is the browser's "close tab" shortcut.
  hint(zone(A.x0, A.x1, tutorialDuct.to, TUTORIAL_VAULT.from, A.top), '[C] or [CTRL] Slide');
  hint(zone(A.x0, A.x1, A.z0 - 1.5, tutorialDuct.from, A.top), '[SHIFT] + [SPACE] Sprint and jump the gap');

  // --- Roof B: the easy landing, checkpoint 1 --------------------------------
  b.tower('roof-B', B, 'concrete');
  b.edges('roof-B', B, {
    s: { kind: 'parapet', gaps: [[-6, 6]] },
    n: { kind: 'parapet', gaps: [[-3, 3]] },
    w: { kind: 'parapet' },
    e: { kind: 'parapet' },
  });
  b.acUnit('roof-B:ac0', 4.8, -49.6, 7.2, -47.8, B.top);
  b.acUnit('roof-B:ac1', 4.8, -47.0, 7.2, -45.2, B.top);
  b.skylight('roof-B:skylight', -7.6, -45.5, -4.6, -39.5, B.top);
  b.takeOff(0, B.top, B.z0, YAW_NORTH, 6);
  hint(zone(B.x0, B.x1, -46, B.z1, B.top), '[R] Restart from checkpoint');
  // The tutorial gap can be walked; from here on every gap needs the sprint.
  hint(zone(B.x0, B.x1, B.z0 - 1.5, -46, B.top), '[SHIFT] Sprint - the gaps ahead need a running jump');

  // =========================================================================
  // 2. ROOFTOP JUMPS - B -> C, beam bridge to D, turn east, drop to E, ledge F
  // =========================================================================
  b.tower('roof-C', C, 'glass');
  b.edges('roof-C', C, {
    s: { kind: 'parapet', gaps: [[-6, 6]] },
    n: { kind: 'parapet', gaps: [[-1.5, 1.5]] },
    w: { kind: 'railing' },
    e: { kind: 'railing' },
  });
  b.stairHut('roof-C:hut', -7.3, -66.5, -3.9, -62, C.top, 'e', 'dark');
  b.acUnit('roof-C:ac0', 4.4, -63.6, 6.8, -61.8, C.top);
  b.skylight('roof-C:skylight', 3.6, -70.2, 6.8, -66.4, C.top);
  b.mark('chevrons', 0, C.top, -68.6, 1.4, 3.4, YAW_NORTH);

  // The narrow bridge: a red beam with two girders below it (girders are visual only).
  b.redDeck('bridge', BRIDGE, false);

  b.tower('roof-D', D, 'office');
  b.edges('roof-D', D, {
    s: { kind: 'parapet', gaps: [[-1.5, 1.5]] },
    n: { kind: 'parapet' },
    w: { kind: 'parapet' },
    e: { kind: 'parapet', gaps: [[-95, -89]] },
  });
  b.stairHut('roof-D:hut', -7.3, -99.3, -3.3, -95.6, D.top, 'e', 'dark');
  b.decor.push({ type: 'antenna', base: [-5.3, D.top + 3.04, -97.4], height: 9 });
  b.acUnit('roof-D:ac0', 3.6, -99.2, 6.0, -97.4, D.top);
  // The turn: a big arrow pointing east and a red pipe sweeping round the corner.
  b.mark('arrow', -0.4, D.top, LANES.east, 1.7, 4.4, YAW_EAST);
  b.pipe([D.x0 + PARAPET_THICKNESS + 0.14, D.top + 0.42, -84.6], [D.x0 + PARAPET_THICKNESS + 0.14, D.top + 0.42, -99.5], 0.09, 'red');
  b.takeOff(D.x1, D.top, LANES.east, YAW_EAST, 6);

  // --- Roof E: the drop ------------------------------------------------------
  b.tower('roof-E', E, 'concrete');
  b.edges('roof-E', E, { n: { kind: 'parapet' }, s: { kind: 'parapet' } });
  b.acUnit('roof-E:ac0', 15.5, E.z0 + 0.8, 17.9, E.z0 + 2.6, E.top);
  b.acUnit('roof-E:ac1', 18.7, E.z0 + 0.8, 21.1, E.z0 + 2.6, E.top);
  b.acUnit('roof-E:ac2', 21.9, E.z0 + 0.8, 24.3, E.z0 + 2.6, E.top);
  b.skylight('roof-E:skylight0', 16, E.z1 - 3.6, 21, E.z1 - 1.2, E.top);
  b.skylight('roof-E:skylight1', 24, E.z1 - 3.6, 29, E.z1 - 1.2, E.top);
  b.box('roof-E:vent-run', [25.6, E.top, E.z0 + PARAPET_THICKNESS], [34.4, E.top + 0.55, E.z0 + PARAPET_THICKNESS + 0.8], 'white', 'vent');
  b.box('roof-E:vent-riser', [34.4, E.top, E.z0 + PARAPET_THICKNESS], [35.4, E.top + 1.4, E.z0 + PARAPET_THICKNESS + 1], 'metal', 'vent');
  b.pipe([12, E.top + 0.42, E.z1 - PARAPET_THICKNESS - 0.14], [37.2, E.top + 0.42, E.z1 - PARAPET_THICKNESS - 0.14], 0.09, 'red');
  b.mark('chevrons', 31.5, E.top, LANES.east, 1.8, 3.6, YAW_EAST);
  hint(zone(26, E.x1, E.z0, E.z1, E.top), '[SPACE] Jump at the red ledge - you grab it and climb up');

  // --- Roof F: the climbable ledge (2.6 m above E) ------------------------------
  // The body is flush with the slab so the face the runner climbs is one flat wall.
  b.tower('roof-F', F, 'glass', 0);
  b.edges('roof-F', F, {
    w: { kind: 'parapet', gaps: [[-95, -89]] },
    e: { kind: 'parapet', gaps: [[-95, -89]] },
    n: { kind: 'railing' },
    s: { kind: 'railing' },
  });
  // Red panel on the wall and a red band along the lip: "climb here".
  b.box('ledge:panel', [F.x0 - 0.04, E.top, -95], [F.x0, F.top - 0.02, -89], 'red', 'plain', { collide: false });
  b.mark('rect', F.x0 + 0.3, F.top, LANES.east, 6, 0.5, YAW_EAST);
  // Stair hut with a red door facing the approaching runner: the landmark above the ledge.
  b.stairHut('roof-F:hut', 43.5, F.z0 + 0.4, 47.5, F.z0 + 3.6, F.top, 'w', 'red');
  b.decor.push({ type: 'antenna', base: [45.5, F.top + 3.04, F.z0 + 2], height: 8 });
  b.acUnit('roof-F:ac0', 41, F.z1 - 2.4, 43.4, F.z1 - 0.6, F.top);
  b.takeOff(F.x1, F.top, LANES.east, YAW_EAST, 6);

  // =========================================================================
  // 3. SLIDING CHALLENGE - roof G, heading east (+X) along z = -92
  // =========================================================================
  b.tower('roof-G', G, 'office');
  b.edges('roof-G', G, {
    n: { kind: 'parapet', gaps: [[TOWER_W.x0, G.x1]] },
    s: { kind: 'parapet' },
    // The only opening in the east edge is where the take-off plank starts, right beside the wall.
    e: { kind: 'parapet', gaps: [[PLANK_4.z0, PLANK_4.z1 + PLANK_OPENING_MARGIN]] },
  });
  {
    const north = G.z0 + PARAPET_THICKNESS + 0.15;
    const south = G.z1 - PARAPET_THICKNESS - 0.15;
    // Red over the middle of the roof, where the route runs; white towards the parapets.
    const red: Span = [LANES.east - 3.5, LANES.east + 3.5];
    b.slideDuct(duct1, red, [north, south]);
    b.slideDuct(duct2, red, [north, south]);
    b.slideDuct(duct3a, red, [north, south]);
    b.slideDuct(duct3b, red, [north, south]);
    // Extra posts for the deep duct 2 (one pair near each end).
    for (const [i, x] of [duct2.from + 0.4, duct2.to - 0.4].entries()) {
      for (const [j, z] of [north, south].entries()) {
        b.box(`${duct2.name}:end-post${i}${j}`, [x - 0.15, G.top, z - 0.15], [x + 0.15, G.top + duct2.clearance, z + 0.15], 'gray', 'plain', { noClimb: true, noWallRun: true });
      }
    }
    for (const duct of [duct1, duct2, duct3a]) {
      b.mark('chevrons', duct.from - 3.4, G.top, LANES.east, 1.8, 3.6, YAW_EAST);
    }
    // Machines along the parapets between the ducts; the middle 9 m stay free. Each pair
    // stands right BEHIND a duct, at least 6 m short of the next one: too far to jump
    // from a machine onto the next duct's top.
    b.acUnit('roof-G:ac0', 73.3, north + 0.1, 75.7, north + 1.9, G.top);
    b.acUnit('roof-G:ac1', 74.0, south - 1.9, 76.4, south - 0.1, G.top);
    b.acUnit('roof-G:ac2', 86.2, north + 0.1, 88.6, north + 1.9, G.top, 1.5);
    b.acUnit('roof-G:ac3', 86.9, south - 1.9, 89.3, south - 0.1, G.top);
    b.skylight('roof-G:skylight', 63, south - 3.2, 67, south - 0.4, G.top);
    b.pipe([G.x0 + 1, G.top + 0.42, G.z1 - PARAPET_THICKNESS - 0.14], [101.5, G.top + 0.42, G.z1 - PARAPET_THICKNESS - 0.14], 0.09, 'red');
    b.acUnit('roof-G:ac4', 106.6, south - 1.9, 109.8, south - 0.1, G.top, 1.5);
    b.skylight('roof-G:skylight2', 104.5, -91.5, 108.5, -88.5, G.top);
  }
  hint(zone(G.x0, duct1.from, G.z0, G.z1, G.top), '[C] Slide under the red ducts - keep your speed');

  // =========================================================================
  // 4. WALL RUN - 13 m gap G -> H along the south face of tower W (wall on the left)
  // =========================================================================
  b.wallRunTower('wallrun-tower-W', TOWER_W, 'concrete', 'x', WALL_RUN_4);
  b.dressOffRouteRoof('wallrun-tower-W', TOWER_W, 11);
  // The take-off: a red plank along the wall, sticking out over the gap.
  b.redDeck('wallrun4-plank', PLANK_4, true);
  // Red wall-run panel (visual only, 4 cm proud of the wall): exactly the stretch that can be run,
  // from the end of the plank to a little over the landing roof.
  b.box('wallrun4:panel', [WALL_RUN_4[0], G.top + 0.25, TOWER_W.z1], [WALL_RUN_4[1], G.top + 3.1, TOWER_W.z1 + 0.04], 'red', 'plain', { collide: false });
  b.pipe([TOWER_W.x0 + 0.5, G.top + 3.6, TOWER_W.z1 + 0.12], [TOWER_W.x1 - 0.5, G.top + 3.6, TOWER_W.z1 + 0.12], 0.1, 'red');
  // An arrow steers the runner to the wall, chevrons lead onto the plank, and a white
  // bar across the end of the plank marks the take-off. (Red is kept for the plank and
  // the wall themselves: the roof in front of them is not a place to jump from.)
  b.mark('arrow', 102.6, G.top, -95.4, 1.6, 4.2, YAW_EAST + 0.62);
  b.mark('chevrons', G.x1 - 2.6, G.top, G.z0 + PLANK_WIDTH / 2, 0.9, 3.6, YAW_EAST);
  b.mark('rect', PLANK_4.x1 - 0.3, PLANK_4.top, PLANK_4.z0 + PLANK_WIDTH / 2, PLANK_WIDTH, 0.36, YAW_EAST, 'white');
  hint(zone(TOWER_W.x0, PLANK_4.x1 + 1.5, G.z0, G.z1, G.top), '[SPACE] Jump off the red plank and ride the red wall to the far roof');

  b.tower('roof-H', H, 'glass');
  b.edges('roof-H', H, {
    n: { kind: 'parapet', gaps: [[H.x0, TOWER_W.x1]] },
    e: { kind: 'railing' },
    // The opening lines up with roof I (which starts at x = 135.5): every straight jump through it lands.
    s: { kind: 'parapet', gaps: [[I.x0 + 0.4, I.x0 + 5.6]] },
  });
  // Red door straight ahead of the wall run: the landmark for the landing.
  b.stairHut('roof-H:hut', 146.2, -96.5, 150.4, -92.3, H.top, 'w', 'red');
  b.decor.push({ type: 'antenna', base: [148.3, H.top + 3.04, -94.4], height: 8 });
  b.acUnit('roof-H:ac0', 146.4, -85.4, 150.2, -83.4, H.top, 1.5);
  b.skylight('roof-H:skylight', 130.5, -88, 134, -82.5, H.top);
  b.mark('arrow', 135.6, H.top, -94.6, 1.7, 4.4, YAW_SOUTH + 0.75);
  b.takeOff(I.x0 + 3, H.top, H.z1, YAW_SOUTH, 5.2);

  // =========================================================================
  // 5. PARKOUR COMBINATION - heading south (+Z): jump, vault, wall run (wall on the right), slide, jump
  // =========================================================================
  b.wallRunTower('wallrun-tower-W2', TOWER_W2, 'office', 'z', WALL_RUN_5);
  b.dressOffRouteRoof('wallrun-tower-W2', TOWER_W2, 23);

  b.tower('roof-I', I, 'concrete');
  b.edges('roof-I', I, {
    w: { kind: 'parapet', gaps: [[TOWER_W2.z0, I.z1]] },
    e: { kind: 'railing' },
    // Like on G: the only opening is where the take-off plank starts.
    s: { kind: 'parapet', gaps: [[PLANK_5.x0, PLANK_5.x1 + PLANK_OPENING_MARGIN]] },
  });
  {
    // The vault: a red barrier with a duct crossing right above it. The window between
    // them is what E carries the runner through; a jump runs into the duct.
    const o = COMBO_VAULT;
    const x0 = I.x0 + PARAPET_THICKNESS;
    const x1 = I.x1 - RAILING_INSET - RAILING_THICKNESS;
    b.box('combo-vault', [x0, I.top, o.from], [x1, I.top + o.height, o.to], 'red');
    const under = I.top + VAULT_WINDOW.clearance;
    const flags = { noClimb: true, noWallRun: true };
    // The duct runs from roof edge to roof edge, over the parapet and the railing too.
    b.box('combo-vault:duct', [I.x0, under, o.from - 0.1], [I.x1, under + VAULT_WINDOW.thickness, o.to + 0.1], 'white', 'vent', flags);
    // Its legs stand on the two ends of the barrier and fill the space over the parapet
    // and the railing, so the top of neither is a way around the window.
    b.box('combo-vault:post0', [I.x0, I.top + PARAPET_HEIGHT, o.from + 0.1], [x0 + 0.3, under, o.to - 0.1], 'gray', 'plain', flags);
    b.box('combo-vault:post1', [x1 - 0.3, I.top + o.height, o.from + 0.1], [I.x1, under, o.to - 0.1], 'gray', 'plain', flags);
  }
  b.mark('chevrons', LANES.south, I.top, -71.4, 1.6, 3, YAW_SOUTH);
  b.mark('arrow', 137.0, I.top, -63.9, 1.4, 3.4, YAW_SOUTH - 0.35);
  b.mark('chevrons', I.x0 + PLANK_WIDTH / 2, I.top, I.z1 - 2.6, 0.9, 3.6, YAW_SOUTH);
  b.redDeck('wallrun5-plank', PLANK_5, false);
  b.mark('rect', PLANK_5.x0 + PLANK_WIDTH / 2, PLANK_5.top, PLANK_5.z1 - 0.3, PLANK_WIDTH, 0.36, YAW_SOUTH, 'white');
  b.box('wallrun5:panel', [TOWER_W2.x1, I.top + 0.25, WALL_RUN_5[0]], [TOWER_W2.x1 + 0.04, I.top + 3.1, WALL_RUN_5[1]], 'red', 'plain', { collide: false });
  b.pipe([TOWER_W2.x1 + 0.12, I.top + 3.6, TOWER_W2.z0 + 0.5], [TOWER_W2.x1 + 0.12, I.top + 3.6, TOWER_W2.z1 - 0.5], 0.1, 'red');
  b.acUnit('roof-I:ac0', 142.4, -60.4, 144.8, -58.4, I.top);
  hint(zone(I.x0, I.x1, I.z0, COMBO_VAULT.from, I.top), '[E] Vault the red barrier');
  hint(zone(I.x0, I.x1, COMBO_VAULT.to, PLANK_5.z1 + 1.5, I.top), '[SPACE] Jump off the plank and wall-run the red wall on your right');

  b.tower('roof-J', J, 'glass');
  // The wall of tower W2 runs along the whole west side, and nothing stands in the
  // first metre beside it: a runner coming off the wall run lands on that line and
  // must be able to keep it all the way to the take-off (no duct leg, no parapet stub).
  // The east edge is a parapet, not a railing: a railing's top would be a step up to the duct.
  b.edges('roof-J', J, {
    e: { kind: 'parapet' },
    s: { kind: 'parapet', gaps: [[J.x0, 141.1]] },
  });
  // Red from the wall to past the take-off lane (everywhere a runner off the wall run arrives), white beyond.
  b.slideDuct(comboDuct, [J.x0, LANES.southExit + 3.5], [J.x1 - PARAPET_THICKNESS - 0.15]);
  b.mark('chevrons', LANES.southExit, J.top, comboDuct.from - 3, 1.8, 3.2, YAW_SOUTH);
  b.acUnit('roof-J:ac0', 147.4, -24.6, 150.6, -22.6, J.top, 1.5);
  b.takeOff(LANES.southExit, J.top, J.z1, YAW_SOUTH, 5.2);
  hint(zone(J.x0, J.x1, J.z0, comboDuct.from, J.top), '[C] Slide');

  // --- Roof K: checkpoint 5, the route turns west -----------------------------
  b.tower('roof-K', K, 'office');
  b.edges('roof-K', K, {
    n: { kind: 'parapet', gaps: [[131, 146]] },
    e: { kind: 'railing' },
    s: { kind: 'parapet' },
    w: { kind: 'parapet', gaps: [[-1, 5]] },
  });
  // Straight ahead of the runner arriving from J: a hut with a red door marks the turn.
  b.stairHut('roof-K:hut', 136.2, 4.9, 140.8, 8.65, K.top, 'n', 'red');
  b.decor.push({ type: 'antenna', base: [139.6, K.top + 3.04, 7], height: 9 });
  b.acUnit('roof-K:ac0', 146.2, -11.8, 149.2, -9.8, K.top, 1.5);
  b.acUnit('roof-K:ac1', 144.6, 5.6, 147.0, 7.4, K.top);
  b.box('roof-K:vent-run', [143.4, K.top, -0.6], [149.6, K.top + 0.55, 0.2], 'white', 'vent');
  b.skylight('roof-K:skylight', 126, -11.5, 130, -7.5, K.top);
  b.mark('arrow', 135.2, K.top, -1.6, 1.7, 4.4, YAW_WEST - 0.55);
  b.takeOff(K.x0, K.top, LANES.west, YAW_WEST, 6);
  hint(zone(K.x0, K.x1, K.z0, K.z1, K.top), '[SHIFT] Final sprint - head for the red gate');

  // =========================================================================
  // 6. FINAL SPRINT - heading west (-X) along z = 2: five jumps down a staircase of roofs
  // =========================================================================
  const stairs: Array<[string, RoofRect, FacadeKind]> = [
    ['roof-L1', L1, 'glass'],
    ['roof-L2', L2, 'concrete'],
    ['roof-L3', L3, 'office'],
    ['roof-L4', L4, 'glass'],
  ];
  stairs.forEach(([name, r, facade], i) => {
    b.tower(name, r, facade);
    // Parapet on one side, railing on the other, alternating; both ends stay open.
    b.edges(name, r, { n: { kind: i % 2 === 0 ? 'parapet' : 'railing' }, s: { kind: i % 2 === 0 ? 'railing' : 'parapet' } });
    b.acUnit(`${name}:ac`, r.x0 + 4.4, r.z1 - 2.6, r.x0 + 6.8, r.z1 - 0.9, r.top, 1.2);
    b.takeOff(r.x0, r.top, LANES.west, YAW_WEST, 5);
  });

  b.tower('roof-L5', L5, 'office');
  b.edges('roof-L5', L5, { n: { kind: 'parapet' }, s: { kind: 'parapet' }, w: { kind: 'parapet' } });
  // The finish gate: two red pillars and a beam, with beacons on both sides.
  {
    const gx0 = FINISH_GATE_X - 0.3;
    const gx1 = FINISH_GATE_X + 0.3;
    // The pillars stand against the parapets, so the gate spans the whole roof.
    const north = L5.z0 + PARAPET_THICKNESS + 0.6;
    const south = L5.z1 - PARAPET_THICKNESS - 0.6;
    const beam = L5.top + 5;
    b.box('finish-gate:pillar-n', [gx0, L5.top, north - 0.6], [gx1, beam, north], 'red', 'plain', { noWallRun: true });
    b.box('finish-gate:pillar-s', [gx0, L5.top, south], [gx1, beam, south + 0.6], 'red', 'plain', { noWallRun: true });
    b.box('finish-gate:beam', [gx0, beam, north - 0.6], [gx1, beam + 0.7, south + 0.6], 'red');
    b.decor.push({ type: 'beacon', base: [FINISH_GATE_X - 2.5, L5.top, north + 0.4], height: 30, mat: 'red' });
    b.decor.push({ type: 'beacon', base: [FINISH_GATE_X - 2.5, L5.top, south - 0.4], height: 30, mat: 'red' });
    b.mark('chevrons', FINISH_GATE_X + 6, L5.top, LANES.west, 2.6, 7, YAW_WEST);
    // The finish line itself: a hazard band across the roof, under the gate.
    b.mark('stripe', FINISH_GATE_X, L5.top, (north + south) / 2, south - north, 0.7, YAW_WEST);
  }
  b.stairHut('roof-L5:hut', 30, 4.4, 33.6, 8.4, L5.top, 'e', 'dark');
  b.acUnit('roof-L5:ac0', 30.4, -5.4, 33.4, -3.4, L5.top, 1.5);

  // =========================================================================
  // Neighbouring towers that frame the route. None can be reached: each is either far
  // taller than the route roofs around it, or so low that its roof is below the kill height.
  // =========================================================================
  const neighbours: Array<[string, RoofRect, FacadeKind, number]> = [
    ['tower-north-1', rect(12, 50, -120, -106, 128), 'glass', 31],
    ['tower-north-2', rect(62, 94, -120, -108, 117), 'office', 37],
    ['tower-core-1', rect(22, 46, -70, -44, 138), 'glass', 41],
    ['tower-core-2', rect(56, 82, -71, -45, 114), 'office', 43],
    ['tower-core-3', rect(92, 113, -70, -38, 112), 'concrete', 47],
    ['tower-core-4', rect(58, 100, -37, -24, 119), 'glass', 53],
    ['tower-core-5', rect(18, 48, -37, -23, 123), 'office', 59],
    ['tower-core-6', rect(104, 118, -34, -19, 126), 'concrete', 67],
    ['tower-northwest', rect(-17, 8, -121, -106, 131), 'concrete', 71],
    ['tower-south-1', rect(60, 104, 22, 34, 78), 'concrete', 61],
    ['tower-south-2', rect(112, 156, 18, 34, 74), 'office', 73],
    ['tower-south-3', rect(16, 54, 21, 35, 80), 'glass', 79],
  ];
  for (const [name, r, facade, seed] of neighbours) {
    b.tower(name, r, facade, 0.3);
    b.dressOffRouteRoof(name, r, seed);
  }
  // Two red tower cranes as landmarks: one inside the U, one beyond the final sprint.
  b.decor.push({ type: 'crane', base: [102, 112, -46], height: 30, jibLength: 34, yaw: 0.9 });
  b.decor.push({ type: 'crane', base: [84, 78, 28], height: 48, jibLength: 30, yaw: -2.0 });

  // =========================================================================
  // Checkpoints, finish, kill heights
  // =========================================================================
  const checkpoints: CheckpointDef[] = [
    {
      index: 0,
      label: 'MOVEMENT TUTORIAL',
      trigger: zone(A.x0, A.x1, 13, A.z1, A.top),
      spawn: { position: [LANES.north, A.top, 19], yaw: YAW_NORTH },
    },
    {
      index: 1,
      label: 'ROOFTOP JUMPS',
      trigger: zone(B.x0, B.x1, B.z0, B.z1, B.top),
      spawn: { position: [LANES.north, B.top, -38], yaw: YAW_NORTH },
    },
    {
      index: 2,
      label: 'SLIDING CHALLENGE',
      trigger: zone(G.x0, 67, G.z0, G.z1, G.top),
      spawn: { position: [61.5, G.top, LANES.east], yaw: YAW_EAST },
    },
    {
      index: 3,
      label: 'WALL RUN',
      trigger: zone(101.5, 110, G.z0, G.z1, G.top),
      // On the lane beside the wall: straight ahead is the plank, and jumping (or just
      // running) off its end starts the wall run.
      spawn: { position: [104.5, G.top, LANES.wallRun4], yaw: YAW_EAST },
    },
    {
      index: 4,
      label: 'PARKOUR COMBINATION',
      trigger: zone(H.x0, H.x1, H.z0, H.z1, H.top),
      spawn: { position: [LANES.south, H.top, -93], yaw: YAW_SOUTH },
    },
    {
      index: 5,
      label: 'FINAL SPRINT',
      trigger: zone(K.x0, K.x1, K.z0, K.z1, K.top),
      spawn: { position: [141, K.top, LANES.west], yaw: YAW_WEST },
    },
  ];
  // A beacon beside every checkpoint (the mesh builder recolours it once the checkpoint is reached).
  b.decor.push({ type: 'beacon', base: [-7.6, B.top, -35], height: 12, mat: 'red' });
  b.decor.push({ type: 'beacon', base: [60, G.top, G.z1 - 1.2], height: 12, mat: 'red' });
  b.decor.push({ type: 'beacon', base: [105.5, G.top, G.z1 - 1.2], height: 12, mat: 'red' });
  b.decor.push({ type: 'beacon', base: [144.6, H.top, -97.8], height: 12, mat: 'red' });
  b.decor.push({ type: 'beacon', base: [148.6, K.top, -6.5], height: 12, mat: 'red' });

  const finish: TriggerBox = zone(L5.x0 + 0.5, FINISH_GATE_X + 0.3, L5.z0, L5.z1, L5.top);

  // Lowest roof of each section (from its checkpoint to the next one).
  const sectionRoofs: RoofRect[][] = [
    [A, B],
    [B, C, D, E, F, G],
    [G],
    [G, H],
    [H, I, J, K],
    [K, L1, L2, L3, L4, L5],
  ];
  const lowestRoof = Math.min(...Object.values(ROOFS).map((r) => r.top));
  const killY = lowestRoof - KILL_MARGIN - 4;
  const sectionKillY: number[] = [];
  let runningKill = Infinity;
  for (const roofs of sectionRoofs) {
    // Never rising along the route: running back to an earlier, lower roof must stay safe.
    runningKill = Math.min(runningKill, Math.min(...roofs.map((r) => r.top)) - KILL_MARGIN);
    sectionKillY.push(Math.max(killY, runningKill));
  }

  return {
    name: 'ROOFTOP FLOW - Skyline Loop',
    boxes: b.boxes,
    decor: b.decor,
    checkpoints,
    finish,
    hints,
    killY,
    bounds: { min: [-19, STREET_Y, -123], max: [159, 142, 37] },
    streetY: STREET_Y,
    sectionKillY,
  };
}
