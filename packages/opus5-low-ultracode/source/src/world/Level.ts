import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem, Checkpoint } from './Checkpoints';
import { MaterialLibrary } from './Materials';

export interface FinishTrigger {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export interface LevelData {
  group: THREE.Group;
  collision: CollisionWorld;
  checkpoints: CheckpointSystem;
  finish: FinishTrigger;
  spawn: THREE.Vector3;
  spawnYaw: number;
  /** Rough world bounds, used to size the fog and background city. */
  bounds: THREE.Box3;
}

/**
 * ================= LEVEL LAYOUT =================
 * The route runs along +X. Every roof is a solid box; the player never sees
 * the bottom, so one box per building is enough for both visuals and physics.
 *
 *  S1 tutorial   x  -10 .. 52   top 40    run / sprint / vault / slide / small gap
 *  S2 jumps      x   58 .. 126  top 40-41.5   three 6 m gaps
 *  S3 slides     x  132 .. 178  top 40    duct corridor
 *  S4 wall run   x  176 .. 226  22 m gap crossed on a red wall
 *  S5 combo      x  232 .. 300  vault + slide + second wall run
 *  S6 sprint     x  306 .. 374  three quick gaps into the finish
 *
 * Gaps are 6 m; a sprinting jump covers ~8.2 m (see PlayerPhysics), so every
 * normal gap has ~2 m of margin. The two 22 m gaps are deliberately
 * impossible without a wall run.
 */

const ROOF_DEPTH = 34; // how far buildings extend below their roof

/** Yaw that looks down +X (the direction of travel). */
const FORWARD_YAW = -Math.PI / 2;

class Builder {
  readonly group = new THREE.Group();
  readonly collision = new CollisionWorld();
  readonly bounds = new THREE.Box3();

  private box = new THREE.BoxGeometry(1, 1, 1);

  constructor(private mats: MaterialLibrary) {}

  /** Visual-only mesh. */
  mesh(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    material: THREE.Material,
    opts: { cast?: boolean; receive?: boolean; rotY?: number; rotZ?: number } = {}
  ): THREE.Mesh {
    const m = new THREE.Mesh(this.box, material);
    m.position.set(cx, cy, cz);
    m.scale.set(sx, sy, sz);
    if (opts.rotY) m.rotation.y = opts.rotY;
    if (opts.rotZ) m.rotation.z = opts.rotZ;
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.receive !== false;
    this.group.add(m);
    return m;
  }

