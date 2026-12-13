import * as THREE from "three";
import { Collider } from "./CollisionWorld";
import { AABB, V3, v3 } from "../util/vec";

/**
 * ROOFTOP FLOW — the playable level.
 *
 * A single continuous route, roughly west → east, in six sections:
 *
 *   S1  Tutorial roof (start, vault duct, first gap)
 *   S2  Rooftop jumps (4 roofs, sprint gaps, red trim on takeoffs)
 *   S3  Slide corridor (tunnel with 5 hanging barriers)
 *   S4  Wall-run gap (9 m, red runnable wall)
 *   S5  Combo (jump · slide · wallrun + wall-jump onto a raised roof · vault · slide)
 *   S6  Final sprint (3 rising roofs, red finish gate)
 *
 * Geometry is authored as plain AABB data (used by both the collision world
 * and instanced rendering) so the level can be verified in Node tests.
 */

export type MatKey = "white" | "whiteSoft" | "gray" | "red" | "redDeep" | "glass" | "dark";

export interface LevelBox {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  mat: MatKey;
}

export interface CheckpointDef {
  id: number;
  pos: V3;
  faceX: number;
  faceZ: number;
}

export interface HintZoneDef {
  id: string;
  min: V3;
  max: V3;
  text: string;
}

export interface LevelData {
  colliders: Collider[];
  visuals: LevelBox[];
  spawn: { pos: V3; faceX: number; faceZ: number };
  checkpoints: CheckpointDef[];
  finish: AABB;
  hintZones: HintZoneDef[];
  killY: number;
}

