import * as THREE from 'three';
import type { MaterialKey, MaterialLibrary } from './Materials';
import { CollisionWorld, type Box } from './CollisionWorld';
import { LevelBuilder, wedgeGeometry } from './LevelBuilder';
import type { Rect } from './CityGenerator';

/**
 * The rooftop course: "REDLINE".
 *
 * The route runs toward -Z across six sections. Distances were laid out with the
 * movement numbers in PlayerPhysics (sprint jump ~6.6 m flat, ledge grab up to
 * 2.25 m above the feet, wall run ~15 m):
 *
 *   1 WARM-UP        R1 (spawn) - vault block, low wall (jump), duct (slide), 3.5 m gap
 *   2 ROOFTOP JUMPS  R2..R5      - 4.5 / 5.5 m gaps, narrow bridge, 6.5 m gap with a 4 m drop
 *   3 SLIDE          R6          - three ducts and a low plenum tunnel to slide under
 *   4 WALL RUN       R7 -> R8    - 14 m gap along the red wall of a glass tower (left)
 *   5 COMBINATION    R8..R11     - vault, gap, slide, 13 m wall run (right), 2.8 m climb
 *   6 FINAL SPRINT   R11..R15    - gaps, a red stepping platform, kicker ramp, finish gate
 */

export interface RoofDef {
  x0: number;
  x1: number;
  z0: number; // far edge (more negative z)
  z1: number; // near edge
  y: number;
}

export interface CheckpointDef {
  index: number;
  name: string;
  /** Section index (0-based) that starts at this checkpoint. */
  section: number;
  min: THREE.Vector3;
  max: THREE.Vector3;
  spawn: THREE.Vector3;
  yaw: number;
}

export interface HintDef {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  text: string;
  keys: string[];
}

export const SECTION_NAMES = ['WARM-UP', 'ROOFTOP JUMPS', 'SLIDE CHALLENGE', 'WALL RUN', 'COMBINATION', 'FINAL SPRINT'];

/** Route roofs. */
const R = {
  R1: { x0: -12, x1: 12, z0: -58, z1: 14, y: 60 },
  R2: { x0: -10, x1: 10, z0: -82, z1: -61.5, y: 59.5 },
  R3: { x0: -9, x1: 9, z0: -101, z1: -86.5, y: 58.5 },
  R4: { x0: -12, x1: 4, z0: -121, z1: -106.5, y: 58 },
  R5: { x0: -14, x1: 6, z0: -152, z1: -134, y: 58 },
  R6: { x0: -10, x1: 10, z0: -215, z1: -158.5, y: 54 },
  R7: { x0: -8, x1: 10, z0: -243, z1: -219, y: 54 },
  R8: { x0: -8, x1: 8, z0: -283, z1: -257, y: 54 },
  R9: { x0: -6, x1: 9, z0: -312, z1: -288, y: 53 },
  R10: { x0: -6, x1: 9, z0: -345, z1: -325, y: 53 },
  R11: { x0: -8, x1: 9, z0: -380, z1: -345, y: 55.8 },
  R12: { x0: -7, x1: 7, z0: -401, z1: -385, y: 54.8 },
  R13: { x0: -8, x1: 8, z0: -436, z1: -413, y: 53.8 },
  R14: { x0: -9, x1: 9, z0: -470, z1: -444, y: 51.5 },
  R15: { x0: -10, x1: 10, z0: -505, z1: -474.5, y: 51.5 },
} satisfies Record<string, RoofDef>;

/** Tall walls used for wall running. */
const TW1: RoofDef = { x0: -30, x1: -8, z0: -262, z1: -224, y: 90 };
const TW2: RoofDef = { x0: 9, x1: 32, z0: -338, z1: -306, y: 96 };
/** Stepping platform between R12 and R13. */
const P1 = { x0: -2.2, x1: 2.2, z0: -409.2, z1: -404.8, y: 54.3 };

type Side = 'n' | 's' | 'e' | 'w';
type Segments = true | Array<[number, number]>;

interface BuildingOptions {
  glass?: boolean;
  parapets?: Partial<Record<Side, Segments>>;
  parapetHeight?: number;
  /** Railings instead of solid parapets on these sides. */
  railings?: Partial<Record<Side, Segments>>;
  wallRun?: boolean;
  roofKey?: MaterialKey;
  /** Scenery building next to the route (not part of the course; landing there counts as a fall). */
  decor?: boolean;
}

