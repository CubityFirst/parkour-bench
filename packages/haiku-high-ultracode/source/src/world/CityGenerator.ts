import * as THREE from 'three';

/** Small deterministic PRNG so the skyline is identical on every load. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSky(): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(900, 32, 16);
  const position = geometry.attributes.position;
  const zenith = new THREE.Color(0x2f7fd6);
  const horizon = new THREE.Color(0xd9eefb);
  const color = new THREE.Color();
  const colors: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const t = THREE.MathUtils.clamp((position.getY(i) / 900) * 1.4, 0, 1);
    color.copy(horizon).lerp(zenith, Math.pow(t, 0.6));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  return new THREE.Mesh(geometry, material);
}

/**
 * Background city outside the playable corridor. Glass and white towers are drawn as one
 * instanced mesh, so the whole skyline costs a single draw call.
 */
export function buildCity(scene: THREE.Scene): void {
  scene.add(buildSky());

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(3000, 3000),
    new THREE.MeshStandardMaterial({ color: 0x9aa5b1, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -40;
  scene.add(ground);

  const rng = mulberry32(20261212);
  type Tower = { x: number; z: number; w: number; d: number; h: number; glass: boolean };
  const towers: Tower[] = [];
  while (towers.length < 380) {
    const x = (rng() * 2 - 1) * 340;
    const z = 90 - rng() * 460;
    // Keep the playable corridor and its surroundings clear.
    if (Math.abs(x) < 34 && z > -215 && z < 40) continue;
    towers.push({
      x,
      z,
      w: 14 + rng() * 26,
      d: 14 + rng() * 26,
      h: 30 + Math.pow(rng(), 1.8) * 170,
      glass: rng() > 0.35,
    });
  }

  // Base at y = 0 so each instance can be placed on the ground plane by its position.
  const unit = new THREE.BoxGeometry(1, 1, 1);
  unit.translate(0, 0.5, 0);
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.2 });
  const mesh = new THREE.InstancedMesh(unit, material, towers.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const glassColor = new THREE.Color(0x7fb6dc);
  const whiteColor = new THREE.Color(0xe9eef3);
  towers.forEach((t, i) => {
    position.set(t.x, -40, t.z);
    scale.set(t.w, t.h, t.d);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, t.glass ? glassColor : whiteColor);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);
}
