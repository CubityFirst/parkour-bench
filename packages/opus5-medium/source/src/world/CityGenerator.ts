import * as THREE from 'three';
import { UNIT_BOX } from './Materials';

/** Small deterministic PRNG so the skyline is identical on every run. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CityBounds {
  minX: number; maxX: number; minZ: number; maxZ: number;
}

/**
 * Builds the surrounding city purely from instanced boxes: three instanced meshes
 * (concrete, glass, dark) plus roof caps. No collision, no shadows cast — it exists
 * to sell the height and scale of the playable rooftops.
 */
export function createCity(playArea: CityBounds, env: THREE.Texture | null): THREE.Group {
  const group = new THREE.Group();
  group.name = 'background-city';

  const rand = mulberry32(20260211);

  const concreteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.1, metalness: 0.9, envMap: env, envMapIntensity: 1.1,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, metalness: 0.2 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#f1f4f6', roughness: 0.9 });

  const MAX = 620;
  const concrete = new THREE.InstancedMesh(UNIT_BOX, concreteMat, MAX);
  const glass = new THREE.InstancedMesh(UNIT_BOX, glassMat, MAX);
  const dark = new THREE.InstancedMesh(UNIT_BOX, darkMat, 220);
  const caps = new THREE.InstancedMesh(UNIT_BOX, capMat, MAX);
  for (const m of [concrete, glass, dark, caps]) {
    m.castShadow = false;
    m.receiveShadow = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }

  const counts = { concrete: 0, glass: 0, dark: 0, caps: 0 };
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();

  const padX = 26, padZ = 24;

  const push = (
    target: THREE.InstancedMesh, key: keyof typeof counts,
    x: number, y: number, z: number, sx: number, sy: number, sz: number,
    tint: THREE.Color, rotY: number,
  ) => {
    if (counts[key] >= target.count) return;
    pos.set(x, y, z);
    quat.setFromAxisAngle(UP, rotY);
    scale.set(sx, sy, sz);
    mat4.compose(pos, quat, scale);
    target.setMatrixAt(counts[key], mat4);
    target.setColorAt(counts[key], tint);
    counts[key]++;
  };

  const inPlayArea = (x: number, z: number, w: number, d: number) =>
    x + w / 2 > playArea.minX - padX && x - w / 2 < playArea.maxX + padX &&
    z + d / 2 > playArea.minZ - padZ && z - d / 2 < playArea.maxZ + padZ;

  const centreX = (playArea.minX + playArea.maxX) / 2;
  const centreZ = (playArea.minZ + playArea.maxZ) / 2;

  // --- near/mid ring: ordinary blocks packed around the route ---
  for (let i = 0; i < 520; i++) {
    const ring = rand();
    const radius = 70 + ring * ring * 620;
    const angle = rand() * Math.PI * 2;
    const x = centreX + Math.cos(angle) * radius * 1.35;
    const z = centreZ + Math.sin(angle) * radius;

    const w = 14 + rand() * 30;
    const d = 14 + rand() * 30;
    if (inPlayArea(x, z, w, d)) continue;

    const distance = Math.hypot(x - centreX, z - centreZ);
    // Nearby buildings stay below the rooftops; far ones can tower over the skyline.
    const maxH = distance < 200 ? 42 : 60 + rand() * 90;
    const h = 16 + rand() * maxH;
    const roofY = Math.min(h, 118);
    const rotY = (rand() - 0.5) * 0.12;

    const r = rand();
    if (r > 0.72) {
      color.setHSL(0.56, 0.22 + rand() * 0.18, 0.56 + rand() * 0.16);
      push(glass, 'glass', x, roofY / 2, z, w, roofY, d, color, rotY);
    } else if (r > 0.64) {
      color.setHSL(0.58, 0.06, 0.3 + rand() * 0.16);
      push(dark, 'dark', x, roofY / 2, z, w, roofY, d, color, rotY);
    } else {
      const v = 0.86 + rand() * 0.14;
      color.setRGB(v, v * 0.995, v * 0.98);
      push(concrete, 'concrete', x, roofY / 2, z, w, roofY, d, color, rotY);
    }

    // roof cap + a stub or two so distant roofs are not perfectly flat
    color.setRGB(0.95, 0.96, 0.97);
    push(caps, 'caps', x, roofY + 0.5, z, w + 0.8, 1, d + 0.8, color, rotY);
    if (rand() > 0.55) {
      const sw = 2 + rand() * 5;
      push(caps, 'caps', x + (rand() - 0.5) * w * 0.5, roofY + 1 + sw / 2, z + (rand() - 0.5) * d * 0.5,
        sw, sw, sw * 0.8, color, rotY);
    }
  }

  // --- a handful of distant mega-towers to anchor the horizon ---
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + rand() * 0.2;
    const radius = 620 + rand() * 520;
    const x = centreX + Math.cos(angle) * radius * 1.2;
    const z = centreZ + Math.sin(angle) * radius;
    const w = 26 + rand() * 34;
    const h = 130 + rand() * 180;
    color.setHSL(0.57, 0.2, 0.62 + rand() * 0.12);
    push(glass, 'glass', x, h / 2, z, w, h, w * (0.7 + rand() * 0.6), color, rand() * 0.4);
  }

  for (const [m, key] of [[concrete, 'concrete'], [glass, 'glass'], [dark, 'dark'], [caps, 'caps']] as const) {
    m.count = counts[key];
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.frustumCulled = false;
    group.add(m);
  }

  // --- hazy street level far below, so looking down reads as vertigo, not void ---
  const hazeMat = new THREE.MeshBasicMaterial({ color: '#c8dced', fog: true });
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200), hazeMat);
  haze.rotation.x = -Math.PI / 2;
  haze.position.set(centreX, -46, centreZ);
  group.add(haze);

  return group;
}

const UP = new THREE.Vector3(0, 1, 0);