  /** Mesh + matching collision box. */
  solid(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    material: THREE.Material,
    opts: { wallrun?: boolean; vault?: boolean; cast?: boolean; receive?: boolean } = {}
  ): THREE.Mesh {
    const m = this.mesh(cx, cy, cz, sx, sy, sz, material, opts);
    this.collision.addBox(cx, cy, cz, sx, sy, sz, opts);
    this.bounds.expandByPoint(new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2));
    this.bounds.expandByPoint(new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2));
    return m;
  }

  /**
   * A building whose roof surface sits at `top`, spanning [x0,x1] x [z0,z1].
   * Adds a facade, a roof slab and (optionally) parapets on chosen edges.
   */
  building(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    top: number,
    opts: {
      parapets?: Array<'north' | 'south' | 'east' | 'west'>;
      facade?: THREE.Material;
      depth?: number;
    } = {}
  ): void {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const sx = x1 - x0;
    const sz = z1 - z0;
    const depth = opts.depth ?? ROOF_DEPTH;

    // Body (facade). Slightly inset so the roof slab reads as a lip.
    this.mesh(
      cx,
      top - 0.3 - depth / 2,
      cz,
      sx - 0.5,
      depth,
      sz - 0.5,
      opts.facade ?? this.mats.wall
    );

    // Roof slab — this is the collision surface.
    this.solid(cx, top - 0.3, cz, sx, 0.6, sz, this.mats.roof);

    const P_H = 0.95;
    const P_T = 0.32;
    for (const side of opts.parapets ?? []) {
      if (side === 'north') {
        this.solid(cx, top + P_H / 2, z1 - P_T / 2, sx, P_H, P_T, this.mats.concrete);
      } else if (side === 'south') {
        this.solid(cx, top + P_H / 2, z0 + P_T / 2, sx, P_H, P_T, this.mats.concrete);
      } else if (side === 'east') {
        this.solid(x1 - P_T / 2, top + P_H / 2, cz, P_T, P_H, sz, this.mats.concrete);
      } else {
        this.solid(x0 + P_T / 2, top + P_H / 2, cz, P_T, P_H, sz, this.mats.concrete);
      }
    }
  }

  /** Flat red guidance pad painted on a roof — Runner Vision. */
  redPad(cx: number, top: number, cz: number, sx: number, sz: number): void {
    this.mesh(cx, top + 0.03, cz, sx, 0.06, sz, this.mats.red, { cast: false });
  }

  /** Red chevrons pointing along +X at a jump edge. */
  jumpMarker(xEdge: number, top: number, cz: number): void {
    this.redPad(xEdge - 2.2, top, cz, 4.4, 5.2);
    for (let i = 0; i < 2; i++) {
      const x = xEdge - 4.6 - i * 1.5;
      this.mesh(x, top + 0.04, cz - 1.1, 0.75, 0.08, 2.0, this.mats.red, {
        cast: false,
        rotY: Math.PI * 0.25,
      });
      this.mesh(x, top + 0.04, cz + 1.1, 0.75, 0.08, 2.0, this.mats.red, {
        cast: false,
        rotY: -Math.PI * 0.25,
      });
    }
  }

  /** Red vaultable crate / low barrier across the route. */
  vaultBlock(cx: number, top: number, cz: number, sz: number, height = 1.0): void {
    this.solid(cx, top + height / 2, cz, 1.4, height, sz, this.mats.red, { vault: true });
    // Dark lip so the top edge reads clearly against the white roof.
    this.mesh(cx, top + height + 0.04, cz, 1.55, 0.08, sz + 0.12, this.mats.dark, {
      cast: false,
    });
  }


  /**
   * A route-spanning barrier: grey, too-tall wings that cannot be vaulted,
   * and a red centre section that can. The player reads "go through the red
   * bit" without a tutorial prompt, and cannot simply walk around the
   * obstacle the way a narrow crate allows.
   */
  barrier(cx: number, top: number, cz: number, totalSpan: number, centreSpan = 7, h = 0.9): void {
    this.vaultBlock(cx, top, cz, centreSpan, h);
    const wing = (totalSpan - centreSpan) / 2;
    if (wing <= 0.2) return;
    for (const dir of [-1, 1]) {
      const z = cz + dir * (centreSpan + wing) / 2;
      this.solid(cx, top + 0.85, z, 1.4, 1.7, wing, this.mats.concrete);
      this.mesh(cx, top + 1.74, z, 1.55, 0.1, wing, this.mats.dark, { cast: false });
    }
  }

  /**
   * A ventilation duct the player must slide under: a slab held up by two
   * red legs, leaving ~1.35 m of clearance (slide height is 0.95 m).
   */
  slideDuct(cx: number, top: number, cz: number, span: number): void {
    const clearance = 1.38;
    const slabH = 0.62;
    this.solid(cx, top + clearance + slabH / 2, cz, 2.2, slabH, span, this.mats.red);
    // Legs at the ends, outside the slide corridor.
    const legZ = span / 2 + 0.45;
    for (const z of [cz - legZ, cz + legZ]) {
      this.solid(cx, top + (clearance + slabH) / 2, z, 2.2, clearance + slabH, 0.9, this.mats.redMatte);
    }
    // Grey pipe detail on top.
    this.mesh(cx, top + clearance + slabH + 0.18, cz, 1.1, 0.36, span * 0.8, this.mats.metal);
  }

  /** The tall wall-run surface: white concrete with a bold red band. */
  wallrunWall(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    yBottom: number,
    yTop: number,
    faceZ: 'min' | 'max'
  ): void {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const sx = x1 - x0;
    const sz = z1 - z0;
    const cy = (yBottom + yTop) / 2;
    this.solid(cx, cy, cz, sx, yTop - yBottom, sz, this.mats.wall, { wallrun: true });

    // Red band on the running face, plus a rail above it.
    const faceOffset = faceZ === 'min' ? z0 - 0.06 : z1 + 0.06;
    const bandY = yTop - 11;
    this.mesh(cx, bandY, faceOffset, sx, 1.5, 0.12, this.mats.red, { cast: false });
    this.mesh(cx, bandY - 2.6, faceOffset, sx, 0.4, 0.12, this.mats.red, { cast: false });
    // Vertical ticks to read speed while running.
    const ticks = Math.floor(sx / 3);
    for (let i = 0; i <= ticks; i++) {
      const x = x0 + (i / ticks) * sx;
      this.mesh(x, bandY - 5.5, faceOffset, 0.28, 7.5, 0.1, this.mats.redMatte, {
        cast: false,
      });
    }
  }

  /** Rooftop clutter: AC units, vents, pipes, doors, antennae. */
  acUnit(cx: number, top: number, cz: number, s = 1): void {
    this.solid(cx, top + 0.55 * s, cz, 2.0 * s, 1.1 * s, 1.6 * s, this.mats.concrete, {
      vault: true,
    });
    this.mesh(cx, top + 1.12 * s, cz, 1.5 * s, 0.12 * s, 1.2 * s, this.mats.grate, {
      cast: false,
    });
  }

  roofDoor(cx: number, top: number, cz: number, rotY = 0): void {
    this.solid(cx, top + 1.4, cz, 2.6, 2.8, 2.2, this.mats.wall);
    const d = new THREE.Mesh(this.box, this.mats.red);
    d.position.set(cx + Math.cos(rotY) * 1.32, top + 1.1, cz - Math.sin(rotY) * 1.32);
    d.scale.set(0.12, 2.1, 1.1);
    d.rotation.y = rotY;
    d.castShadow = false;
    this.group.add(d);
  }

  pipeRun(x0: number, x1: number, top: number, cz: number, h: number): void {
    this.mesh((x0 + x1) / 2, top + h, cz, x1 - x0, 0.26, 0.26, this.mats.red);
    for (let x = x0; x <= x1; x += 6) {
      this.mesh(x, top + h / 2, cz, 0.16, h, 0.16, this.mats.redMatte);
    }
  }

  antenna(cx: number, top: number, cz: number, h: number): void {
    this.mesh(cx, top + h / 2, cz, 0.28, h, 0.28, this.mats.red);
    this.mesh(cx, top + h * 0.62, cz, 1.9, 0.14, 0.14, this.mats.red, { cast: false });
    this.mesh(cx, top + h * 0.82, cz, 1.3, 0.14, 0.14, this.mats.red, { cast: false });
  }

  railing(x0: number, x1: number, top: number, cz: number): void {
    this.mesh((x0 + x1) / 2, top + 1.05, cz, x1 - x0, 0.09, 0.09, this.mats.metal, {
      cast: false,
    });
    this.mesh((x0 + x1) / 2, top + 0.6, cz, x1 - x0, 0.06, 0.06, this.mats.metal, {
      cast: false,
    });
    for (let x = x0; x <= x1; x += 3) {
      this.mesh(x, top + 0.55, cz, 0.08, 1.1, 0.08, this.mats.metal, { cast: false });
    }
  }

  dispose(): void {
    this.box.dispose();
  }
}

