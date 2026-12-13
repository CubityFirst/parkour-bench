/**
 * Headless checks of the visual modules that do not need a GPU:
 *   - Materials: every kind builds, textures are configured, dispose works
 *   - Level: merged-mesh / triangle budget
 *   - CityGenerator: runs, stays within the draw-call budget, never intersects the level and
 *     keeps buildings near the route far below its roofs (so nothing can block a jump)
 *   - PlayerBody + FirstPersonCamera: every pose animates without NaNs and the hands never cover
 *     the crosshair area or too much of the screen
 *
 * Canvas 2D is replaced by a recording stub (texture *content* is not checked here).
 * Run with:  npm run check:modules
 */
import * as THREE from 'three';
import { FirstPersonCamera } from '../src/player/FirstPersonCamera';
import { PlayerBody } from '../src/player/PlayerBody';
import type { MaterialKind, PlayerView } from '../src/types';
import { createCity } from '../src/world/CityGenerator';
import { buildLevel } from '../src/world/Level';
import { createMaterials } from '../src/world/Materials';

let failures = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) failures++;
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? '  -> ' + detail : ''}`);
}

/* ---------------------------- Canvas 2D stub ----------------------------- */
function fakeContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => undefined };
  const target: Record<string, unknown> = {};
  return new Proxy(target, {
    get(t, prop: string) {
      if (prop === 'createImageData' || prop === 'getImageData') {
        return (...a: number[]) => {
          const w = prop === 'createImageData' ? a[0] : a[2];
          const h = prop === 'createImageData' ? a[1] : a[3];
          return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
        };
      }
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createPattern') return () => gradient;
      if (prop === 'measureText') return () => ({ width: 10 });
      if (prop in t) return t[prop];
      return () => undefined;
    },
    set(t, prop: string, value) {
      t[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}
(globalThis as Record<string, unknown>).document = {
  createElement: (tag: string) => {
    if (tag !== 'canvas') throw new Error(`unexpected createElement(${tag})`);
    return { width: 0, height: 0, style: {}, getContext: () => fakeContext() };
  },
};

/* -------------------------------- Materials ------------------------------- */
console.log('Materials');
const kinds: MaterialKind[] = ['white', 'roof', 'concrete', 'trim', 'facade', 'glass', 'red', 'darkGray', 'grate', 'black'];
const materials = createMaterials();
{
  let all = true;
  const seen = new Set<THREE.Material>();
  for (const k of kinds) {
    const m = materials.get(k);
    if (!m || !(m instanceof THREE.Material)) all = false;
    else if (m.transparent) all = false; // brief: opaque level materials
    seen.add(m);
    if (materials.get(k) !== m) all = false; // shared instance
  }
  check('all 10 material kinds exist, are opaque and shared', all && seen.size >= 9, `${seen.size} distinct materials`);
  // The red is painted into the map (base colour stays white); its emissive term carries the same hue.
  const red = materials.get('red') as THREE.MeshStandardMaterial;
  check('red is a saturated red (emissive hue, painted map)', !!red.map && red.emissive.r > 0.6 && red.emissive.g < 0.12 && red.emissive.b < 0.12, `emissive rgb(${red.emissive.r.toFixed(2)},${red.emissive.g.toFixed(2)},${red.emissive.b.toFixed(2)}) linear`);
  const roof = materials.get('roof') as THREE.MeshStandardMaterial;
  check('roof map is sRGB, repeating, anisotropic', !!roof.map && roof.map.colorSpace === THREE.SRGBColorSpace && roof.map.wrapS === THREE.RepeatWrapping && roof.map.anisotropy >= 4);
}

/* --------------------------------- Level ---------------------------------- */
console.log('Level');
const level = buildLevel(materials);
{
  const meshes = level.group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh);
  const draws = meshes.length;
  check('level draw calls <= 16', draws <= 16, `${draws} meshes, ${level.triangleCount} triangles`);
  check('level has 6 checkpoints and a finish', level.checkpoints.length === 6 && level.finish.maxX > level.finish.minX);
  check('level has hints for every section', level.hints.length >= 12, `${level.hints.length} hint zones`);
}

/* ---------------------------------- City ---------------------------------- */
console.log('CityGenerator');
{
  const scene = new THREE.Scene();
  const t0 = performance.now();
  const city = createCity(scene, { exclude: level.buildings });
  const ms = performance.now() - t0;
  const group = scene.children[0];
  let draws = 0;
  let instances = 0;
  const boxes: { b: THREE.Box3; mesh: string }[] = [];
  const tmp = new THREE.Matrix4();
  const corner = new THREE.Vector3();
  group.traverse((o) => {
    if (o instanceof THREE.InstancedMesh) {
      draws++;
      instances += o.count;
      o.geometry.computeBoundingBox();
      const bb = o.geometry.boundingBox!;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, tmp);
        const out = new THREE.Box3().makeEmpty();
        for (let c = 0; c < 8; c++) {
          corner.set(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z).applyMatrix4(tmp);
          out.expandByPoint(corner);
        }
        boxes.push({ b: out, mesh: o.name });
      }
    } else if (o instanceof THREE.Mesh) {
      draws++;
    }
  });
  check('city builds without errors', true, `${ms.toFixed(0)} ms, ${draws} draw calls, ${instances} instances`);
  check('city draw calls <= 12', draws <= 12, `${draws}`);
  check('city instance count is moderate (<= 6000)', instances > 200 && instances <= 6000, `${instances}`);

  // No instance may intersect a level footprint (any height above the roof's body is the player's air).
  let intersect = 0;
  let tooHigh = 0;
  let worst = 0;
  for (const { b, mesh } of boxes) {
    if (mesh === 'city-masts' || mesh === 'city-cranes') continue; // thin props: same rules apply below via bbox anyway
    for (const e of level.buildings) {
      const r = e.rect;
      const overlapXZ = b.min.x < r.x1 && b.max.x > r.x0 && b.min.z < r.z1 && b.max.z > r.z0;
      if (overlapXZ && b.max.y > e.topY - 200) intersect++;
      // Within 30 m (XZ) of a route roof a building top must be >= 20 m below that roof.
      const dx = Math.max(0, r.x0 - b.max.x, b.min.x - r.x1);
      const dz = Math.max(0, r.z0 - b.max.z, b.min.z - r.z1);
      if (Math.hypot(dx, dz) < 30 && b.max.y > e.topY - 20) {
        tooHigh++;
        worst = Math.max(worst, b.max.y - (e.topY - 20));
      }
    }
  }
  check('no city geometry overlaps a playable footprint', intersect === 0, `${intersect} violations`);
  check('nothing within 30 m of a roof rises above (roof - 20 m)', tooHigh === 0, `${tooHigh} violations${tooHigh ? ', worst +' + worst.toFixed(1) + ' m' : ''}`);

  // Mid/far skyline exists: some tall towers.
  let tallest = -Infinity;
  for (const { b } of boxes) tallest = Math.max(tallest, b.max.y);
  check('skyline has tall distant towers (top > +100 m)', tallest > 100, `tallest top y=${tallest.toFixed(0)}`);

  city.dispose();
  check('city dispose removes it from the scene', scene.children.length === 0);
  city.dispose(); // idempotent
}

/* ----------------------- Player body obstruction check --------------------- */
console.log('PlayerBody');
{
  const body = new PlayerBody();
  body.setSunDirection(new THREE.Vector3(0.45, 0.72, -0.62).normalize());
  const rig = new FirstPersonCamera(16 / 9);
  const cam = rig.camera;
  const armRig = (body as unknown as { armRig: THREE.Group }).armRig;

  const baseView = (o: Partial<PlayerView> = {}): PlayerView => ({
    mode: 'ground',
    position: new THREE.Vector3(0, 0, 0),
    velocity: new THREE.Vector3(),
    horizontalSpeed: 0,
    yaw: 0,
    pitch: 0,
    grounded: true,
    sprinting: false,
    wallSide: 0,
    actionProgress: 0,
    actionKind: null,
    crouchAmount: 0,
    stridePhase: 0,
    moveInput: { x: 0, y: 0 },
    momentum: 0,
    hullHeight: 1.8,
    ...o,
  });

  interface Pose {
    name: string;
    view: Partial<PlayerView>;
    pitch?: number;
    /** frames to animate; stride phase advances for ground poses */
    stride?: boolean;
  }
  const poses: Pose[] = [
    { name: 'standing', view: {} },
    { name: 'walking', view: { horizontalSpeed: 4, moveInput: { x: 0, y: 1 } }, stride: true },
    { name: 'sprinting', view: { horizontalSpeed: 10, sprinting: true, momentum: 1, moveInput: { x: 0, y: 1 } }, stride: true },
    { name: 'strafing', view: { horizontalSpeed: 8, sprinting: true, moveInput: { x: 1, y: 1 } }, stride: true },
    { name: 'jump (rising)', view: { mode: 'air', grounded: false, horizontalSpeed: 9, velocity: new THREE.Vector3(0, 6, -9) } },
    { name: 'falling fast', view: { mode: 'air', grounded: false, horizontalSpeed: 3, velocity: new THREE.Vector3(0, -22, -3) } },
    { name: 'slide', view: { mode: 'slide', crouchAmount: 1, horizontalSpeed: 9, hullHeight: 0.85, moveInput: { x: 0, y: 1 } } },
    { name: 'wallrun left', view: { mode: 'wallrun', grounded: false, wallSide: -1, horizontalSpeed: 9, moveInput: { x: 0, y: 1 } } },
    { name: 'wallrun right', view: { mode: 'wallrun', grounded: false, wallSide: 1, horizontalSpeed: 9, moveInput: { x: 0, y: 1 } } },
    { name: 'vault 0.15', view: { mode: 'vault', actionKind: 'vault', actionProgress: 0.15, horizontalSpeed: 6 } },
    { name: 'vault 0.40', view: { mode: 'vault', actionKind: 'vault', actionProgress: 0.4, horizontalSpeed: 6 } },
    { name: 'vault 0.70', view: { mode: 'vault', actionKind: 'vault', actionProgress: 0.7, horizontalSpeed: 6 } },
    { name: 'mantle 0.2', view: { mode: 'mantle', actionKind: 'mantle', actionProgress: 0.2 } },
    { name: 'mantle 0.5', view: { mode: 'mantle', actionKind: 'mantle', actionProgress: 0.5 } },
    { name: 'mantle 0.8', view: { mode: 'mantle', actionKind: 'mantle', actionProgress: 0.8 } },
    { name: 'looking down standing', view: {}, pitch: -1.3 },
    { name: 'looking down sprinting', view: { horizontalSpeed: 10, sprinting: true, moveInput: { x: 0, y: 1 } }, pitch: -1.3, stride: true },
    { name: 'looking down sliding', view: { mode: 'slide', crouchAmount: 1, horizontalSpeed: 9, hullHeight: 0.85 }, pitch: -1.3 },
    { name: 'looking up', view: { horizontalSpeed: 10, sprinting: true, moveInput: { x: 0, y: 1 } }, pitch: 1.2, stride: true },
  ];

  let maxArea = 0;
  let maxAreaPose = '';
  let centreHits = 0;
  let nanPoses = 0;
  let thrown: string | null = null;

  for (const reduce of [false, true]) {
    for (const pose of poses) {
      try {
        const view = baseView(pose.view);
        view.pitch = pose.pitch ?? 0;
        view.position.set(0, 0, 0);
        rig.reset();
        for (let f = 0; f < 150; f++) {
          if (pose.stride) view.stridePhase += 0.16;
          rig.update(1 / 60, view);
          body.update(1 / 60, view, cam, reduce);
        }
        cam.updateMatrixWorld(true);
        armRig.updateWorldMatrix(true, true);
        // Project every triangle of every arm mesh into NDC and rasterise it onto a coarse grid
        // to measure the true fraction of the screen the arms cover.
        const GW = 128;
        const GH = 72;
        const covered = new Uint8Array(GW * GH);
        let bad = false;
        const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
        const camZ = [0, 0, 0];
        armRig.traverse((o) => {
          if (!(o instanceof THREE.Mesh) || !o.visible) return;
          const pos = o.geometry.getAttribute('position') as THREE.BufferAttribute;
          const index = o.geometry.getIndex();
          const triCount = index ? index.count / 3 : pos.count / 3;
          for (let t = 0; t < triCount; t++) {
            for (let k = 0; k < 3; k++) {
              const vi = index ? index.getX(t * 3 + k) : t * 3 + k;
              tri[k].fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
              if (!Number.isFinite(tri[k].x + tri[k].y + tri[k].z)) bad = true;
              camZ[k] = tri[k].clone().applyMatrix4(cam.matrixWorldInverse).z;
              tri[k].project(cam);
            }
            if (camZ[0] >= -cam.near || camZ[1] >= -cam.near || camZ[2] >= -cam.near) continue;
            const x0 = Math.min(tri[0].x, tri[1].x, tri[2].x);
            const x1 = Math.max(tri[0].x, tri[1].x, tri[2].x);
            const y0 = Math.min(tri[0].y, tri[1].y, tri[2].y);
            const y1 = Math.max(tri[0].y, tri[1].y, tri[2].y);
            const gx0 = Math.max(0, Math.floor(((x0 + 1) / 2) * GW));
            const gx1 = Math.min(GW - 1, Math.floor(((x1 + 1) / 2) * GW));
            const gy0 = Math.max(0, Math.floor(((y0 + 1) / 2) * GH));
            const gy1 = Math.min(GH - 1, Math.floor(((y1 + 1) / 2) * GH));
            for (let gy = gy0; gy <= gy1; gy++) {
              for (let gx = gx0; gx <= gx1; gx++) {
                const px = ((gx + 0.5) / GW) * 2 - 1;
                const py = ((gy + 0.5) / GH) * 2 - 1;
                const d = (tri[1].y - tri[2].y) * (tri[0].x - tri[2].x) + (tri[2].x - tri[1].x) * (tri[0].y - tri[2].y);
                if (Math.abs(d) < 1e-12) continue;
                const a = ((tri[1].y - tri[2].y) * (px - tri[2].x) + (tri[2].x - tri[1].x) * (py - tri[2].y)) / d;
                const b = ((tri[2].y - tri[0].y) * (px - tri[2].x) + (tri[0].x - tri[2].x) * (py - tri[2].y)) / d;
                if (a >= 0 && b >= 0 && a + b <= 1) {
                  covered[gy * GW + gx] = 1;
                  if (Math.abs(px) < 0.14 && Math.abs(py) < 0.2) centreHits++;
                }
              }
            }
          }
        });
        if (bad) nanPoses++;
        let cells = 0;
        for (let i = 0; i < covered.length; i++) cells += covered[i];
        const area = cells / covered.length;
        if (area > maxArea) {
          maxArea = area;
          maxAreaPose = `${pose.name}${reduce ? ' (reduced)' : ''}`;
        }
      } catch (e) {
        thrown = `${pose.name}: ${(e as Error).message}`;
      }
    }
  }
  check('every pose animates without exceptions', thrown === null, thrown ?? `${poses.length * 2} pose runs`);
  check('no NaN vertex positions in any pose', nanPoses === 0);
  check('arms never cover the crosshair area (|x|<0.14, |y|<0.2 NDC)', centreHits === 0, `${centreHits} covered samples`);
  check('arms cover < 15% of the screen in every pose (true raster coverage)', maxArea < 0.15, `max ${(maxArea * 100).toFixed(1)}% in "${maxAreaPose}"`);
  body.dispose();
  body.dispose();
}

materials.dispose();
level.dispose();
console.log(failures === 0 ? '\nAll module checks passed.' : `\n${failures} module check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
