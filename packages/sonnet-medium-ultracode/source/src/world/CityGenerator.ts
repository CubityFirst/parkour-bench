import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { RoofRect } from './LevelData';
import { createCloudTexture, MaterialSet } from './Materials';

/** Direction *towards* the sun (shared by sky, lights and the view-model lights). */
export const SUN_DIR = new THREE.Vector3(0.52, 0.66, 0.54).normalize();
export const HORIZON_COLOR = new THREE.Color('#d3e8f7');

function rng32(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ sky

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // always at the far plane
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uHorizon;
uniform vec3 uMid;
uniform vec3 uZenith;
uniform sampler2D uClouds;
uniform float uTime;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
  sky = mix(sky, uZenith, smoothstep(0.18, 0.95, h));
  if (d.y < 0.0) sky = mix(uHorizon, uHorizon * 0.92, clamp(-d.y * 3.0, 0.0, 1.0));

  // soft clouds projected on a plane above the viewer
  vec2 uv = d.xz / (abs(d.y) + 0.22) * 0.55 + vec2(uTime * 0.004, uTime * 0.0015);
  float c1 = texture2D(uClouds, uv).r;
  float c2 = texture2D(uClouds, uv * 2.3 + 0.37).r;
  float cloud = smoothstep(0.50, 0.78, c1 * 0.75 + c2 * 0.35);
  cloud *= smoothstep(0.02, 0.22, d.y);
  vec3 cloudColor = mix(vec3(0.86, 0.92, 1.0), vec3(1.0), smoothstep(0.55, 0.9, c1));
  sky = mix(sky, cloudColor, cloud * 0.92);

  float s = max(dot(d, uSun), 0.0);
  sky += vec3(1.0, 0.93, 0.78) * (pow(s, 900.0) * 6.0 + pow(s, 24.0) * 0.28 + pow(s, 4.0) * 0.08);

  gl_FragColor = vec4(sky, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface Sky {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  update(camera: THREE.Camera, time: number): void;
  dispose(): void;
}

export function createSky(): Sky {
  const clouds = createCloudTexture(256);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: SUN_DIR.clone() },
      uHorizon: { value: HORIZON_COLOR.clone() },
      uMid: { value: new THREE.Color('#78b6ea') },
      uZenith: { value: new THREE.Color('#1c63cf') },
      uClouds: { value: clouds },
      uTime: { value: 0 },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const geo = new THREE.SphereGeometry(500, 32, 16);
  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return {
    mesh, material,
    update(camera, time) {
      mesh.position.copy(camera.position);
      material.uniforms.uTime.value = time;
    },
    dispose() { geo.dispose(); material.dispose(); clouds.dispose(); },
  };
}

/** A tiny scene containing only the sky; rendered once into a PMREM environment map. */
export function createEnvironmentScene(sky: Sky): THREE.Scene {
  const scene = new THREE.Scene();
  const m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), sky.material);
  scene.add(m);
  return scene;
}

// ------------------------------------------------------------------ ground (streets far below)

function streetTexture(period: number, aniso: number): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#dde2e7'; g.fillRect(0, 0, S, S); // blocks
  const street = S * (18 / period);
  g.fillStyle = '#8f969e';
  g.fillRect(S - street / 2, 0, street, S); g.fillRect(0, 0, street / 2, S);
  g.fillRect(0, S - street / 2, S, street); g.fillRect(0, 0, S, street / 2);
  g.fillStyle = '#e9ecef';
  for (let i = 0; i < S; i += 40) { g.fillRect(S - 2, i, 4, 18); g.fillRect(0, i, 2, 18); g.fillRect(i, S - 2, 18, 4); g.fillRect(i, 0, 18, 2); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

// ------------------------------------------------------------------ city

const PERIOD = 96;
const BUCKETS = [18, 26, 36, 50, 70, 95, 125, 160];
const FOOTPRINT = 48;

function towerGeometry(height: number, tile: [number, number]): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(FOOTPRINT, height, FOOTPRINT);
  g.translate(0, height / 2, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nor = g.attributes.normal as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    if (ny > 0.5) uv.setXY(i, 0.5, 0.97); // roofs sample the plain slab band of the facade tile
    else if (nx > 0.5) uv.setXY(i, z / tile[0], y / tile[1]);
    else uv.setXY(i, x / tile[0], y / tile[1]);
  }
  return g;
}

export interface City {
  group: THREE.Group;
  dispose(): void;
}

function rectDistance(x: number, z: number, r: RoofRect): number {
  const dx = Math.max(r.x0 - x, 0, x - r.x1);
  const dz = Math.max(r.z0 - z, 0, z - r.z1);
  return Math.hypot(dx, dz);
}

