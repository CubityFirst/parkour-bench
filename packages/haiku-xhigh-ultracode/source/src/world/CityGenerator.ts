import * as THREE from 'three';

/** Deterministic pseudo-random generator so the skyline is identical on every load. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SKY_TOP = new THREE.Color(0x4f9fe0);
const SKY_HORIZON = new THREE.Color(0xcfe7f7);
export const FOG_COLOR = new THREE.Color(0xcfe7f7);

/**
 * Sky dome: vertical gradient from deep blue to a pale horizon that matches the fog,
 * so distant buildings dissolve into atmospheric haze.
 */
export function createSky(scene: THREE.Scene): void {
  const geo = new THREE.SphereGeometry(900, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: SKY_TOP },
      horizonColor: { value: SKY_HORIZON },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        float t = pow(h, 0.55);
        vec3 c = mix(horizonColor, topColor, t);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.name = 'sky';
  scene.add(dome);
}

/** A few white cloud banks high above the route, as one instanced mesh. */
export function createClouds(scene: THREE.Scene): void {
  const rand = seeded(20471);
  const puff = new THREE.SphereGeometry(1, 10, 8);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true, transparent: true, opacity: 0.92 });
  const count = 60;
  const mesh = new THREE.InstancedMesh(puff, mat, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 260 + rand() * 380;
    p.set(Math.cos(angle) * dist, 120 + rand() * 90, -120 + Math.sin(angle) * dist);
    const w = 18 + rand() * 30;
    s.set(w, w * (0.22 + rand() * 0.1), w * (0.7 + rand() * 0.4));
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.name = 'clouds';
  scene.add(mesh);
}

/**
 * Distant skyline outside the playable area. Instanced boxes keep the draw-call
 * count low; a tall glass tower group sits in front of the route for depth.
 */
export function createCity(scene: THREE.Scene): void {
  const rand = seeded(918273);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0); // base at y = 0 so scale.y is the height

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe9eef3, roughness: 0.9, metalness: 0 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7fb4d4, roughness: 0.15, metalness: 0.35 });
  const grayMat = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.85, metalness: 0.02 });

  const total = 520;
  const placements: Array<{ x: number; z: number; w: number; d: number; h: number; kind: number }> = [];

  for (let i = 0; i < total; i++) {
    // Keep a clear corridor above the route so the skyline reads as far away.
    let x = 0;
    let z = 0;
    let tries = 0;
    do {
      x = (rand() * 2 - 1) * 520;
      z = 60 - rand() * 760;
      tries++;
    } while (Math.abs(x) < 70 && z > -260 && z < 60 && tries < 6);
    const dist = Math.hypot(x, z * 0.7);
    const tall = rand() < 0.3 ? 1.6 : 1;
    const h = (30 + rand() * 90) * tall * (dist > 300 ? 1.25 : 1);
    placements.push({
      x,
      z,
      w: 10 + rand() * 22,
      d: 10 + rand() * 22,
      h,
      kind: rand() < 0.45 ? 0 : rand() < 0.6 ? 1 : 2,
    });
  }

  const buckets: THREE.MeshStandardMaterial[] = [whiteMat, glassMat, grayMat];
  for (let k = 0; k < buckets.length; k++) {
    const list = placements.filter((p) => p.kind === k);
    const mesh = new THREE.InstancedMesh(geo, buckets[k], Math.max(1, list.length));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    list.forEach((b, i) => {
      p.set(b.x, -70, b.z);
      s.set(b.w, b.h + 70, b.d);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.name = `city-${k}`;
    scene.add(mesh);
  }
}