export function buildLevelData(): LevelData {
  const colliders: Collider[] = [];
  const visuals: LevelBox[] = [];

  const solid = (
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    mat: MatKey,
    opts: { wallRun?: boolean } = {},
  ): void => {
    colliders.push({ min: v3(x0, y0, z0), max: v3(x1, y1, z1), wallRun: opts.wallRun });
    visuals.push({ x0, y0, z0, x1, y1, z1, mat });
  };
  const deco = (
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    mat: MatKey,
  ): void => {
    visuals.push({ x0, y0, z0, x1, y1, z1, mat });
  };

  // ============================ SECTION 1 — TUTORIAL =====================
  // Big starting rooftop, 2 m thick, top at y = 0.
  solid(-26, -2, -16, 22, 0, 14, "white");
  // Red vault duct (top +1.05 above the roof).
  solid(7.4, 0, -0.75, 9.0, 1.05, 0.75, "red");
  // AC units & small vents for character.
  solid(-14, 0, 5, -11, 1.1, 8, "whiteSoft");
  solid(2, 0, -12, 5, 0.9, -9, "whiteSoft");
  solid(-4, 0, 6, -1.6, 1.6, 8.4, "gray");
  deco(-3.2, 1.6, 6.3, -2.4, 2.2, 8.1, "red"); // red panel atop the AC
  // Red door on the spawn hut.
  deco(-22.5, 0.0, -2.6, -20.0, 2.4, 2.6, "dark");
  deco(-22.0, 0.08, -1.8, -20.6, 2.1, 1.8, "red");
  // Red pipes along the north edge (visual guidance toward the first gap).
  deco(10, 0, -13.5, 22, 0.3, -13.0, "red");
  deco(-26, 0, 13.5, 22, 0.3, 14, "red");
  // Railing (visual only).
  deco(-26, 0, -16, 22, 1.05, -15.86, "whiteSoft");
  deco(22, 0, -16, 22.14, 1.05, 14, "whiteSoft");
  // Low step obstacle to hop before the vault duct.
  deco(-1.2, 0, 3, -0.6, 0.5, 4.2, "whiteSoft");

  // First gap (3 m), then landing roof.
  solid(25, -2, -16, 40, 0, 14, "white");
  deco(25, 0, -16, 40, 1.05, -15.86, "whiteSoft");
  deco(25, 0, 14, 40, 1.05, 13.86, "whiteSoft");
  deco(38.5, 0, 4, 40, 0.08, 10, "red"); // arrival trim

  // ============================ SECTION 2 — ROOFTOP JUMPS ================
  solid(44, -2, -14, 60, 0, 14, "white");
  deco(57.5, 0, -13.5, 60, 0.08, -9, "red"); // takeoff trim
  solid(66, -2, -16, 82, 0, 0, "white");
  solid(87, -2.5, 4, 101, -0.5, 18, "white");
  deco(87, -0.5, 4, 88.6, -0.42, 9, "red"); // landing trim
  solid(106, -2.5, 4, 120, -0.5, 18, "whiteSoft");
  deco(117.5, -0.5, 16, 120, -0.42, 18, "red"); // takeoff trim (diagonal hop)
  solid(125, -3.2, -4, 138, -1.2, 12, "white");
  deco(125, -1.2, 8.5, 126.6, -1.12, 12, "red"); // landing trim
  deco(125, -1.2, -4, 138, 0.15, -3.7, "whiteSoft"); // low railing-ish curb

  // Ducts on R1 to weave around.
  solid(48, 0, 6, 51, 1.05, 9, "whiteSoft");
  deco(47.5, 0, -8, 50, 0.55, -5, "red");
  solid(70, 0, -12, 74, 0.8, -9, "gray");
  deco(90, -0.5, 10, 94, 0.7, 14, "whiteSoft");

  // ============================ SECTION 3 — SLIDE CORRIDOR ===============
  // Floor continues at y = -1.2 from x = 138 to 170 between side walls.
  solid(138, -3.2, -4, 170, -1.2, 12, "gray");
  solid(138, -1.2, -4, 170, 0.85, -3.3, "whiteSoft"); // south wall
  solid(138, -1.2, 11.3, 170, 0.85, 12, "whiteSoft"); // north wall
  const barrierXs = [142, 148, 154, 160, 166];
  const ceilSegs: Array<[number, number]> = [
    [138, 142], [142.5, 148], [148.5, 154],
    [154.5, 160], [160.5, 166], [166.5, 170],
  ];
  for (const [a, b] of ceilSegs) {
    solid(a, 0.65, -4, b, 0.85, 12, "white"); // ceiling segments
  }
  for (const cx of barrierXs) {
    solid(cx - 0.25, -0.05, -4, cx + 0.25, 0.85, 12, "redDeep"); // the barrier
    deco(cx - 0.25, -0.11, -4, cx + 0.25, -0.05, 12, "red"); // red underside
  }
  deco(138, -1.2, -4.4, 138.4, 0.85, -4, "red"); // entrance frame
  deco(138, -1.2, 12, 138.4, 0.85, 12.4, "red");

  // ============================ SECTION 4 — WALL-RUN =====================
  solid(170, -3.2, -4, 186, -1.2, 12, "white");
  deco(182.5, -1.2, 8, 186, -1.1, 12, "red"); // aim trim toward the wall
  // The runnable wall alongside the 9 m gap.
  solid(184, -1.2, 12, 199, 3.6, 13.5, "white", { wallRun: true });
  deco(185.5, -0.9, 11.96, 198, 1.8, 12, "red"); // runner-vision red strip
  // Landing roof.
  solid(194, -3.2, -4, 212, -1.2, 12, "white");
  deco(194, -1.2, 6, 195.6, -1.1, 12, "red"); // landing trim
  // Vault duct on W2 (red, +1.05).
  solid(202.5, -1.2, 2, 204, -0.15, 6, "red");

  // ============================ SECTION 5 — COMBO ========================
  solid(216, -3.2, -4, 230, -1.2, 12, "white");
  // Slide barrier (gap 1.15 under, full width).
  solid(221.75, -0.05, -4, 222.25, 0.85, 12, "redDeep");
  deco(221.75, -0.11, -4, 222.25, -0.05, 12, "red");
  deco(221.3, -1.2, -4.3, 222.7, -0.05, -4.0, "red"); // posts
  deco(221.3, -1.2, 12.0, 222.7, -0.05, 12.3, "red");
  // Runnable wall to a raised roof: ride the red wall, then jump off it.
  // Sits beyond a 1 m gutter off the platform's north edge.
  solid(226, -1.2, 13, 246, 3.6, 14.5, "white", { wallRun: true });
  deco(227, -0.9, 12.94, 245, 1.8, 13, "red");
  deco(226, -1.2, 9, 230, -1.1, 12, "red"); // aim trim: launch lane
  solid(234, -1.3, -4, 250, 0.7, 12, "white"); // raised roof (needs wall-jump)
  deco(234, 0.7, 4.5, 235.6, 0.8, 12, "red"); // landing trim
  // Vault duct + slide barrier on the raised roof.
  solid(244.5, 0.7, 2, 246, 1.75, 4, "red");
  solid(247, 1.85, -4, 247.5, 2.75, 12, "redDeep");
  deco(247, 1.79, -4, 247.5, 1.85, 12, "red");
  deco(246.5, 0.7, -4.3, 248, 1.85, -4, "red");
  deco(246.5, 0.7, 12, 248, 1.85, 12.3, "red");

  // ============================ SECTION 6 — FINAL SPRINT =================
  solid(254, -2.4, -4, 272, -0.4, 12, "white");
  deco(269.5, -0.4, -2, 272, -0.32, 8, "red"); // takeoff trim
  solid(277, -1.4, 0, 293, 0.6, 12, "white");
  deco(277, 0.6, 0, 278.6, 0.68, 6, "red"); // landing trim
  solid(298, -0.2, -4, 314, 1.8, 6, "white");
  deco(305, 1.8, -4, 306.6, 1.88, 6, "red"); // approach trim

  // Finish gate (visual + trigger).
  deco(307.2, 1.8, -2.4, 307.8, 5.4, -1.8, "red");
  deco(307.2, 1.8, 1.8, 307.8, 5.4, 2.4, "red");
  deco(306.9, 5.0, -2.4, 308.1, 5.55, 2.4, "red");
  deco(307.0, 3.6, -0.55, 308.0, 6.0, 0.55, "whiteSoft"); // white panel banner

  // ============================ CHECKPOINTS / TRIGGERS ====================
  const finish: AABB = {
    min: v3(306.5, -50, -4),
    max: v3(313, 50, 6),
  };

  const hintZones: HintZoneDef[] = [
    { id: "h1", min: v3(-18, -10, 0), max: v3(6, 10, 14), text: "WASD — MOVE · SHIFT — SPRINT" },
    { id: "h2", min: v3(6, -10, -16), max: v3(24, 10, 14), text: "SPACE — JUMP · HOLD = HIGHER" },
    { id: "h3", min: v3(6.2, -10, -2), max: v3(10, 10, 2), text: "E — VAULT OVER THE DUCT" },
    { id: "h4", min: v3(42, -10, -14), max: v3(62, 10, 14), text: "SPRINT + JUMP ACROSS THE GAPS" },
    { id: "h5", min: v3(133, -10, -4), max: v3(146, 10, 12), text: "CTRL — SLIDE UNDER THE VENTS" },
    { id: "h6", min: v3(170, -10, -4), max: v3(188, 10, 12), text: "JUMP INTO THE RED WALL — WALLRUN" },
    { id: "h7", min: v3(222, -10, -4), max: v3(231, 10, 12), text: "WALLRUN, THEN JUMP OFF THE WALL" },
    { id: "h8", min: v3(254, -10, -4), max: v3(273, 10, 12), text: "FINAL STRETCH — GO!" },
  ];

  return {
    colliders,
    visuals,
    spawn: { pos: v3(-14, 0.02, 0), faceX: 1, faceZ: 0 },
    checkpoints: [
      { id: 1, pos: v3(33, 0.02, 0), faceX: 1, faceZ: 0 },
      { id: 2, pos: v3(128, -1.18, 4), faceX: 1, faceZ: 0 },
      { id: 3, pos: v3(178, -1.18, 3), faceX: 0.92, faceZ: 0.4 },
      { id: 4, pos: v3(219, -1.18, 3), faceX: 0.95, faceZ: 0.32 },
      { id: 5, pos: v3(283, 0.62, 8), faceX: 1, faceZ: 0 },
    ],
    finish,
    hintZones,
    killY: -20,
  };
}

