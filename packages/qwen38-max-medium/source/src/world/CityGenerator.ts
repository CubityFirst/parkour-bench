import * as THREE from 'three';

/**
 * Sky dome, ground plane and the instanced background city that sells the
 * illusion of a huge metropolis below and around the playable route.
 */

export function makeSkyMesh(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(900, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      horizon: { value: new THREE.Color(0xeaf3f8) },
      zenith: { value: new THREE.Color(0x2e8fdc) },
      sunDir: { value: new THREE.Vector3(0.45, 0.55, 0.35).normalize() },
      sunColor: { value: new THREE.Color(0xfff3d8) }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 horizon;
      uniform vec3 zenith;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorld;
      void main() {
        vec3 dir = normalize(vWorld);
        float h = clamp(dir.y, -1.0, 1.0);
        vec3 col = mix(horizon, zenith, pow(clamp(h, 0.0, 1.0), 0.5));
        col = mix(col, horizon * 0.92, clamp(-h * 3.0, 0.0, 1.0));
        float sun = pow(clamp(dot(dir, sunDir), 0.0, 1.0), 220.0);
        float glow = pow(clamp(dot(dir, sunDir), 0.0, 1.0), 8.0) * 0.25;
        col += sunColor * (sun * 1.4 + glow);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

/** Deterministic RNG so the city looks the same every run. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CityResult {
  group: THREE.Group;
  dispose: () => void;
}

export function createCity(): CityResult {
  const group = new THREE.Group();
  const rand = mulberry32(1337);

  // ---- ground ----
  const groundGeo = new THREE.PlaneGeometry(2000, 2000);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xbcc7cf, roughness: 1 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = false;
  group.add(ground);

  // ---- building placement grid, skipping the playable corridor ----
  interface Slot {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
  }
  const slots: Slot[] = [];
  for (let gx = -6; gx <= 6; gx++) {
    for (let gz = -4; gz <= 9; gz++) {
      const x = gx * 58 + (rand() - 0.5) * 26;
      const z = gz * 58 - 70 + (rand() - 0.5) * 26;
      const inCorridor = Math.abs(x) < 48 && z > -50 && z < 410;
      if (inCorridor) continue;
      slots.push({
        x,
        z,
        w: 16 + rand() * 18,
        d: 16 + rand() * 18,
        h: 14 + Math.pow(rand(), 1.4) * 52
      });
    }
  }

  const matte = slots.filter((_, i) => i % 4 !== 0);
  const glassy = slots.filter((_, i) => i % 4 === 0);

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const matteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xb8d4e4, roughness: 0.2, metalness: 0.4, envMapIntensity: 1.0 });

  const matteMesh = new THREE.InstancedMesh(boxGeo, matteMat, matte.length);
  const glassMesh = new THREE.InstancedMesh(boxGeo, glassMat, glassy.length);
  const m = new THREE.Matrix4();
  const color = new THREE.Color();

  matte.forEach((s, i) => {
    m.makeScale(s.w, s.h, s.d);
    m.setPosition(s.x, s.h / 2, s.z);
    matteMesh.setMatrixAt(i, m);
    const shade = 0.82 + rand() * 0.18;
    color.setRGB(shade, shade + 0.01, shade + 0.02);
    matteMesh.setColorAt(i, color);
  });
  glassy.forEach((s, i) => {
    m.makeScale(s.w, s.h, s.d);
    m.setPosition(s.x, s.h / 2, s.z);
    glassMesh.setMatrixAt(i, m);
  });
  matteMesh.instanceMatrix.needsUpdate = true;
  glassMesh.instanceMatrix.needsUpdate = true;
  if (matteMesh.instanceColor) matteMesh.instanceColor.needsUpdate = true;
  group.add(matteMesh, glassMesh);

  // ---- orange rooftop structures + billboards for color accents ----
  const accentGeo = new THREE.BoxGeometry(1, 1, 1);
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xe8722a, roughness: 0.7 });
  const accents = new THREE.InstancedMesh(accentGeo, accentMat, 26);
  for (let i = 0; i < 26; i++) {
    const s = slots[Math.floor(rand() * slots.length)];
    if (!s) break;
    const w = 4 + rand() * 8;
    const h = 2 + rand() * 4;
    m.makeScale(w, h, w * 0.7);
    m.setPosition(s.x + (rand() - 0.5) * 6, s.h + h / 2, s.z + (rand() - 0.5) * 6);
    accents.setMatrixAt(i, m);
  }
  accents.instanceMatrix.needsUpdate = true;
  group.add(accents);

  const dispose = (): void => {
    groundGeo.dispose();
    groundMat.dispose();
    boxGeo.dispose();
    matteMat.dispose();
    glassMat.dispose();
    accentGeo.dispose();
    accentMat.dispose();
  };

  return { group, dispose };
}
