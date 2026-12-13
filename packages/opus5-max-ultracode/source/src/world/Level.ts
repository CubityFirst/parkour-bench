/**
 * ROOFTOP FLOW - level mesh builder.
 *
 * The level is 700-1500 brushes. Rendering them as individual meshes would cost
 * a thousand draw calls, so every brush is baked into a unit box, transformed by
 * a Matrix4 and merged per material into a handful of `BufferGeometry`s. Each
 * material produces at most two meshes - shadow casters and non-casters - so the
 * distinction survives the merge.
 *
 * Non-solid brushes are still drawn: `Brush.solid` only controls collision.
 *
 * UVs are rewritten into **metres** before merging (see `scaleBoxUv`), which is
 * what lets `Materials.ts` express texture scale as a physical tile size.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, damp, lerp } from '../core/MathUtils.ts';
import type { Brush, LevelDef, MaterialKey } from '../core/Types.ts';
import type { MaterialLibrary } from './Materials.ts';

/** Degenerate brushes would make the normal matrix singular. */
const MIN_EXTENT = 1e-4;

/** Signal red, and the washed-out version a passed marker fades to. */
const MARKER_BRIGHT = 0xd81f24;
const MARKER_DIM = 0x6e3a3c;

const UP = new THREE.Vector3(0, 1, 0);

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

/**
 * Convert a unit box's 0..1 face UVs into world metres.
 *
 * `BoxGeometry(1,1,1)` emits its 24 vertices face by face - +X, -X, +Y, -Y,
 * +Z, -Z - and inside each face u runs along the first tangent axis and v along
 * the second: (z,y) for the X faces, (x,z) for the Y faces, (x,y) for the Z
 * faces. Scaling the UVs by those extents makes texture density independent of
 * brush size.
 */
function scaleBoxUv(geo: THREE.BufferGeometry, sx: number, sy: number, sz: number): void {
  const uv = geo.getAttribute('uv');
  const a = uv.array as Float32Array;
  const scales = [sz, sy, sz, sy, sx, sz, sx, sz, sx, sy, sx, sy];
  for (let f = 0; f < 6; f++) {
    const us = scales[f * 2];
    const vs = scales[f * 2 + 1];
    for (let i = 0; i < 4; i++) {
      const o = (f * 4 + i) * 2;
      a[o] *= us;
      a[o + 1] *= vs;
    }
  }
  uv.needsUpdate = true;
}

/** One brush baked into world space as a throwaway geometry. */
function bakeBrush(
  base: THREE.BoxGeometry,
  px: number,
  py: number,
  pz: number,
  sx: number,
  sy: number,
  sz: number,
  rotY: number,
  scratch: { m: THREE.Matrix4; q: THREE.Quaternion; p: THREE.Vector3; s: THREE.Vector3 },
): THREE.BufferGeometry {
  const g = base.clone();
  scaleBoxUv(g, sx, sy, sz);
  scratch.q.setFromAxisAngle(UP, rotY);
  scratch.p.set(px, py, pz);
  scratch.s.set(sx, sy, sz);
  scratch.m.compose(scratch.p, scratch.q, scratch.s);
  g.applyMatrix4(scratch.m);
  return g;
}

function makeScratch(): { m: THREE.Matrix4; q: THREE.Quaternion; p: THREE.Vector3; s: THREE.Vector3 } {
  return { m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3() };
}

/** Merge a batch, dispose the temporaries, return the merged geometry. */
function mergeAndRelease(parts: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (parts.length === 0) return null;
  let merged: THREE.BufferGeometry | null;
  if (parts.length === 1) {
    merged = parts[0];
  } else {
    merged = mergeGeometries(parts, false);
    for (let i = 0; i < parts.length; i++) parts[i].dispose();
  }
  parts.length = 0;
  if (merged === null) return null;
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}

/* ------------------------------------------------------------------ */
/* Level meshes                                                        */
/* ------------------------------------------------------------------ */