// ---------------------------------------------------------------------------
// Rendering — one InstancedMesh per material keeps draw calls tiny.
// ---------------------------------------------------------------------------

export function buildLevelScene(data: LevelData): THREE.Group {
  const group = new THREE.Group();

  const matDefs: Record<MatKey, THREE.MeshStandardMaterial> = {
    white: new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.62, metalness: 0.04 }),
    whiteSoft: new THREE.MeshStandardMaterial({ color: 0xe6ebef, roughness: 0.7, metalness: 0.03 }),
    gray: new THREE.MeshStandardMaterial({ color: 0xd3dade, roughness: 0.75, metalness: 0.05 }),
    red: new THREE.MeshStandardMaterial({ color: 0xd21f2b, roughness: 0.5, metalness: 0.08 }),
    redDeep: new THREE.MeshStandardMaterial({ color: 0xb31825, roughness: 0.55, metalness: 0.08 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xbdd9e6, roughness: 0.12, metalness: 0.85 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2c333c, roughness: 0.6, metalness: 0.2 }),
  };

  const buckets = new Map<MatKey, THREE.InstancedMesh>();
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const c = new THREE.Vector3();

  const counts = new Map<MatKey, number>();
  for (const v of data.visuals) counts.set(v.mat, (counts.get(v.mat) ?? 0) + 1);

  for (const [key, n] of counts) {
    const inst = new THREE.InstancedMesh(unit, matDefs[key], n);
    inst.castShadow = key !== "glass";
    inst.receiveShadow = true;
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    buckets.set(key, inst);
    group.add(inst);
  }

  const idx = new Map<MatKey, number>();
  for (const v of data.visuals) {
    const inst = buckets.get(v.mat)!;
    const i = idx.get(v.mat) ?? 0;
    idx.set(v.mat, i + 1);
    c.set((v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2, (v.z0 + v.z1) / 2);
    s.set(Math.abs(v.x1 - v.x0), Math.abs(v.y1 - v.y0), Math.abs(v.z1 - v.z0));
    m4.compose(c, q, s);
    inst.setMatrixAt(i, m4);
  }
  for (const inst of buckets.values()) {
    inst.instanceMatrix.needsUpdate = true;
  }

  return group;
}