/** Small deterministic PRNG (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Level {
  readonly world = new CollisionWorld();
  readonly group = new THREE.Group();
  readonly checkpoints: CheckpointDef[] = [];
  readonly hints: HintDef[] = [];
  readonly start = { spawn: new THREE.Vector3(0, R.R1.y, 8), yaw: 0 };
  readonly finishMin = new THREE.Vector3();
  readonly finishMax = new THREE.Vector3();
  /** Areas the background city must keep clear. */
  readonly exclusions: Rect[] = [];
  readonly sectionStarts = [Infinity, R.R2.z1, R.R6.z1, R.R7.z1, R.R8.z1, R.R11.z1];
  readonly routeHeight = 55;

  private readonly builder: LevelBuilder;
  private readonly materials: MaterialLibrary;
  private readonly roofs: RoofDef[] = [];
  private readonly random = rng(1337);

  // Animated / stateful visuals.
  private readonly checkpointMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly checkpointMeshes: THREE.Mesh[] = [];
  private readonly flags: { mesh: THREE.Mesh; phase: number }[] = [];
  private beacon: THREE.Mesh | null = null;
  private readonly ownedGeometries: THREE.BufferGeometry[] = [];
  private readonly ownedMaterials: THREE.Material[] = [];
  private activeCheckpoint = -1;

  constructor(scene: THREE.Scene, materials: MaterialLibrary) {
    this.materials = materials;
    this.builder = new LevelBuilder(this.world, materials);
    this.group.name = 'level';
    this.buildCourse();
    this.builder.build(this.group);
    scene.add(this.group);
  }

  /** Lowest height before the player counts as fallen, near a given z. */
  killYAt(z: number): number {
    let min = Infinity;
    for (const r of this.roofs) {
      if (z <= r.z1 + 14 && z >= r.z0 - 14) min = Math.min(min, r.y);
    }
    if (min === Infinity) min = 50;
    return min - 4.5;
  }

  /** Section index (0-based) for a position along the route. */
  sectionAt(z: number): number {
    let s = 0;
    for (let i = 0; i < this.sectionStarts.length; i++) if (z <= this.sectionStarts[i]) s = i;
    return s;
  }

  hintAt(x: number, z: number): HintDef | null {
    for (const h of this.hints) {
      if (x >= h.minX && x <= h.maxX && z >= h.minZ && z <= h.maxZ) return h;
    }
    return null;
  }

  /** Visual state of checkpoints: everything up to `index` is shown as reached. */
  setCheckpointReached(index: number): void {
    this.activeCheckpoint = index;
    for (let i = 0; i < this.checkpointMaterials.length; i++) {
      const m = this.checkpointMaterials[i];
      const reached = i <= index;
      m.color.set(reached ? 0xffffff : 0xff2a1f);
      m.emissive.set(reached ? 0x9fd8ff : 0xb01008);
      m.emissiveIntensity = reached ? 0.9 : 0.6;
    }
  }

  update(time: number): void {
    // Flags flutter; unreached checkpoints pulse gently; finish beacon breathes.
    for (const f of this.flags) {
      f.mesh.rotation.y = Math.sin(time * 2.2 + f.phase) * 0.35;
      f.mesh.scale.x = 0.9 + Math.sin(time * 5.1 + f.phase * 2) * 0.1;
    }
    for (let i = 0; i < this.checkpointMaterials.length; i++) {
      if (i > this.activeCheckpoint) this.checkpointMaterials[i].emissiveIntensity = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(time * 3 + i));
    }
    if (this.beacon) {
      const m = this.beacon.material as THREE.ShaderMaterial;
      m.uniforms.uTime.value = time;
    }
  }

  dispose(): void {
    this.builder.dispose();
    for (const g of this.ownedGeometries) g.dispose();
    for (const m of this.ownedMaterials) m.dispose();
    this.group.removeFromParent();
  }

  // ===========================================================================
  // Course
  // ===========================================================================

  private buildCourse(): void {
    const b = this.builder;

    // ---------------------------------------------------------------- SECTION 1
    // Start building, with a taller block behind the spawn so the view opens forward.
    this.building(R.R1, { parapets: { n: true, e: true, w: true }, parapetHeight: 1.1 });
    this.building({ x0: -14, x1: 14, z0: 14, z1: 34, y: 71 }, { decor: true });
    this.stairHouse(-3.5, 3.5, 10.2, 13.7, R.R1.y, 3.2, 's');
    this.acUnit(8.2, -3, R.R1.y, 2.6, 2.2, 1.5);
    this.acUnit(8.2, 1, R.R1.y, 2.6, 2.2, 1.5);
    this.acUnit(-8.6, -1, R.R1.y, 2.2, 3.2, 1.3);
    this.vent(-9.5, 6, R.R1.y);
    this.vent(9.8, 9, R.R1.y);
    this.antenna(-10.6, 12.6, R.R1.y + 1.1, 7);
    this.roofPatch(R.R1, -6, 6, -10, 6);
    // Vault block (red) - the first runner-vision object.
    b.solid('red', -6, R.R1.y, -18.7, 6, R.R1.y + 1.0, -18, { vault: true, noWallRun: true });
    b.visualBox('white', -6.02, R.R1.y + 0.98, -18.72, 6.02, R.R1.y + 1.04, -17.98);
    // Low wall to jump (0.6 m: higher than an automatic step).
    b.solid('concrete', -11.7, R.R1.y, -30.5, 11.7, R.R1.y + 0.62, -29.9, { noWallRun: true });
    b.visualBox('red', -11.7, R.R1.y + 0.62, -30.52, 11.7, R.R1.y + 0.68, -29.88);
    // Slide duct spanning the roof.
    this.duct(-11.7, 11.7, -42, R.R1.y + 1.05);
    this.floorArrow(0, -36.5, R.R1.y, 0);
    // Jump edge.
    this.edgeStripe(R.R1.x0 + 0.3, R.R1.x1 - 0.3, R.R1.z0, R.R1.y, 's');
    this.flagPole(R.R1.x0 + 0.6, R.R1.z0 + 0.6, R.R1.y, 'red');
    this.flagPole(R.R1.x1 - 0.6, R.R1.z0 + 0.6, R.R1.y, 'red');
    this.hint(-12, 12, 1, 14, 'Move with W A S D - look with the mouse', ['W', 'A', 'S', 'D']);
    this.hint(-12, 12, -12, 1, 'Hold Shift to sprint', ['SHIFT']);
    this.hint(-12, 12, -18, -12, 'Press E to vault over red obstacles', ['E']);
    this.hint(-12, 12, -29.8, -19, 'Space to jump - hold it to jump higher', ['SPACE']);
    this.hint(-12, 12, -41.5, -31, 'Ctrl or C while running to slide under', ['C']);
    this.hint(-12, 12, -58, -43, 'Sprint and jump the gap at the red edge', ['SHIFT', 'SPACE']);

    // ---------------------------------------------------------------- SECTION 2
    this.building(R.R2, { parapets: { w: true }, railings: { e: true }, parapetHeight: 1.0 });
    this.checkpoint(1, 'ROOFTOP JUMPS', 1, R.R2, -70, -62.5, new THREE.Vector3(0, R.R2.y, -65));
    this.waterTank(7.2, -74, R.R2.y);
    this.acUnit(-7.6, -71, R.R2.y, 2.2, 2.6, 1.4);
    this.roofPatch(R.R2, -5, 5, -80, -72);
    this.edgeStripe(R.R2.x0 + 0.3, R.R2.x1 - 0.3, R.R2.z0, R.R2.y, 's');
    this.flagPole(R.R2.x0 + 0.6, R.R2.z0 + 0.6, R.R2.y, 'red');
    this.flagPole(R.R2.x1 - 0.6, R.R2.z0 + 0.6, R.R2.y, 'red');
    this.hint(-10, 10, -80, -71, 'Red markers show the jump spots - sprint for the wide gaps', ['SHIFT']);

    this.building(R.R3, { glass: true, parapets: { e: true, w: true }, parapetHeight: 1.0 });
    this.acUnit(-2.2, -93.8, R.R3.y, 3.0, 1.2, 1.3);
    this.skylight(3.2, 7.4, -98.5, -90, R.R3.y);
    this.vent(-7.6, -89, R.R3.y);
    this.edgeStripe(R.R3.x0 + 0.3, R.R3.x1 - 0.3, R.R3.z0, R.R3.y, 's');
    this.hint(-9, 9, -101, -95, 'Jumped short? Keep holding W to grab the ledge', ['W']);

    this.building(R.R4, { parapets: { e: true, w: true, s: [[-12, -6.75], [-5.25, 4]] }, parapetHeight: 1.0 });
    this.acUnit(0.5, -110.5, R.R4.y, 2.4, 2.2, 1.4);
    this.redTower(-10.2, -110, R.R4.y);
    // Narrow service bridge from R4 to R5.
    b.solid('trim', -6.65, R.R4.y - 0.45, R.R4.z0, -5.35, R.R4.y, R.R5.z1, { noWallRun: true, surface: 'metal' });
    b.visualBox('red', -6.7, R.R4.y - 0.5, R.R4.z0, -6.62, R.R4.y - 0.02, R.R5.z1);
    b.visualBox('red', -5.38, R.R4.y - 0.5, R.R4.z0, -5.3, R.R4.y - 0.02, R.R5.z1);
    this.bollard(-6.85, R.R4.z0 + 0.35, R.R4.y);
    this.bollard(-5.15, R.R4.z0 + 0.35, R.R4.y);
    this.hint(-12, 4, -121, -112, 'Cross the narrow bridge', ['W']);

    this.building(R.R5, { parapets: { e: true, w: true, n: [[-14, -6.75], [-5.25, 6]] }, parapetHeight: 1.0 });
    this.stairHouse(-13.6, -9.4, -140, -136.5, R.R5.y, 3.0, 'e');
    this.acUnit(2.6, -141, R.R5.y, 2.4, 2.4, 1.5);
    this.acUnit(2.6, -145, R.R5.y, 2.4, 2.4, 1.5);
    this.vent(-11, -148, R.R5.y);
    this.roofPatch(R.R5, -8, 0, -150, -142);
    this.edgeStripe(R.R5.x0 + 0.3, R.R5.x1 - 0.3, R.R5.z0, R.R5.y, 's');
    this.flagPole(R.R5.x0 + 0.6, R.R5.z0 + 0.6, R.R5.y, 'red');
    this.flagPole(R.R5.x1 - 0.6, R.R5.z0 + 0.6, R.R5.y, 'red');
    this.hint(-14, 6, -152, -143, 'Big gap with a drop - sprint all the way', ['SHIFT', 'SPACE']);

    // ---------------------------------------------------------------- SECTION 3
    this.building(R.R6, { parapets: { e: true, w: true, n: [[-10, -9], [9, 10]] }, parapetHeight: 1.25 });
    this.checkpoint(2, 'SLIDE CHALLENGE', 2, R.R6, -168, -159.5, new THREE.Vector3(0, R.R6.y, -163));
    this.duct(-9.7, 9.7, -176, R.R6.y + 1.05);
    this.duct(-9.7, 9.7, -184.5, R.R6.y + 1.05);
    this.plenum(-9.7, 9.7, -197, -192, R.R6.y + 1.05, R.R6.y + 3.6);
    this.duct(-9.7, 9.7, -205, R.R6.y + 1.05);
    this.floorArrow(0, -170, R.R6.y, 0);
    this.sidePipes(R.R6, -9.55);
    this.sidePipes(R.R6, 9.55);
    this.edgeStripe(R.R6.x0 + 0.3, R.R6.x1 - 0.3, R.R6.z0, R.R6.y, 's');
    this.hint(-10, 10, -175.5, -159, 'Slide under the ducts - chain slides to keep your speed', ['C']);

    // ---------------------------------------------------------------- SECTION 4
    // Glass tower on the left with a red wall-run panel along the gap.
    this.building(TW1, { glass: true, wallRun: true });
    this.wallPanel('x+', TW1.x1, -258, -232, R.R7.y + 0.35, R.R7.y + 3.8);
    this.building(R.R7, { parapets: { e: true, w: [[-224, -219]], n: [[-8, -7], [9, 10]] }, parapetHeight: 1.1 });
    this.checkpoint(3, 'WALL RUN', 3, R.R7, -229, -219.8, new THREE.Vector3(1, R.R7.y, -223));
    // Equipment funnels the run-up along the wall.
    this.acUnit(-1.55, -239.5, R.R7.y, 5.9, 6.6, 2.6);
    this.stairHouse(1.4, 9.7, -242.7, -236, R.R7.y, 2.9, 'n');
    this.acUnit(6.5, -231, R.R7.y, 2.4, 2.4, 1.5);
    this.floorLine(-7.0, -228, -243, R.R7.y);
    this.edgeStripe(R.R7.x0 + 0.05, -4.5, R.R7.z0, R.R7.y, 's');
    this.hint(-8, 10, -243, -228, 'Sprint along the red wall and jump - hold W to wall-run', ['SHIFT', 'SPACE', 'W']);

    this.building(R.R8, { parapets: { e: true, w: [[-283, -262]] }, parapetHeight: 1.0 });
    this.checkpoint(4, 'COMBINATION', 4, R.R8, -266.5, -257.6, new THREE.Vector3(0, R.R8.y, -261.5));

    // ---------------------------------------------------------------- SECTION 5
    b.solid('red', -7.7, R.R8.y, -274, 7.7, R.R8.y + 1.05, -273.2, { vault: true, noWallRun: true });
    b.visualBox('white', -7.72, R.R8.y + 1.03, -274.02, 7.72, R.R8.y + 1.09, -273.18);
    this.acUnit(5.4, -279, R.R8.y, 2.0, 2.0, 1.2);
    this.edgeStripe(R.R8.x0 + 0.3, R.R8.x1 - 0.3, R.R8.z0, R.R8.y, 's');
    this.hint(-8, 8, -273, -266.6, 'Vault (E) while sprinting to keep your speed', ['E']);

    this.building(TW2, { wallRun: true });
    this.wallPanel('x-', TW2.x0, -334, -309, R.R9.y + 0.35, R.R9.y + 3.8);
    this.building(R.R9, { parapets: { w: true, e: [[-306, -288]] }, parapetHeight: 1.0 });
    this.duct(-5.7, 8.7, -297, R.R9.y + 1.05);
    this.acUnit(-3.5, -308.5, R.R9.y, 4.4, 6.6, 2.4);
    this.acUnit(1.95, -309.5, R.R9.y, 6.5, 4.6, 1.9);
    this.floorLine(8.0, -300, -312, R.R9.y);
    this.edgeStripe(5.25, R.R9.x1 - 0.05, R.R9.z0, R.R9.y, 's');
    this.hint(-6, 9, -296.5, -288, 'Slide!', ['C']);
    this.hint(-6, 9, -312, -298, 'Wall-run along the right wall', ['SHIFT', 'SPACE', 'W']);

    this.building(R.R10, { railings: { w: true }, parapets: { e: [[-345, -338]] }, parapetHeight: 1.0 });
    this.acUnit(-3.8, -331, R.R10.y, 2.4, 2.4, 1.4);
    // Climb: R11 is 2.8 m higher. A red trim marks the ledge.
    this.building(R.R11, { parapets: { e: true, w: true }, parapetHeight: 1.0 });
    b.visualBox('red', -5.9, R.R11.y - 0.28, R.R11.z1 - 0.06, 8.9, R.R11.y + 0.02, R.R11.z1 + 0.05);
    this.hint(-6, 9, -345, -335, 'Jump at the wall and hold W to climb', ['SPACE', 'W']);
    this.checkpoint(5, 'FINAL SPRINT', 5, R.R11, -356, -346, new THREE.Vector3(0, R.R11.y, -350));

    // ---------------------------------------------------------------- SECTION 6
    this.skylight(-6.8, -3.2, -372, -360, R.R11.y);
    this.skylight(4.2, 7.8, -372, -360, R.R11.y);
    this.acUnit(6.6, -351, R.R11.y, 2.2, 2.2, 1.4);
    this.redTower(-6.6, -352, R.R11.y);
    this.edgeStripe(R.R11.x0 + 0.3, R.R11.x1 - 0.3, R.R11.z0, R.R11.y, 's');
    this.flagPole(R.R11.x0 + 0.6, R.R11.z0 + 0.6, R.R11.y, 'red');
    this.flagPole(R.R11.x1 - 0.6, R.R11.z0 + 0.6, R.R11.y, 'red');

    this.building(R.R12, { railings: { e: true, w: true } });
    this.vent(5.8, -389, R.R12.y);
    this.edgeStripe(-2.2, 2.2, R.R12.z0, R.R12.y, 's');
    this.hapticPlatform();
    this.hint(-7, 7, -401, -392, 'Hop across the red platform', ['SPACE']);

    this.building(R.R13, { parapets: { e: true, w: true }, parapetHeight: 1.0 });
    this.acUnit(-6.2, -418, R.R13.y, 2.2, 2.6, 1.4);
    this.ramp(-2.6, 2.6, -436, -430.6, R.R13.y, 1.2);
    this.edgeStripe(R.R13.x0 + 0.3, R.R13.x1 - 0.3, R.R13.z0, R.R13.y, 's');
    this.hint(-8, 8, -436, -421, 'Use the red ramp - jump at the top', ['SHIFT', 'SPACE']);

    this.building(R.R14, { parapets: { e: true }, railings: { w: true }, parapetHeight: 1.0 });
    this.acUnit(6.4, -452, R.R14.y, 2.4, 2.4, 1.4);
    this.vent(-7.4, -460, R.R14.y);
    this.edgeStripe(R.R14.x0 + 0.3, R.R14.x1 - 0.3, R.R14.z0, R.R14.y, 's');
    this.hint(-9, 9, -470, -450, 'Finish line ahead!', ['SHIFT']);

    this.building(R.R15, { parapets: { e: true, w: true, s: true }, parapetHeight: 1.1 });
    this.finishGate(-490, R.R15.y);
    this.building({ x0: -12, x1: 12, z0: -530, z1: -505, y: 66 }, { glass: true, decor: true });

    // Supporting / framing buildings inside the route corridor (no collision needed beyond the box).
    this.building({ x0: -26, x1: -14, z0: -150, z1: -110, y: 70 }, { glass: true, decor: true });
    this.building({ x0: 14, x1: 30, z0: -205, z1: -165, y: 46 }, { decor: true });
    this.building({ x0: -28, x1: -16, z0: -215, z1: -176, y: 64 }, { decor: true });
    this.building({ x0: 16, x1: 34, z0: -108, z1: -70, y: 49 }, { decor: true });
    this.building({ x0: -30, x1: -18, z0: -60, z1: -20, y: 52 }, { decor: true });
    this.building({ x0: 18, x1: 36, z0: -30, z1: 10, y: 66 }, { glass: true, decor: true });
    this.building({ x0: -30, x1: -14, z0: -410, z1: -370, y: 47 }, { decor: true });
    this.building({ x0: 16, x1: 36, z0: -440, z1: -400, y: 74 }, { glass: true, decor: true });
    this.building({ x0: -32, x1: -16, z0: -480, z1: -440, y: 62 }, { decor: true });
    this.building({ x0: 14, x1: 34, z0: -500, z1: -455, y: 44 }, { decor: true });

    // City exclusion zones (route corridor and the tall walls).
    this.exclusions.push(
      { minX: -18, maxX: 18, minZ: -534, maxZ: 38 },
      { minX: -34, maxX: -6, minZ: -266, maxZ: -220 },
      { minX: 6, maxX: 36, minZ: -342, maxZ: -302 },
      { minX: -32, maxX: -12, minZ: -154, maxZ: -106 },
      { minX: 12, maxX: 38, minZ: -209, maxZ: -161 },
      { minX: -32, maxX: -14, minZ: -219, maxZ: -172 },
      { minX: 14, maxX: 38, minZ: -112, maxZ: -66 },
      { minX: -34, maxX: -14, minZ: -64, maxZ: -16 },
      { minX: 14, maxX: 40, minZ: -34, maxZ: 14 },
      { minX: -34, maxX: -12, minZ: -414, maxZ: -366 },
      { minX: 12, maxX: 40, minZ: -444, maxZ: -396 },
      { minX: -36, maxX: -12, minZ: -484, maxZ: -436 },
      { minX: 12, maxX: 38, minZ: -504, maxZ: -451 },
      { minX: -36, maxX: 41, minZ: -411, maxZ: -403 },
    );
  }

  // ===========================================================================
  // Building blocks
  // ===========================================================================

  private building(r: RoofDef, opts: BuildingOptions): Box {
    const b = this.builder;
    const facade: MaterialKey = opts.glass ? 'facadeGlass' : 'facade';
    const inset = 0.12;
    // Facade body (slightly inset so the roof slab reads as a cornice line).
    b.visualBox(facade, r.x0 + inset, 0, r.z0 + inset, r.x1 - inset, r.y - 0.4, r.z1 - inset);
    b.visualBox(opts.roofKey ?? 'roof', r.x0, r.y - 0.4, r.z0, r.x1, r.y, r.z1);
    // Horizontal concrete bands every few floors on office facades give scale.
    if (!opts.glass) {
      for (let y = 12; y < r.y - 6; y += 14.4) {
        b.visualBox('concrete', r.x0 + 0.02, y, r.z0 + 0.02, r.x1 - 0.02, y + 0.5, r.z1 - 0.02, false);
      }
    } else {
      // Glass towers get a few thin vertical fins at the corners.
      const fin = 0.35;
      for (const [x, z] of [
        [r.x0, r.z0],
        [r.x1, r.z0],
        [r.x0, r.z1],
        [r.x1, r.z1],
      ]) {
        b.visualBox('trim', x - fin / 2, 0, z - fin / 2, x + fin / 2, r.y + 0.3, z + fin / 2, false);
      }
    }
    const box = this.world.addBox(r.x0, 0, r.z0, r.x1, r.y, r.z1, { wallRun: opts.wallRun, surface: 'roof' });
    if (!opts.decor && r.y < 80) this.roofs.push(r);

    const h = opts.parapetHeight ?? 1.0;
    const t = 0.3;
    for (const side of ['n', 's', 'e', 'w'] as Side[]) {
      const segs = opts.parapets?.[side];
      if (segs) {
        for (const [a, c] of this.segments(r, side, segs)) this.parapet(r, side, a, c, h, t);
      }
      const rails = opts.railings?.[side];
      if (rails) {
        for (const [a, c] of this.segments(r, side, rails)) this.railing(r, side, a, c);
      }
    }
    return box;
  }

  private segments(r: RoofDef, side: Side, segs: Segments): Array<[number, number]> {
    if (segs === true) return side === 'n' || side === 's' ? [[r.x0, r.x1]] : [[r.z0, r.z1]];
    return segs;
  }

  /** Solid parapet wall along a roof side, between a and c along that side's axis. */
  private parapet(r: RoofDef, side: Side, a: number, c: number, h: number, t: number): void {
    const b = this.builder;
    const y0 = r.y;
    const y1 = r.y + h;
    let x0: number, x1: number, z0: number, z1: number;
    if (side === 'n') [x0, x1, z0, z1] = [a, c, r.z1 - t, r.z1];
    else if (side === 's') [x0, x1, z0, z1] = [a, c, r.z0, r.z0 + t];
    else if (side === 'e') [x0, x1, z0, z1] = [r.x1 - t, r.x1, a, c];
    else [x0, x1, z0, z1] = [r.x0, r.x0 + t, a, c];
    b.solid('concrete', x0, y0, z0, x1, y1, z1, { noWallRun: true });
    // Cap.
    b.visualBox('roofAlt', x0 - 0.03, y1, z0 - 0.03, x1 + 0.03, y1 + 0.06, z1 + 0.03);
  }

  /** Metal railing along a roof side (collider is a thin wall). */
  private railing(r: RoofDef, side: Side, a: number, c: number): void {
    const b = this.builder;
    const y = r.y;
    const h = 1.05;
    const along = side === 'n' || side === 's';
    const fixed = side === 'n' ? r.z1 - 0.1 : side === 's' ? r.z0 + 0.1 : side === 'e' ? r.x1 - 0.1 : r.x0 + 0.1;
    const len = c - a;
    const posts = Math.max(2, Math.round(len / 1.6) + 1);
    for (let i = 0; i < posts; i++) {
      const u = a + (len * i) / (posts - 1);
      const p = along ? new THREE.Vector3(u, y, fixed) : new THREE.Vector3(fixed, y, u);
      b.cylinder('trim', p, p.clone().setY(y + h), 0.035, 6);
    }
    const from = along ? new THREE.Vector3(a, 0, fixed) : new THREE.Vector3(fixed, 0, a);
    const to = along ? new THREE.Vector3(c, 0, fixed) : new THREE.Vector3(fixed, 0, c);
    b.cylinder('trim', from.clone().setY(y + h), to.clone().setY(y + h), 0.04, 6);
    b.cylinder('trim', from.clone().setY(y + 0.55), to.clone().setY(y + 0.55), 0.025, 6);
    if (along) b.collider(a, y, fixed - 0.06, c, y + h, fixed + 0.06, { noWallRun: true, noMantle: true });
    else b.collider(fixed - 0.06, y, a, fixed + 0.06, y + h, c, { noWallRun: true, noMantle: true });
  }

  /** Red paint stripe on a jump edge (runner vision). */
  private edgeStripe(x0: number, x1: number, z: number, y: number, side: 'n' | 's'): void {
    const d = 0.35;
    const z0 = side === 's' ? z : z - d;
    const z1 = side === 's' ? z + d : z;
    this.builder.visualBox('red', x0, y, z0 - (side === 's' ? 0.01 : 0), x1, y + 0.025, z1 + (side === 'n' ? 0.01 : 0), false);
    // Thin red line down the facade edge, visible from the previous roof.
    this.builder.visualBox('red', x0, y - 0.45, side === 's' ? z - 0.03 : z - 0.01, x1, y - 0.3, side === 's' ? z + 0.01 : z + 0.03, false);
  }

  /** Thin red guide line on the floor. */
  private floorLine(x: number, zStart: number, zEnd: number, y: number): void {
    const b = this.builder;
    const z0 = Math.min(zStart, zEnd);
    const z1 = Math.max(zStart, zEnd);
    // Dashes.
    for (let z = z1; z > z0; z -= 2.4) {
      b.visualBox('red', x - 0.12, y, Math.max(z0, z - 1.4), x + 0.12, y + 0.02, z, false);
    }
  }

  /** Chevron arrow painted on the floor pointing along -Z (yaw rotates it). */
  private floorArrow(x: number, z: number, y: number, yaw: number): void {
    const b = this.builder;
    for (let i = 0; i < 3; i++) {
      const zz = z - i * 1.1;
      for (const s of [-1, 1]) {
        const pos = new THREE.Vector3(x + s * 0.45, y + 0.012, zz);
        b.orientedBox('red', new THREE.Vector3(1.15, 0.02, 0.22), pos, new THREE.Euler(0, yaw + s * 0.6, 0), false);
      }
    }
  }

  /** Large horizontal ventilation duct to slide under (cannot be climbed or jumped). */
  private duct(x0: number, x1: number, zc: number, bottomY: number): void {
    const b = this.builder;
    const r = 0.42;
    const cy = bottomY + r;
    b.collider(x0, bottomY, zc - r, x1, bottomY + 2 * r, zc + r, { noMantle: true, noWallRun: true, surface: 'metal' });
    b.cylinder('red', new THREE.Vector3(x0 - 0.3, cy, zc), new THREE.Vector3(x1 + 0.3, cy, zc), r, 18);
    // Flanges.
    const len = x1 - x0;
    const n = Math.max(2, Math.round(len / 3));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (len * i) / n;
      b.cylinder('trim', new THREE.Vector3(x - 0.05, cy, zc), new THREE.Vector3(x + 0.05, cy, zc), r + 0.05, 18);
    }
    // Supports sit in the parapet lines at both ends (outside the walkable area).
    for (const x of [x0 - 0.15, x1 + 0.15]) {
      b.visualBox('trim', x - 0.12, bottomY - 1.1, zc - 0.5, x + 0.12, bottomY + 2 * r + 0.15, zc + 0.5);
      b.visualBox('concrete', x - 0.2, bottomY + 0.15, zc - 0.65, x + 0.2, bottomY + 2 * r + 0.35, zc + 0.65);
    }
    // Hazard band underneath for readability.
    b.visualBox('white', x0, bottomY - 0.01, zc - 0.06, x1, bottomY + 0.02, zc + 0.06, false);
  }

  /** Low plenum (tunnel) to slide through. */
  private plenum(x0: number, x1: number, z0: number, z1: number, bottomY: number, topY: number): void {
    const b = this.builder;
    b.solid('white', x0, bottomY, z0, x1, topY, z1, { noMantle: true, noWallRun: true, surface: 'metal' });
    // Louvres on the front and back faces.
    for (let y = bottomY + 0.5; y < topY - 0.3; y += 0.35) {
      b.visualBox('dark', x0 + 1, y, z1, x1 - 1, y + 0.12, z1 + 0.04, false);
      b.visualBox('dark', x0 + 1, y, z0 - 0.04, x1 - 1, y + 0.12, z0, false);
    }
    // Red lips marking the opening.
    b.visualBox('red', x0, bottomY - 0.02, z1 - 0.2, x1, bottomY + 0.18, z1 + 0.06, false);
    b.visualBox('red', x0, bottomY - 0.02, z0 - 0.06, x1, bottomY + 0.18, z0 + 0.2, false);
    // Legs (in the parapet lines).
    for (const x of [x0 - 0.15, x1 + 0.15]) {
      for (const z of [z0 + 0.3, z1 - 0.3]) b.visualBox('trim', x - 0.12, bottomY - 1.3, z - 0.12, x + 0.12, bottomY + 0.2, z + 0.12);
    }
    // Fans on top.
    for (const x of [x0 + 4, (x0 + x1) / 2, x1 - 4]) {
      b.cylinder('dark', new THREE.Vector3(x, topY, (z0 + z1) / 2), new THREE.Vector3(x, topY + 0.35, (z0 + z1) / 2), 1.0, 16);
      b.cylinder('trim', new THREE.Vector3(x, topY + 0.35, (z0 + z1) / 2), new THREE.Vector3(x, topY + 0.4, (z0 + z1) / 2), 1.05, 16);
    }
  }

  /** Pipes running along a side wall (visual). */
  private sidePipes(r: RoofDef, x: number): void {
    const b = this.builder;
    const inward = x < 0 ? 1 : -1;
    const px = x + inward * 0.35;
    for (const [dy, rad, key] of [
      [0.35, 0.14, 'trim'],
      [0.75, 0.1, 'red'],
    ] as const) {
      b.cylinder(key as MaterialKey, new THREE.Vector3(px, r.y + dy, r.z1 - 1), new THREE.Vector3(px, r.y + dy, r.z0 + 1), rad, 10);
    }
    b.collider(Math.min(x, px + inward * 0.2), r.y, r.z0 + 1, Math.max(x, px + inward * 0.2), r.y + 0.9, r.z1 - 1, { noWallRun: true, noMantle: true, surface: 'metal' });
  }

  private acUnit(cx: number, cz: number, y: number, w: number, d: number, h: number): void {
    const b = this.builder;
    b.solid('white', cx - w / 2, y + 0.12, cz - d / 2, cx + w / 2, y + h, cz + d / 2, { surface: 'metal' });
    b.visualBox('trim', cx - w / 2 + 0.05, y, cz - d / 2 + 0.05, cx + w / 2 - 0.05, y + 0.12, cz + d / 2 - 0.05);
    this.world.boxes[this.world.boxes.length - 1].minY = y;
    // Grille + fans.
    const fans = Math.max(1, Math.round(d / 1.3));
    for (let i = 0; i < fans; i++) {
      const z = cz - d / 2 + (d * (i + 0.5)) / fans;
      const rad = Math.min(w, d / fans) * 0.36;
      b.cylinder('dark', new THREE.Vector3(cx, y + h - 0.01, z), new THREE.Vector3(cx, y + h + 0.03, z), rad, 16, false);
    }
    // Side louvres.
    for (let yy = y + 0.35; yy < y + h - 0.2; yy += 0.18) {
      b.visualBox('trim', cx - w / 2 - 0.02, yy, cz - d / 2 + 0.15, cx - w / 2, yy + 0.06, cz + d / 2 - 0.15, false);
      b.visualBox('trim', cx + w / 2, yy, cz - d / 2 + 0.15, cx + w / 2 + 0.02, yy + 0.06, cz + d / 2 - 0.15, false);
    }
  }

  private vent(x: number, z: number, y: number): void {
    const b = this.builder;
    b.cylinder('trim', new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + 1.1, z), 0.22, 10);
    b.cylinder('white', new THREE.Vector3(x, y + 1.1, z), new THREE.Vector3(x, y + 1.35, z), 0.36, 10, true, 0.12);
    b.collider(x - 0.3, y, z - 0.3, x + 0.3, y + 1.3, z + 0.3, { noWallRun: true, noMantle: true, surface: 'metal' });
  }

  private bollard(x: number, z: number, y: number): void {
    const b = this.builder;
    b.cylinder('red', new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + 0.9, z), 0.09, 8);
    b.visualBox('white', x - 0.1, y + 0.55, z - 0.1, x + 0.1, y + 0.65, z + 0.1, false);
  }

  private antenna(x: number, z: number, y: number, h: number): void {
    const b = this.builder;
    b.cylinder('trim', new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + h, z), 0.06, 6, true, 0.03);
    b.cylinder('trim', new THREE.Vector3(x - 0.6, y + h * 0.7, z), new THREE.Vector3(x + 0.6, y + h * 0.7, z), 0.02, 4);
    b.visualBox('redGlow', x - 0.08, y + h, z - 0.08, x + 0.08, y + h + 0.16, z + 0.08, false);
  }

  private waterTank(x: number, z: number, y: number): void {
    const b = this.builder;
    const legH = 1.6;
    for (const [dx, dz] of [
      [-0.8, -0.8],
      [0.8, -0.8],
      [-0.8, 0.8],
      [0.8, 0.8],
    ]) {
      b.cylinder('trim', new THREE.Vector3(x + dx, y, z + dz), new THREE.Vector3(x + dx, y + legH, z + dz), 0.07, 6);
    }
    b.cylinder('white', new THREE.Vector3(x, y + legH, z), new THREE.Vector3(x, y + legH + 2.6, z), 1.25, 20);
    b.cylinder('concrete', new THREE.Vector3(x, y + legH + 2.6, z), new THREE.Vector3(x, y + legH + 3.3, z), 1.3, 20, true, 0.1);
    b.collider(x - 1.0, y, z - 1.0, x + 1.0, y + legH + 2.6, z + 1.0, { noWallRun: true, noMantle: true });
  }

  private skylight(x0: number, x1: number, z0: number, z1: number, y: number): void {
    const b = this.builder;
    const h = 0.55;
    b.solid('trim', x0, y, z0, x1, y + 0.25, z1, { noWallRun: true });
    b.visualBox('glass', x0 + 0.1, y + 0.25, z0 + 0.1, x1 - 0.1, y + h, z1 - 0.1, false);
    this.world.boxes[this.world.boxes.length - 1].maxY = y + h;
    for (let z = z0 + 1.2; z < z1 - 0.5; z += 1.2) b.visualBox('trim', x0 + 0.05, y + h - 0.02, z - 0.04, x1 - 0.05, y + h + 0.02, z + 0.04, false);
  }

  /** Concrete roof-access housing with a red door. */
  private stairHouse(x0: number, x1: number, z0: number, z1: number, y: number, h: number, door: Side): void {
    const b = this.builder;
    b.solid('concrete', x0, y, z0, x1, y + h, z1, { noWallRun: true });
    b.visualBox('roofAlt', x0 - 0.1, y + h, z0 - 0.1, x1 + 0.1, y + h + 0.15, z1 + 0.1);
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const dw = 1.1;
    const dh = 2.15;
    if (door === 's' || door === 'n') {
      const z = door === 's' ? z0 : z1;
      const o = door === 's' ? -1 : 1;
      b.visualBox('dark', cx - dw / 2 - 0.1, y, z + o * 0.0, cx + dw / 2 + 0.1, y + dh + 0.1, z + o * 0.04, false);
      b.visualBox('red', cx - dw / 2, y, z + o * 0.03, cx + dw / 2, y + dh, z + o * 0.07, false);
      b.visualBox('white', cx - dw / 2 - 0.3, y + dh + 0.3, z + o * 0.02, cx + dw / 2 + 0.3, y + dh + 0.5, z + o * 0.06, false);
    } else {
      const x = door === 'e' ? x1 : x0;
      const o = door === 'e' ? 1 : -1;
      b.visualBox('dark', x, y, cz - dw / 2 - 0.1, x + o * 0.04, y + dh + 0.1, cz + dw / 2 + 0.1, false);
      b.visualBox('red', x + o * 0.03, y, cz - dw / 2, x + o * 0.07, y + dh, cz + dw / 2, false);
    }
  }

  /** Red lattice tower with an electrical cabinet (ref: red rooftop structures). */
  private redTower(x: number, z: number, y: number): void {
    const b = this.builder;
    const s = 0.75;
    const h = 7.5;
    for (const [dx, dz] of [
      [-s, -s],
      [s, -s],
      [-s, s],
      [s, s],
    ]) {
      b.visualBox('red', x + dx - 0.09, y, z + dz - 0.09, x + dx + 0.09, y + h, z + dz + 0.09);
    }
    for (let yy = y + 1.2; yy < y + h; yy += 1.6) {
      b.visualBox('red', x - s, yy, z - s - 0.06, x + s, yy + 0.1, z - s + 0.06);
      b.visualBox('red', x - s, yy, z + s - 0.06, x + s, yy + 0.1, z + s + 0.06);
      b.visualBox('red', x - s - 0.06, yy, z - s, x - s + 0.06, yy + 0.1, z + s);
      b.visualBox('red', x + s - 0.06, yy, z - s, x + s + 0.06, yy + 0.1, z + s);
    }
    // Cabinet.
    b.visualBox('red', x - 0.65, y + 1.4, z + s + 0.1, x + 0.65, y + 3.3, z + s + 0.75);
    for (let yy = y + 2.0; yy < y + 3.0; yy += 0.12) b.visualBox('dark', x - 0.35, yy, z + s + 0.74, x + 0.35, yy + 0.04, z + s + 0.77, false);
    b.visualBox('red', x - s - 0.4, y, z - s - 0.4, x + s + 0.4, y + 0.12, z + s + 0.9);
    b.collider(x - s - 0.4, y, z - s - 0.4, x + s + 0.4, y + h, z + s + 0.9, { noWallRun: true, noMantle: true, surface: 'metal' });
  }

  private flagPole(x: number, z: number, y: number, color: 'red' | 'orange'): void {
    const b = this.builder;
    const h = 2.6;
    b.cylinder('trim', new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + h, z), 0.035, 6);
    const geo = new THREE.PlaneGeometry(0.9, 0.55, 4, 1);
    geo.translate(0.45, 0, 0);
    this.ownedGeometries.push(geo);
    const mat = color === 'red' ? this.materials.red : this.materials.orange;
    const flag = new THREE.Mesh(geo, mat);
    flag.position.set(x, y + h - 0.3, z);
    flag.castShadow = true;
    const side = new THREE.Mesh(geo, mat);
    side.rotation.y = Math.PI;
    side.position.set(0, 0, -0.001);
    flag.add(side);
    this.group.add(flag);
    this.flags.push({ mesh: flag, phase: this.random() * 6.28 });
  }

  /** Red panel on a tall wall marking the wall-run surface. */
  private wallPanel(face: 'x+' | 'x-', x: number, zA: number, zB: number, y0: number, y1: number): void {
    const b = this.builder;
    const o = face === 'x+' ? 1 : -1;
    const z0 = Math.min(zA, zB);
    const z1 = Math.max(zA, zB);
    b.visualBox('red', x + (o > 0 ? 0 : -0.06), y0, z0, x + (o > 0 ? 0.06 : 0), y1, z1, false);
    // Lighter stripes for a sense of motion.
    for (let z = z1 - 1; z > z0 + 0.5; z -= 3) {
      b.orientedBox('white', new THREE.Vector3(0.02, 0.18, 1.6), new THREE.Vector3(x + o * 0.07, (y0 + y1) / 2, z), new THREE.Euler(0.5, 0, 0), false);
    }
    b.visualBox('white', x + (o > 0 ? 0 : -0.08), y1, z0, x + (o > 0 ? 0.08 : 0), y1 + 0.12, z1, false);
  }

  /** Slightly darker roof patch to break up big white roofs. */
  private roofPatch(r: RoofDef, x0: number, x1: number, z0: number, z1: number): void {
    this.builder.visualBox('roofAlt', Math.max(r.x0 + 0.4, x0), r.y, Math.max(r.z0 + 0.4, z0), Math.min(r.x1 - 0.4, x1), r.y + 0.015, Math.min(r.z1 - 0.4, z1), false);
  }

  /** Red stepping platform hanging between R12 and R13. */
  private hapticPlatform(): void {
    const b = this.builder;
    const p = P1;
    b.solid('red', p.x0, p.y - 0.35, p.z0, p.x1, p.y, p.z1, { noWallRun: true, surface: 'metal' });
    this.roofs.push({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, y: p.y });
    // Grating and frame.
    b.visualBox('dark', p.x0 + 0.2, p.y, p.z0 + 0.2, p.x1 - 0.2, p.y + 0.01, p.z1 - 0.2, false);
    // Cables up to a gantry beam spanning the street.
    const beamY = p.y + 16;
    for (const [x, z] of [
      [p.x0 + 0.1, p.z0 + 0.1],
      [p.x1 - 0.1, p.z0 + 0.1],
      [p.x0 + 0.1, p.z1 - 0.1],
      [p.x1 - 0.1, p.z1 - 0.1],
    ]) {
      b.cylinder('dark', new THREE.Vector3(x, p.y, z), new THREE.Vector3(x * 0.6, beamY, (p.z0 + p.z1) / 2), 0.025, 4, false);
    }
    b.visualBox('red', -33.5, beamY, -407.6, 38.5, beamY + 0.9, -406.4);
    b.visualBox('red', -33.5, 0, -408, -32, beamY + 1, -406);
    b.visualBox('red', 37, 0, -408, 38.5, beamY + 1, -406);
  }

  /** Red kicker ramp (rises toward -Z). */
  private ramp(x0: number, x1: number, z0: number, z1: number, baseY: number, rise: number): void {
    const geo = wedgeGeometry(x0, x1, z0, z1, baseY, rise, 'z', -1);
    this.builder.addGeometry('red', geo);
    this.world.addRamp({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, baseY, rise, axis: 'z', dir: -1, flags: { surface: 'metal', noWallRun: true } });
    // White chevrons on the surface.
    const len = z1 - z0;
    for (let i = 1; i < 4; i++) {
      const z = z1 - (len * i) / 4;
      const y = baseY + rise * (i / 4) + 0.03;
      this.builder.orientedBox('white', new THREE.Vector3(x1 - x0 - 0.6, 0.02, 0.18), new THREE.Vector3((x0 + x1) / 2, y, z), new THREE.Euler(Math.atan2(rise, len), 0, 0), false);
    }
  }

  private checkpoint(index: number, name: string, section: number, r: RoofDef, zMin: number, zMax: number, spawn: THREE.Vector3): void {
    const b = this.builder;
    const y = r.y;
    this.checkpoints.push({
      index,
      name,
      section,
      min: new THREE.Vector3(r.x0, y - 1, zMin),
      max: new THREE.Vector3(r.x1, y + 4, zMax),
      spawn,
      yaw: 0,
    });
    // Two pylons at the roof sides and a line across the floor.
    const zc = (zMin + zMax) / 2;
    const mat = (this.materials.redGlow as THREE.MeshStandardMaterial).clone();
    this.ownedMaterials.push(mat);
    this.checkpointMaterials.push(mat);
    const parts: THREE.BufferGeometry[] = [];
    for (const x of [r.x0 + 1.8, r.x1 - 1.8]) {
      b.visualBox('white', x - 0.14, y, zc - 0.14, x + 0.14, y + 1.25, zc + 0.14);
      const cap = new THREE.BoxGeometry(0.34, 0.32, 0.34);
      cap.translate(x, y + 1.41, zc);
      parts.push(cap);
      this.world.addBox(x - 0.14, y, zc - 0.14, x + 0.14, y + 1.57, zc + 0.14, { noWallRun: true, noMantle: true });
    }
    const line = new THREE.BoxGeometry(r.x1 - r.x0 - 2.2, 0.02, 0.16);
    line.translate((r.x0 + r.x1) / 2, y + 0.012, zc);
    parts.push(line);
    for (const g of parts) {
      const m = new THREE.Mesh(g, mat);
      this.ownedGeometries.push(g);
      this.group.add(m);
      this.checkpointMeshes.push(m);
    }
  }

  private finishGate(z: number, y: number): void {
    const b = this.builder;
    const halfW = 7.4;
    const h = 5.2;
    // Pillars + crossbar.
    for (const x of [-halfW, halfW]) {
      b.solid('red', x - 0.4, y, z - 0.4, x + 0.4, y + h, z + 0.4, { noWallRun: true, noMantle: true });
    }
    b.visualBox('red', -halfW - 0.4, y + h, z - 0.45, halfW + 0.4, y + h + 1.1, z + 0.45);
    b.visualBox('white', -halfW + 0.6, y + h + 0.3, z + 0.46, halfW - 0.6, y + h + 0.8, z + 0.5, false);
    // Checkered finish line.
    const tiles = 24;
    const width = (halfW * 2) / tiles;
    for (let i = 0; i < tiles; i++) {
      for (let j = 0; j < 2; j++) {
        const key: MaterialKey = (i + j) % 2 === 0 ? 'dark' : 'white';
        b.visualBox(key, -halfW + i * width, y, z - 0.5 + j * 0.5, -halfW + (i + 1) * width, y + 0.02, z + j * 0.5, false);
      }
    }
    this.finishMin.set(-10, y - 1, z - 0.6);
    this.finishMax.set(10, y + 6, z + 0.6);
    // Glowing banner.
    const banner = new THREE.BoxGeometry(halfW * 2 - 1.4, 0.36, 0.06);
    banner.translate(0, y + h + 0.55, z - 0.48);
    this.ownedGeometries.push(banner);
    this.group.add(new THREE.Mesh(banner, this.materials.redGlow));
    // Flags along the final roof.
    for (const zz of [z + 10, z + 4, z - 6]) {
      this.flagPole(-9.2, zz, y, 'red');
      this.flagPole(9.2, zz, y, 'red');
    }
    // Light beacon visible from afar.
    const beaconGeo = new THREE.CylinderGeometry(1.6, 1.6, 140, 24, 1, true);
    beaconGeo.translate(0, y + 70, z - 6);
    this.ownedGeometries.push(beaconGeo);
    const beaconMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uBase: { value: y } },
      vertexShader: /* glsl */ `
        varying float vH;
        varying vec3 vN;
        varying vec3 vView;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vH = position.y;
          vN = normalize(mat3(modelMatrix) * normal);
          vView = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uBase;
        varying float vH;
        varying vec3 vN;
        varying vec3 vView;
        void main() {
          float h = clamp((vH - uBase) / 140.0, 0.0, 1.0);
          float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vView))), 1.5);
          float fade = (1.0 - h) * (1.0 - h);
          float pulse = 0.75 + 0.25 * sin(uTime * 2.0 - vH * 0.08);
          float a = (0.15 + 0.5 * (1.0 - rim)) * fade * pulse * 0.55;
          gl_FragColor = vec4(1.0, 0.18, 0.12, a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.ownedMaterials.push(beaconMat);
    this.beacon = new THREE.Mesh(beaconGeo, beaconMat);
    this.beacon.renderOrder = 5;
    this.beacon.frustumCulled = false;
    this.group.add(this.beacon);
  }

  private hint(minX: number, maxX: number, minZ: number, maxZ: number, text: string, keys: string[]): void {
    this.hints.push({ minX, maxX, minZ, maxZ, text, keys });
  }
}