export function createCity(roofs: RoofRect[], mats: MaterialSet, aniso: number): City {
  const group = new THREE.Group();
  group.name = 'city';
  const disposables: Array<{ dispose(): void }> = [];
  const rng = rng32(4242);

  // street level
  const streetTex = streetTexture(PERIOD, aniso);
  const groundGeo = new THREE.PlaneGeometry(6000, 6000);
  streetTex.repeat.set(6000 / PERIOD, 6000 / PERIOD);
  streetTex.offset.set(0.25, 0.25); // block centres land on multiples of PERIOD
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: streetTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = false;
  group.add(ground);
  disposables.push(streetTex, groundGeo, ground.material as THREE.Material);

  // building templates: [bucket][0 = facade, 1 = glass]
  const whiteMat = new THREE.MeshStandardMaterial({ map: mats.facadeWhite, roughness: 0.65, metalness: 0.05 });
  const glassMat = new THREE.MeshStandardMaterial({ map: mats.facadeGlass, roughness: 0.1, metalness: 0.75, envMapIntensity: 1.3 });
  disposables.push(whiteMat, glassMat);
  const geos = BUCKETS.map(h => towerGeometry(h, [4, 3.6]));
  disposables.push(...geos);

  interface Inst { m: THREE.Matrix4; c: THREE.Color }
  const lists: Inst[][][] = BUCKETS.map(() => [[], []]);
  const clutter: THREE.Matrix4[] = [];
  const towers: { x: number; y: number; z: number }[] = [];

  const X0 = -900, X1 = 900, Z0 = -1250, Z1 = 800;
  const tmpPos = new THREE.Vector3(), tmpScale = new THREE.Vector3(), tmpQuat = new THREE.Quaternion();
  for (let cx = Math.ceil(X0 / PERIOD) * PERIOD; cx < X1; cx += PERIOD) {
    for (let cz = Math.ceil(Z0 / PERIOD) * PERIOD; cz < Z1; cz += PERIOD) {
      const sx = 0.8 + rng() * 0.4, sz = 0.8 + rng() * 0.4;
      const halfX = FOOTPRINT * sx / 2, halfZ = FOOTPRINT * sz / 2;
      const jx = (rng() - 0.5) * 14, jz = (rng() - 0.5) * 14;
      const px = cx + jx, pz = cz + jz;
      // nearest playable roof (rect distance of the building footprint)
      let dist = Infinity;
      for (const r of roofs) {
        const dx = Math.max(r.x0 - (px + halfX), 0, (px - halfX) - r.x1);
        const dz = Math.max(r.z0 - (pz + halfZ), 0, (pz - halfZ) - r.z1);
        dist = Math.min(dist, Math.hypot(dx, dz));
      }
      if (dist < 9) continue; // never overlap the playable level
      const centerDist = Math.min(...roofs.map(r => rectDistance(px, pz, r)));
      let h: number;
      const r1 = rng();
      if (centerDist < 55) h = 14 + r1 * 17; // below the rooftops: gives the "looking down on the city" view
      else if (centerDist < 150) h = 18 + r1 * r1 * 70;
      else h = 26 + Math.pow(r1, 1.6) * 140;
      let bi = 0;
      for (let i = 0; i < BUCKETS.length; i++) if (BUCKETS[i] <= h * 1.08) bi = i;
      const H = BUCKETS[bi];
      const glassy = H >= 50 ? rng() < 0.55 : rng() < 0.18;
      const col = new THREE.Color();
      if (glassy) col.setRGB(0.82 + rng() * 0.18, 0.9 + rng() * 0.1, 1.0);
      else { const v = 0.9 + rng() * 0.1; col.setRGB(v, v, v + 0.01); }
      tmpPos.set(px, 0, pz); tmpScale.set(sx, 1, sz);
      lists[bi][glassy ? 1 : 0].push({ m: new THREE.Matrix4().compose(tmpPos, tmpQuat.identity(), tmpScale), c: col });

      // roof clutter
      const n = 2 + Math.floor(rng() * 3);
      for (let k = 0; k < n; k++) {
        const w = 2 + rng() * 5, d = 2 + rng() * 5, hh = 1 + rng() * 2.2;
        tmpPos.set(px + (rng() - 0.5) * halfX * 1.1, H + hh / 2, pz + (rng() - 0.5) * halfZ * 1.1);
        tmpScale.set(w, hh, d);
        clutter.push(new THREE.Matrix4().compose(tmpPos, tmpQuat.identity(), tmpScale));
      }
      if (H >= 50 && centerDist > 40 && rng() < 0.14) towers.push({ x: px, y: H, z: pz });
    }
  }

  for (let bi = 0; bi < BUCKETS.length; bi++) {
    for (let k = 0; k < 2; k++) {
      const list = lists[bi][k];
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(geos[bi], k ? glassMat : whiteMat, list.length);
      list.forEach((inst, i) => { im.setMatrixAt(i, inst.m); im.setColorAt(i, inst.c); });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      im.matrixAutoUpdate = false;
      group.add(im);
      disposables.push(im);
    }
  }

  if (clutter.length) {
    const cg = new THREE.BoxGeometry(1, 1, 1);
    const cm = new THREE.MeshStandardMaterial({ color: '#e7eaee', roughness: 0.85 });
    const im = new THREE.InstancedMesh(cg, cm, clutter.length);
    clutter.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
    disposables.push(cg, cm, im);
  }

  // red radio masts on a few tall buildings: a distant "this way" accent
  if (towers.length) {
    const parts: THREE.BufferGeometry[] = [];
    for (const t of towers) {
      const mast = new THREE.BoxGeometry(1.0, 34, 1.0); mast.translate(t.x, t.y + 17, t.z);
      parts.push(mast);
      for (let y = 6; y < 32; y += 7) {
        const bar = new THREE.BoxGeometry(5.5 - y * 0.12, 0.4, 0.4); bar.translate(t.x, t.y + y, t.z);
        parts.push(bar);
      }
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach(p => p.dispose());
    if (merged) {
      const m = new THREE.MeshStandardMaterial({ color: '#e0222b', roughness: 0.6, emissive: '#3a0306' });
      group.add(new THREE.Mesh(merged, m));
      disposables.push(merged, m);
    }
  }

  return {
    group,
    dispose() { disposables.forEach(d => d.dispose()); },
  };
}
