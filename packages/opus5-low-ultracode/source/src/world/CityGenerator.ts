import * as THREE from 'three';
import { MaterialLibrary, PALETTE } from './Materials';

/**
 * Deterministic background city.
 *
 * Nothing here is collidable — it exists purely to sell the "very high above a
 * very large city" fantasy. Everything is drawn with three InstancedMeshes
 * (light towers, glass towers, rooftop caps), so the entire skyline costs
 * three draw calls no matter how many buildings it contains.
 */

/** Small deterministic PRNG so the skyline is identical every run. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CityResult {
  group: THREE.Group;
  dispose(): void;
}

export function generateCity(mats: MaterialLibrary, bounds: THREE.Box3): CityResult {
  const group = new THREE.Group();
  const rand = mulberry32(0xc0ffee);

  const centerX = (bounds.min.x + bounds.max.x) / 2;
  const centerZ = (bounds.min.z + bounds.max.z) / 2;
  const routeHalfX = (bounds.max.x - bounds.min.x) / 2;

  interface Tower {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    glass: boolean;
  }
  const towers: Tower[] = [];

  // --- Ring 1: near buildings flanking the route (clear corridor kept) ---
  const CORRIDOR = 30;
  for (let i = 0; i < 90; i++) {
    const t = rand();
    const x = centerX + (t * 2 - 1) * (routeHalfX + 150);
    const side = rand() < 0.5 ? -1 : 1;
    const z = centerZ + side * (CORRIDOR + rand() * 150);
    const w = 16 + rand() * 30;
    const d = 16 + rand() * 30;
    const h = 24 + rand() * 46;
    towers.push({ x, z, w, d, h, glass: rand() < 0.34 });
  }

  // --- Ring 2: mid distance ---
  for (let i = 0; i < 150; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 240 + rand() * 330;
    const x = centerX + Math.cos(ang) * r * 1.5;
    const z = centerZ + Math.sin(ang) * r;
    const w = 22 + rand() * 42;
    const d = 22 + rand() * 42;
    const h = 40 + rand() * 90;
    towers.push({ x, z, w, d, h, glass: rand() < 0.45 });
  }

  // --- Ring 3: far skyline, taller and hazier ---
  for (let i = 0; i < 130; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 620 + rand() * 420;
    const x = centerX + Math.cos(ang) * r * 1.4;
    const z = centerZ + Math.sin(ang) * r;
    const w = 32 + rand() * 60;
    const d = 32 + rand() * 60;
    const h = 70 + rand() * 170;
    towers.push({ x, z, w, d, h, glass: rand() < 0.5 });
  }

  const geo = new THREE.BoxGeometry(1, 1, 1);
  const light = towers.filter((t) => !t.glass);
  const glass = towers.filter((t) => t.glass);

  const lightMesh = new THREE.InstancedMesh(geo, mats.facadeLight, light.length);
  const glassMesh = new THREE.InstancedMesh(geo, mats.facadeDark, glass.length);
  lightMesh.castShadow = false;
  lightMesh.receiveShadow = false;
  glassMesh.castShadow = false;
  glassMesh.receiveShadow = false;

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();

  const fill = (mesh: THREE.InstancedMesh, list: Tower[]) => {
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      // Ground level sits far below the rooftops; buildings rise from y = -60.
      pos.set(t.x, -60 + t.h / 2, t.z);
      scl.set(t.w, t.h, t.d);
      m.compose(pos, q, scl);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = true;
    mesh.computeBoundingSphere();
  };
  fill(lightMesh, light);
  fill(glassMesh, glass);
  group.add(lightMesh, glassMesh);

  // --- Rooftop caps: a thin dark slab on top of every near/mid tower ---
  const capList = towers.filter((t) => t.h < 110);
  const capMat = new THREE.MeshStandardMaterial({
    color: PALETTE.concrete,
    roughness: 0.95,
  });
  const capMesh = new THREE.InstancedMesh(geo, capMat, capList.length);
  capMesh.castShadow = false;
  capMesh.receiveShadow = false;
  for (let i = 0; i < capList.length; i++) {
    const t = capList[i];
    pos.set(t.x, -60 + t.h + 0.4, t.z);
    scl.set(t.w + 1.2, 0.8, t.d + 1.2);
    m.compose(pos, q, scl);
    capMesh.setMatrixAt(i, m);
  }
  capMesh.instanceMatrix.needsUpdate = true;
  capMesh.computeBoundingSphere();
  group.add(capMesh);

  // --- A ground haze plane far below, so gaps read as "very high up" ---
  const groundGeo = new THREE.PlaneGeometry(6000, 6000);
  const groundMat = new THREE.MeshBasicMaterial({
    color: PALETTE.haze,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(centerX, -62, centerZ);
  group.add(ground);

  return {
    group,
    dispose() {
      geo.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      capMat.dispose();
      lightMesh.dispose();
      glassMesh.dispose();
      capMesh.dispose();
    },
  };
}

/**
 * Procedural sky: a large inverted sphere with a vertical gradient shader.
 * Cheaper and far more controllable than a cube map, and it costs no assets.
 */
export function createSky(): { mesh: THREE.Mesh; dispose(): void } {
  const geo = new THREE.SphereGeometry(900, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2f86c9) },
      midColor: { value: new THREE.Color(0x8ec8ea) },
      bottomColor: { value: new THREE.Color(0xe6f1f8) },
      sunDirection: { value: new THREE.Vector3(-0.52, 0.6, -0.46).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz - cameraPosition);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDirection;
      varying vec3 vWorldDir;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(bottomColor, midColor, smoothstep(0.42, 0.60, h));
        col = mix(col, topColor, smoothstep(0.58, 0.95, h));
        // Broad sun bloom near the light direction.
        float sun = max(dot(d, normalize(sunDirection)), 0.0);
        col += vec3(1.0, 0.95, 0.85) * pow(sun, 24.0) * 0.55;
        col += vec3(1.0, 0.97, 0.9) * pow(sun, 3.0) * 0.10;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