interface Batch {
  mat: MaterialKey;
  cast: boolean;
  parts: THREE.BufferGeometry[];
  receiveVotes: number;
  total: number;
}

/**
 * Build the level meshes. Brushes are grouped by material and merged into one
 * BufferGeometry per material (so the whole level is ~10 draw calls).
 */
export function buildLevelMeshes(def: LevelDef, materials: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'level';

  const base = new THREE.BoxGeometry(1, 1, 1);
  const scratch = makeScratch();
  const batches = new Map<string, Batch>();

  const brushes: readonly Brush[] = def.brushes;
  for (let i = 0; i < brushes.length; i++) {
    const b = brushes[i];
    const solid = b.solid !== false;
    const cast = b.castShadow !== undefined ? b.castShadow : solid;
    const receive = b.receiveShadow !== false;
    const key = `${b.mat}|${cast ? 1 : 0}`;

    let batch = batches.get(key);
    if (batch === undefined) {
      batch = { mat: b.mat, cast, parts: [], receiveVotes: 0, total: 0 };
      batches.set(key, batch);
    }

    const sx = Math.max(MIN_EXTENT, Math.abs(b.size[0]));
    const sy = Math.max(MIN_EXTENT, Math.abs(b.size[1]));
    const sz = Math.max(MIN_EXTENT, Math.abs(b.size[2]));
    batch.parts.push(
      bakeBrush(base, b.pos[0], b.pos[1], b.pos[2], sx, sy, sz, b.rotY !== undefined ? b.rotY : 0, scratch),
    );
    batch.total++;
    if (receive) batch.receiveVotes++;
  }

  batches.forEach((batch, key) => {
    const merged = mergeAndRelease(batch.parts);
    if (merged === null) return;
    const mesh = new THREE.Mesh(merged, materials.get(batch.mat));
    mesh.name = `level-${key}`;
    mesh.castShadow = batch.cast;
    // Majority vote: the merge has already thrown the per-brush flag away.
    mesh.receiveShadow = batch.receiveVotes * 2 >= batch.total;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
  });

  base.dispose();
  return group;
}

/* ------------------------------------------------------------------ */
/* Checkpoint + finish markers                                         */
/* ------------------------------------------------------------------ */

interface BoxSpec {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

interface Marker {
  /** Checkpoint index, or -1 for the finish gate. */
  id: number;
  root: THREE.Group;
  material: THREE.MeshStandardMaterial;
  /** Smoothed 0..1 "this is where you are going" weight. */
  glow: number;
  /** Desynchronises the pulses very slightly. */
  phase: number;
}

function buildMergedBoxes(specs: readonly BoxSpec[]): THREE.BufferGeometry | null {
  const base = new THREE.BoxGeometry(1, 1, 1);
  const scratch = makeScratch();
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    parts.push(bakeBrush(base, s.x, s.y, s.z, s.w, s.h, s.d, 0, scratch));
  }
  const merged = mergeAndRelease(parts);
  base.dispose();
  return merged;
}

/**
 * A slim gate: two posts the player runs between, a head beam, a hanging plate
 * and a mast with a beacon block so it stays readable from across the city.
 */
function checkpointSpecs(): BoxSpec[] {
  const half = 2.4;
  const postH = 3.6;
  return [
    { x: -half, y: 0.03, z: 0, w: 0.78, h: 0.06, d: 0.78 },
    { x: half, y: 0.03, z: 0, w: 0.78, h: 0.06, d: 0.78 },
    { x: -half, y: postH * 0.5, z: 0, w: 0.16, h: postH, d: 0.16 },
    { x: half, y: postH * 0.5, z: 0, w: 0.16, h: postH, d: 0.16 },
    { x: 0, y: postH + 0.09, z: 0, w: half * 2 + 0.34, h: 0.18, d: 0.18 },
    { x: 0, y: postH - 0.33, z: 0, w: 1.25, h: 0.62, d: 0.07 },
    { x: 0, y: postH + 1.18, z: 0, w: 0.1, h: 2.0, d: 0.1 },
    { x: 0, y: postH + 2.36, z: 0, w: 0.38, h: 0.38, d: 0.38 },
  ];
}