function cp(
  index: number,
  name: string,
  spawn: THREE.Vector3,
  trigger: { x: number; z: number; w: number; d: number; y: number },
  markers: THREE.Mesh[],
  hint?: string
): Checkpoint {
  return {
    index,
    name,
    spawn,
    yaw: FORWARD_YAW,
    min: new THREE.Vector3(trigger.x - trigger.w / 2, trigger.y - 1, trigger.z - trigger.d / 2),
    max: new THREE.Vector3(trigger.x + trigger.w / 2, trigger.y + 6, trigger.z + trigger.d / 2),
    markers,
    activated: false,
    hint,
  };
}

/** A checkpoint gate: two red posts and a light strip on the floor. */
function checkpointGate(b: Builder, x: number, top: number, z: number, halfWidth: number): THREE.Mesh[] {
  const markers: THREE.Mesh[] = [];
  const postMatA = new THREE.MeshStandardMaterial({
    color: 0xe8192c,
    emissive: new THREE.Color(0xe8192c).multiplyScalar(0.25),
    roughness: 0.4,
  });
  for (const sz of [-1, 1]) {
    const m = b.mesh(x, top + 1.5, z + sz * halfWidth, 0.3, 3.0, 0.3, postMatA);
    markers.push(m);
  }
  const strip = b.mesh(x, top + 0.035, z, 0.5, 0.07, halfWidth * 2, postMatA, { cast: false });
  markers.push(strip);
  return markers;
}

