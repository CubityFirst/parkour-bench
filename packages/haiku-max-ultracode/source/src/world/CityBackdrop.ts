import * as THREE from 'three';

/** Background buildings keep this distance from the route's centre line. */
export const BACKDROP_CLEARANCE_Z = 40;

/** Y of the base of every background tower. It sits well below the rooftops and out of view. */
const BASE_Y = -60;

export interface BackdropBuilding {
  x: number;
  z: number;
  width: number;
  depth: number;
  /** Height above BASE_Y is height + |BASE_Y|; `height` is the part above the route. */
  height: number;
  glass: boolean;
  tint: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic layout of the distant city. Pure data, so it can be checked without WebGL. */
export function planBackdrop(seed = 2026): BackdropBuilding[] {
  const rand = mulberry32(seed);
  const buildings: BackdropBuilding[] = [];
  for (let i = 0; i < 300; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    const spread = rand();
    const z = side * (BACKDROP_CLEARANCE_Z + spread * spread * 760);
    const x = -280 + rand() * 900;
    const distance = Math.min(1, Math.abs(z) / 800);
    const landmark = rand() < 0.14 ? 110 : 0;
    const height = (18 + rand() * rand() * 70 + landmark) * (0.8 + distance * 0.8);
    buildings.push({
      x,
      z,
      width: 12 + rand() * 22,
      depth: 12 + rand() * 22,
      height,
      glass: rand() < 0.42,
      tint: rand(),
    });
  }
  return buildings;
}

function towerMesh(
  buildings: readonly BackdropBuilding[],
  material: THREE.MeshStandardMaterial,
  colorFor: (b: BackdropBuilding) => THREE.Color,
): THREE.InstancedMesh {
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(unit, material, buildings.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  buildings.forEach((b, i) => {
    const total = b.height - BASE_Y;
    position.set(b.x, BASE_Y + total / 2, b.z);
    scale.set(b.width, total, b.depth);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, colorFor(b));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

/** Distant skyline and a few soft clouds. Everything is out of the playable area and fogged. */
export function buildCityBackdrop(seed = 2026): THREE.Group {
  const group = new THREE.Group();
  group.name = 'city backdrop';
  const buildings = planBackdrop(seed);

  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.1 });
  group.add(
    towerMesh(
      buildings.filter((b) => b.glass),
      glassMaterial,
      (b) => new THREE.Color().setRGB(0.42 + b.tint * 0.1, 0.68 + b.tint * 0.08, 0.86),
    ),
  );

  const concreteMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  group.add(
    towerMesh(
      buildings.filter((b) => !b.glass),
      concreteMaterial,
      (b) => new THREE.Color().setRGB(0.9 + b.tint * 0.07, 0.92 + b.tint * 0.06, 0.96 + b.tint * 0.03),
    ),
  );

  const cloudGeometry = new THREE.PlaneGeometry(1, 1);
  const cloudMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: false,
  });
  const rand = mulberry32(seed + 7);
  for (let i = 0; i < 18; i++) {
    const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial);
    const side = rand() < 0.5 ? -1 : 1;
    cloud.scale.set(180 + rand() * 260, 60 + rand() * 60, 1);
    cloud.position.set(-300 + rand() * 1000, 170 + rand() * 90, side * (300 + rand() * 600));
    cloud.lookAt(0, cloud.position.y, 0);
    group.add(cloud);
  }
  return group;
}

/** Gradient sky dome. Vertex colours carry the gradient, so no custom shader is needed. */
export function buildSky(): THREE.Mesh {
  const radius = 1400;
  const geometry = new THREE.SphereGeometry(radius, 32, 18);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const zenith = new THREE.Color(0x2c7fd8);
  const horizon = new THREE.Color(0xcfeaf9);
  const colors = new Float32Array(position.count * 3);
  const tint = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const height = position.getY(i) / radius;
    const t = Math.min(1, Math.max(0, (height - 0.02) * 2.2));
    tint.copy(horizon).lerp(zenith, Math.pow(t, 0.7));
    colors[i * 3] = tint.r;
    colors[i * 3 + 1] = tint.g;
    colors[i * 3 + 2] = tint.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const sky = new THREE.Mesh(geometry, material);
  sky.name = 'sky';
  sky.renderOrder = -1;
  return sky;
}