/** The finish: a big gate spanning the trigger, built to be run through. */
function finishSpecs(halfSpan: number, height: number): BoxSpec[] {
  return [
    { x: -halfSpan, y: 0.07, z: 0, w: 1.5, h: 0.14, d: 1.5 },
    { x: halfSpan, y: 0.07, z: 0, w: 1.5, h: 0.14, d: 1.5 },
    { x: -halfSpan, y: height * 0.5, z: 0, w: 0.52, h: height, d: 0.52 },
    { x: halfSpan, y: height * 0.5, z: 0, w: 0.52, h: height, d: 0.52 },
    { x: 0, y: height + 0.38, z: 0, w: halfSpan * 2 + 1.1, h: 0.76, d: 0.62 },
    { x: 0, y: height - 0.62, z: 0, w: halfSpan * 2 - 1.1, h: 0.5, d: 0.14 },
    { x: -halfSpan + 0.9, y: height * 0.55, z: 0, w: 0.22, h: height * 0.7, d: 0.22 },
    { x: halfSpan - 0.9, y: height * 0.55, z: 0, w: 0.22, h: height * 0.7, d: 0.22 },
    { x: 0, y: height + 1.26, z: 0, w: 0.34, h: 1.0, d: 0.34 },
  ];
}

function makeMarkerMaterial(envMap: THREE.Texture | null): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: MARKER_BRIGHT,
    roughness: 0.42,
    metalness: 0.06,
    emissive: new THREE.Color(MARKER_BRIGHT),
    emissiveIntensity: 0.2,
  });
  m.name = 'rf-marker';
  m.envMapIntensity = 0.35;
  if (envMap !== null) m.envMap = envMap;
  // disposeGroup() only frees materials it is told it owns, so shared library
  // materials survive a level teardown.
  m.userData.ownedByGroup = true;
  return m;
}