export function buildLevel(mats: MaterialLibrary): LevelData {
  const b = new Builder(mats);
  const checkpoints = new CheckpointSystem();

  // =====================================================================
  // SECTION 1 — tutorial
  // =====================================================================
  b.building(-10, 34, -14, 14, 40, { parapets: ['north', 'south', 'west'] });
  b.building(38, 52, -14, 14, 40, { parapets: ['north', 'south'] });

  // Start pad + facing marker.
  b.redPad(-6, 40, 0, 5, 9);
  b.roofDoor(-8.4, 40, -7);
  b.acUnit(-5, 40, 10.5);
  b.acUnit(-1, 40, -11, 0.8);
  b.pipeRun(-9, 10, 40, 12.2, 0.9);

  // Learn: vault.
  b.barrier(14, 40, 0, 20, 7.5, 0.95);
  b.mesh(14, 40.03, 7.0, 1.4, 0.06, 4, mats.red, { cast: false });
  b.acUnit(16.5, 40, -9.5);

  // Learn: slide.
  b.slideDuct(26, 40, 0, 20);
  b.redPad(22.5, 40, 0, 2.2, 10);

  // Learn: small gap (4 m — easy even at walking pace).
  b.jumpMarker(34, 40, 0);
  b.redPad(39.4, 40, 0, 3.2, 8);
  b.acUnit(45, 40, 10.5);
  b.antenna(49, 40, -11, 7);

  // =====================================================================
  // SECTION 2 — rooftop jumps
  // =====================================================================
  b.building(58, 76, -13, 13, 40, { parapets: ['north', 'south'] });
  b.building(82, 100, -12, 12, 41.5, { parapets: ['north', 'south'] });
  b.building(106, 126, -14, 14, 40, { parapets: ['north', 'south'] });

  b.jumpMarker(52, 40, 0);
  b.redPad(59.4, 40, 0, 3.4, 9);
  b.jumpMarker(76, 40, 0);
  b.redPad(83.4, 41.5, 0, 3.4, 9);
  b.jumpMarker(100, 41.5, 0);
  b.redPad(107.4, 40, 0, 3.4, 9);
  b.jumpMarker(126, 40, 0);

  b.acUnit(66, 40, 9);
  b.acUnit(70, 40, -9.5, 1.2);
  b.roofDoor(90, 41.5, 9);
  b.antenna(96, 41.5, -9, 9);
  b.pipeRun(60, 74, 40, -11.5, 1.0);
  b.acUnit(113, 40, 11);
  b.acUnit(119, 40, -11.5, 1.1);
  b.railing(107, 125, 40, 13.4);

  const cp1Markers = checkpointGate(b, 61, 40, 0, 5);

  // =====================================================================
  // SECTION 3 — slide corridor
  // =====================================================================
  b.building(132, 170, -14, 14, 40, { parapets: ['north', 'south'] });
  // Narrow approach ledge pressed against the wall-run wall.
  b.building(170, 178, -1.9, 0.9, 40, { depth: 30 });

  b.redPad(133.4, 40, 0, 3.4, 9);
  const cp2Markers = checkpointGate(b, 136, 40, 0, 5);

  b.slideDuct(143, 40, 0, 22);
  b.slideDuct(152, 40, 0, 22);
  b.slideDuct(161, 40, 0, 22);
  // Side clutter that makes the centre line obviously the route.
  b.acUnit(147, 40, 10, 1.1);
  b.acUnit(156, 40, -10.5, 1.1);
  b.acUnit(166, 40, 10.5);
  b.pipeRun(134, 168, 40, 12.6, 1.1);
  b.pipeRun(134, 168, 40, -12.6, 0.8);

  // The roof ends here except for the red ledge. The barrier is 1.8 m —
  // above vault height — so it reads unambiguously as "not this way".
  b.solid(169.9, 40.9, -7.95, 0.6, 1.8, 12.1, mats.concrete);
  b.mesh(169.55, 41.3, -7.95, 0.12, 0.8, 12.1, mats.red, { cast: false });
  b.solid(169.9, 40.9, 7.45, 0.6, 1.8, 13.1, mats.concrete);
  b.mesh(169.55, 41.3, 7.45, 0.12, 0.8, 13.1, mats.red, { cast: false });

  // Red funnel leading onto the ledge, hard against the wall.
  b.redPad(166, 40, -0.5, 8, 3.0);
  b.redPad(174, 40, -0.5, 9, 2.8);

  // =====================================================================
  // SECTION 4 — wall run across a 22 m gap
  // =====================================================================
  // The wall starts level with the ledge, so the player is already brushing
  // it before the jump — there is no "find the wall mid-air" moment.
  b.wallrunWall(170, 206, 1.0, 3.1, 24, 52, 'min');
  // Supporting tower behind the wall so it reads as architecture.
  b.mesh(191, 24, 8, 30, 40, 10, mats.facadeLight);

  b.building(200, 226, -12, 0.9, 36.5, { parapets: ['south'] });
  b.redPad(202, 36.5, -2, 7, 7);
  b.railing(200.5, 214, 36.5, -11.4);

  const cp3Markers = checkpointGate(b, 206, 36.5, -3, 5);

  // =====================================================================
  // SECTION 5 — combination
  // =====================================================================
  b.barrier(212, 36.5, -5.5, 13.5, 6.5, 1.0);
  b.slideDuct(219, 36.5, -5.5, 12.3);
  b.pipeRun(202, 224, 36.5, -10.6, 1.0);
  b.jumpMarker(226, 36.5, -5.5);

  b.building(232, 254, -12, 8, 37, { parapets: ['north'] });
  b.redPad(233.4, 37, -4, 3.4, 9);
  const cp4Markers = checkpointGate(b, 236, 37, 0, 5);

  b.barrier(241, 37, -5, 20, 7, 0.9);
  // Funnel toward the second wall — this one is on the player's LEFT.
  b.redPad(246, 37, -10.7, 9, 2.6);
  b.redPad(252, 37, -10.7, 7, 2.6);
  b.acUnit(243, 37, 6, 1.1);
  b.pipeRun(233, 252, 37, 7.2, 1.0);

  b.solid(253.9, 37.9, -0.7, 0.6, 1.8, 17.4, mats.concrete);
  b.mesh(253.55, 38.3, -0.7, 0.12, 0.8, 17.4, mats.red, { cast: false });

  b.wallrunWall(246, 276, -14.1, -12.0, 21, 49, 'max');
  b.mesh(261, 21, -19, 30, 40, 10, mats.facadeDark);

  b.building(276, 300, -20, 8, 33.5, { parapets: ['north'] });
  b.redPad(279, 33.5, -12, 8, 7);
  const cp5Markers = checkpointGate(b, 283, 33.5, -10, 5);

  b.acUnit(290, 33.5, 4, 1.2);
  b.slideDuct(294, 33.5, -6, 27);
  b.jumpMarker(300, 33.5, -6);

  // =====================================================================
  // SECTION 6 — final sprint
  // =====================================================================
  // --- 6a: quick descending gaps -------------------------------------
  b.building(306, 322, -12, 6, 33, { parapets: ['north', 'south'] });
  b.building(328, 342, -12, 6, 32.5, { parapets: ['north', 'south'] });
  b.building(348, 372, -14, 4, 32, { parapets: ['north', 'south'] });
  b.building(378, 398, -14, 4, 31.5, { parapets: ['north', 'south'] });

  b.redPad(307.4, 33, -6, 3.4, 9);
  b.jumpMarker(322, 33, -6);
  b.redPad(329.4, 32.5, -6, 3.4, 9);
  b.barrier(335, 32.5, -5, 18, 7, 0.85);
  b.jumpMarker(342, 32.5, -6);
  b.redPad(349.4, 32, -6, 3.4, 9);
  b.acUnit(314, 33, 3);
  b.antenna(319, 33, 3.5, 8);
  b.slideDuct(360, 32, -5, 20);
  b.jumpMarker(372, 32, -6);
  b.redPad(379.4, 31.5, -6, 3.4, 9);
  b.acUnit(386, 31.5, 1, 1.2);
  b.pipeRun(379, 397, 31.5, 2.6, 1.0);
  b.jumpMarker(398, 31.5, -6);

  // --- 6b: cluttered rooftops, checkpoint ------------------------------
  b.building(404, 430, -16, 4, 31, { parapets: ['north', 'south'] });
  b.building(436, 462, -16, 4, 30.5, { parapets: ['north', 'south'] });
  b.building(468, 486, -16, 4, 31, { parapets: ['north', 'south'] });

  b.redPad(405.4, 31, -6, 3.4, 9);
  const cp6Markers = checkpointGate(b, 408, 31, -6, 5);
  b.slideDuct(415, 31, -6, 21);
  b.slideDuct(424, 31, -6, 21);
  b.jumpMarker(430, 31, -6);
  b.redPad(437.4, 30.5, -6, 3.4, 9);
  b.barrier(444, 30.5, -6, 21, 6.5, 1.1);
  b.acUnit(451, 30.5, 1.5, 1.2);
  b.acUnit(455, 30.5, -13, 1.0);
  b.slideDuct(458, 30.5, -6, 21);
  b.jumpMarker(462, 30.5, -6);
  b.redPad(469.4, 31, -6, 3.4, 9);
  b.roofDoor(482, 31, 1);
  b.antenna(477, 31, -14, 9);
  b.jumpMarker(486, 31, -6);

  // --- 6c: third wall run (right-hand wall, like section 4) -----------
  b.building(492, 516, -16, 3.9, 30, { parapets: ['south'] });
  b.redPad(493.4, 30, -6, 3.4, 9);
  const cp7Markers = checkpointGate(b, 496, 30, -6, 5);
  b.barrier(502, 30, -6, 19, 7, 0.95);

  // Dead end everywhere except the strip hugging the wall.
  b.solid(515.9, 30.9, -7.4, 0.6, 1.8, 17.2, mats.concrete);
  b.mesh(515.55, 31.3, -7.4, 0.12, 0.8, 17.2, mats.red, { cast: false });
  b.redPad(506, 30, 2.5, 10, 2.8);
  b.redPad(513, 30, 2.5, 7, 2.8);

  b.wallrunWall(506, 546, 4.0, 6.1, 14, 42, 'min');
  b.mesh(526, 14, 11, 34, 40, 10, mats.facadeLight);

  b.building(538, 566, -16, 3.9, 27, { parapets: ['south'] });
  b.redPad(541, 27, 1.5, 8, 6);
  const cp8Markers = checkpointGate(b, 545, 27, -3, 5);

  // --- 6d: the run home ------------------------------------------------
  b.building(572, 592, -14, 4, 26.5, { parapets: ['north', 'south'] });
  b.building(598, 618, -14, 4, 26, { parapets: ['north', 'south'] });
  b.building(624, 644, -14, 4, 25.5, { parapets: ['north', 'south'] });
  b.building(650, 700, -14, 8, 25, { parapets: ['north', 'south', 'east'] });

  b.barrier(553, 27, -5, 20, 7, 0.9);
  b.jumpMarker(566, 27, -5);
  b.redPad(573.4, 26.5, -5, 3.4, 9);
  b.slideDuct(583, 26.5, -5, 17);
  b.jumpMarker(592, 26.5, -5);
  b.redPad(599.4, 26, -5, 3.4, 9);
  b.barrier(608, 26, -5, 17, 7, 0.85);
  b.jumpMarker(618, 26, -5);
  b.redPad(625.4, 25.5, -5, 3.4, 9);
  b.acUnit(633, 25.5, 1, 1.1);
  b.jumpMarker(644, 25.5, -5);
  b.redPad(651.4, 25, -5, 3.4, 9);
  b.pipeRun(652, 684, 25, 6.4, 1.0);
  b.antenna(660, 25, 5.5, 10);

  // --- finish gate ---------------------------------------------------
  const FX = 686;
  const FY = 25;
  b.mesh(FX, FY + 0.04, -3, 3.0, 0.08, 21, mats.red, { cast: false });
  for (const z of [-13, 7]) {
    b.mesh(FX, FY + 3.2, z, 1.0, 6.4, 1.0, mats.red);
  }
  b.mesh(FX, FY + 6.6, -3, 1.2, 0.9, 21, mats.red);
  // Chequered band under the gate.
  for (let i = 0; i < 12; i++) {
    b.mesh(FX - 2.2 + (i % 2) * 1.1, FY + 0.05, -11.6 + i * 1.2, 1.1, 0.1, 1.2, mats.dark, {
      cast: false,
    });
  }
  b.roofDoor(696, 25, 5);
  b.antenna(692, 25, -11, 10);

  // =====================================================================
  // Checkpoints
  // =====================================================================
  checkpoints.add(
    cp(
      0,
      'START',
      new THREE.Vector3(-5, 40.05, 0),
      { x: -5, z: 0, w: 6, d: 10, y: 40 },
      [],
      'Hold <b>SHIFT</b> to sprint &middot; <b>SPACE</b> to jump'
    )
  );
  checkpoints.add(
    cp(
      1,
      'ROOFTOP JUMPS',
      new THREE.Vector3(61, 40.05, 0),
      { x: 61, z: 0, w: 7, d: 11, y: 40 },
      cp1Markers,
      'Sprint off the <b>red</b> pads to clear the gaps'
    )
  );
  checkpoints.add(
    cp(
      2,
      'SLIDE CORRIDOR',
      new THREE.Vector3(136, 40.05, 0),
      { x: 136, z: 0, w: 7, d: 11, y: 40 },
      cp2Markers,
      'Hold <b>CTRL</b> while sprinting to slide under the ducts'
    )
  );
  checkpoints.add(
    cp(
      3,
      'WALL RUN CLEARED',
      new THREE.Vector3(206, 36.55, -3),
      { x: 206, z: -3, w: 7, d: 11, y: 36.5 },
      cp3Markers,
      'Nice. Now chain vault, slide and jump'
    )
  );
  checkpoints.add(
    cp(
      4,
      'COMBINATION',
      new THREE.Vector3(236, 37.05, -4),
      { x: 236, z: -4, w: 8, d: 16, y: 37 },
      cp4Markers,
      'Second wall is on your <b>left</b> &mdash; hug it and jump'
    )
  );
  checkpoints.add(
    cp(
      5,
      'FINAL SPRINT',
      new THREE.Vector3(283, 33.55, -10),
      { x: 283, z: -10, w: 9, d: 13, y: 33.5 },
      cp5Markers,
      'Three gaps to the finish &mdash; do not slow down'
    )
  );

  checkpoints.add(
    cp(
      6,
      'ROOFTOP CLUTTER',
      new THREE.Vector3(408, 31.05, -6),
      { x: 408, z: -6, w: 8, d: 13, y: 31 },
      cp6Markers,
      'Low ducts and crates &mdash; slide, vault, keep the speed'
    )
  );
  checkpoints.add(
    cp(
      7,
      'LAST WALL',
      new THREE.Vector3(496, 30.05, -6),
      { x: 496, z: -6, w: 8, d: 13, y: 30 },
      cp7Markers,
      'One more wall, on your <b>right</b> this time'
    )
  );
  checkpoints.add(
    cp(
      8,
      'RUN HOME',
      new THREE.Vector3(545, 27.05, -3),
      { x: 545, z: -3, w: 8, d: 16, y: 27 },
      cp8Markers,
      'Four gaps to the finish gate. Go.'
    )
  );

  const finish: FinishTrigger = {
    min: new THREE.Vector3(FX - 1.8, FY - 1, -14),
    max: new THREE.Vector3(FX + 1.8, FY + 7, 8),
  };

  // NB: the shared box geometry stays alive — every mesh references it.

  return {
    group: b.group,
    collision: b.collision,
    checkpoints,
    finish,
    spawn: new THREE.Vector3(-5, 40.05, 0),
    spawnYaw: FORWARD_YAW,
    bounds: b.bounds,
  };
}