/** Checkpoint + finish marker visuals, returned separately so they can animate. */
export function buildMarkers(
  def: LevelDef,
  materials: MaterialLibrary,
): {
  group: THREE.Group;
  update: (time: number, activeCheckpoint: number) => void;
} {
  const group = new THREE.Group();
  group.name = 'markers';
  const markers: Marker[] = [];

  // Markers animate their own colour + emissive, so they cannot share the
  // library's red - but they do share its environment so they sit in the same
  // light as the rest of the level.
  const refRed = materials.get('red');
  const envMap = refRed instanceof THREE.MeshStandardMaterial ? refRed.envMap : null;

  // Checkpoint gates stand on the deck, centred on the activation trigger, and
  // face along the checkpoint's yaw so the player runs between the posts.
  const cpGeo = def.checkpoints.length > 0 ? buildMergedBoxes(checkpointSpecs()) : null;
  if (cpGeo !== null) {
    for (let i = 0; i < def.checkpoints.length; i++) {
      const cp = def.checkpoints[i];
      const material = makeMarkerMaterial(envMap);
      // One geometry shared by every gate; the transform lives on the root.
      const mesh = new THREE.Mesh(cpGeo, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const root = new THREE.Group();
      root.name = `checkpoint-${cp.id}`;
      root.position.set(cp.trigger[0], cp.spawn[1], cp.trigger[2]);
      root.rotation.y = cp.yaw;
      root.add(mesh);
      group.add(root);
      markers.push({ id: cp.id, root, material, glow: 0, phase: i * 0.7 });
    }
  }

  // Finish gate: span the short axis of the trigger so it frames the run-through.
  const fin = def.finish;
  const spanX = Math.abs(fin.triggerSize[0]) >= Math.abs(fin.triggerSize[2]);
  const span = spanX ? Math.abs(fin.triggerSize[0]) : Math.abs(fin.triggerSize[2]);
  const halfSpan = Math.max(3.6, span * 0.5 + 1.5);
  const finGeo = buildMergedBoxes(finishSpecs(halfSpan, 7.0));
  if (finGeo !== null) {
    const material = makeMarkerMaterial(envMap);
    const mesh = new THREE.Mesh(finGeo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const root = new THREE.Group();
    root.name = 'finish-gate';
    // Stand it on the deck, not on the bottom of the (deliberately tall and
    // deliberately over-deep) trigger box.
    root.position.set(fin.trigger[0], fin.deckY, fin.trigger[2]);
    root.rotation.y = spanX ? 0 : -Math.PI * 0.5;
    root.add(mesh);
    group.add(root);
    markers.push({ id: -1, root, material, glow: 1, phase: 0.35 });
  }

  const total = def.checkpoints.length;
  const bright = new THREE.Color(MARKER_BRIGHT);
  const dim = new THREE.Color(MARKER_DIM);
  let lastTime = -1;

  const update = (time: number, activeCheckpoint: number): void => {
    // `update` only gets elapsed seconds, so derive a safe dt from it (and cope
    // with the clock being reset on a level restart).
    const dt = lastTime < 0 || time < lastTime ? 1 / 60 : clamp(time - lastTime, 0, 0.25);
    lastTime = time;

    // The marker the player is heading for is the one after the last activated
    // checkpoint; everything at or before it has been passed.
    const target = activeCheckpoint + 1;
    const allPassed = activeCheckpoint >= total - 1;

    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      let want: number;
      if (m.id < 0) want = allPassed ? 1 : 0.55;
      else if (m.id <= activeCheckpoint) want = 0;
      else if (m.id === target) want = 1;
      else want = 0.3;

      m.glow = damp(m.glow, want, 3.4, dt);

      // Slow breathing pulse - readable from a distance, never a disco.
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.85 + m.phase);
      const active = Math.max(0, m.glow - 0.45) / 0.55;
      m.material.emissiveIntensity = lerp(0.05, 0.55 + 0.5 * pulse, m.glow);
      m.material.color.lerpColors(dim, bright, Math.min(1, 0.35 + m.glow * 0.65));
      m.root.scale.y = lerp(0.84, 1.0, m.glow) + 0.025 * pulse * active;
    }
  };

  update(0, 0);
  return { group, update };
}

/* ------------------------------------------------------------------ */
/* Teardown                                                            */
/* ------------------------------------------------------------------ */

const OWNED_MAP_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'alphaMap',
  'bumpMap',
] as const;

function disposeOwnedMaterial(mat: THREE.Material): void {
  if (mat.userData === undefined || mat.userData.ownedByGroup !== true) return;
  const holder = mat as unknown as Record<string, unknown>;
  for (let i = 0; i < OWNED_MAP_KEYS.length; i++) {
    const tex = holder[OWNED_MAP_KEYS[i]];
    if (tex instanceof THREE.Texture) tex.dispose();
  }
  mat.dispose();
}

/**
 * Free everything a built group owns. Shared `MaterialLibrary` materials are
 * deliberately left alone - only materials flagged `userData.ownedByGroup` (the
 * animated markers) are disposed here.
 */
export function disposeGroup(group: THREE.Group): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();

  group.traverse((obj) => {
    const node = obj as unknown as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
      dispose?: () => void;
      isInstancedMesh?: boolean;
    };
    if (node.geometry instanceof THREE.BufferGeometry) geos.add(node.geometry);
    if (Array.isArray(node.material)) {
      for (let i = 0; i < node.material.length; i++) mats.add(node.material[i]);
    } else if (node.material !== undefined) {
      mats.add(node.material);
    }
    if (node.isInstancedMesh === true && typeof node.dispose === 'function') node.dispose();
  });

  geos.forEach((g) => g.dispose());
  mats.forEach(disposeOwnedMaterial);
  group.clear();
  group.removeFromParent();
}
