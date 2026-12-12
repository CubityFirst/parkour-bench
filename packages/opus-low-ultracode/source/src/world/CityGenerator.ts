import * as THREE from 'three';
import { MAT } from './Materials';

/** Deterministic PRNG so the skyline is identical every run. */
function rng(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/**
 * Background skyline: hundreds of towers drawn with a handful of InstancedMeshes
 * (one per material), plus sky dome and haze ground. No collision.
 */
export function generateCity(scene: THREE.Scene): void {
  const rand = rng(1337);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  // Shift so scaling grows the box upward from its base.
  unit.translate(0, 0.5, 0);

  type T = { x: number; z: number; w: number; d: number; h: number };
  const glass: T[] = [], facade: T[] = [], white: T[] = [];
  const base = -110;
  for (let gx = -560; gx <= 560; gx += 34) {
    for (let gz = -900; gz <= 360; gz += 34) {
      // Leave the playable corridor clear.
      if (Math.abs(gx) < 40 && gz > -380 && gz < 60) continue;
      if (rand() < 0.18) continue;
      const x = gx + (rand() - 0.5) * 12, z = gz + (rand() - 0.5) * 12;
      const dist = Math.hypot(x, z + 150);
      const w = 12 + rand() * 16, d = 12 + rand() * 16;
      // Taller towers further away → layered skyline.
      let top = -30 + rand() * 40 + Math.min(1, dist / 500) * rand() * 170;
      if (rand() < 0.06) top += 80;
      const t = { x, z, w, d, h: top - base };
      const r = rand();
      if (top > 40 || r < 0.3) glass.push(t); else if (r < 0.8) facade.push(t); else white.push(t);
    }
  }

  const dummy = new THREE.Object3D();
  const make = (list: T[], mat: THREE.Material) => {
    const im = new THREE.InstancedMesh(unit, mat, list.length);
    list.forEach((t, i) => {
      dummy.position.set(t.x, base, t.z);
      dummy.scale.set(t.w, t.h, t.d);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.receiveShadow = false; im.castShadow = false;
    scene.add(im);
  };
  // Instanced towers use scaled UVs; set larger repeat via cloned materials.
  const gMat = MAT.glass.clone(); gMat.map = MAT.glass.map!.clone(); gMat.map.repeat.set(3, 12); gMat.map.needsUpdate = true;
  const fMat = MAT.facade.clone(); fMat.map = MAT.facade.map!.clone(); fMat.map.repeat.set(4, 16); fMat.map.needsUpdate = true;
  make(glass, gMat);
  make(facade, fMat);
  make(white, MAT.white);

  // Rooftop clutter on a subset of towers (tiny boxes) for silhouette detail.
  const clutter: T[] = [];
  for (const t of [...facade, ...white]) {
    if (rand() < 0.5) continue;
    const n = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) clutter.push({ x: t.x + (rand() - 0.5) * t.w * 0.6, z: t.z + (rand() - 0.5) * t.d * 0.6, w: 2 + rand() * 4, d: 2 + rand() * 4, h: 1 + rand() * 3 });
  }
  const cl = new THREE.InstancedMesh(unit, MAT.concrete, clutter.length);
  const tops = new Map<T, number>();
  let ci = 0;
  for (const t of [...facade, ...white]) tops.set(t, base + t.h);
  // place clutter at its parent's top: recompute by nearest parent
  const parents = [...facade, ...white];
  for (const c of clutter) {
    let best = parents[0], bd = Infinity;
    for (const p of parents) { const dd = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (dd < bd) { bd = dd; best = p; } }
    dummy.position.set(c.x, tops.get(best)!, c.z);
    dummy.scale.set(c.w, c.h, c.d);
    dummy.updateMatrix();
    cl.setMatrixAt(ci++, dummy.matrix);
  }
  scene.add(cl);

  // Haze ground far below.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshLambertMaterial({ color: 0xb9c6d2 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = base;
  scene.add(ground);

  // Sky dome with vertical gradient + sun glow.
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { sunDir: { value: new THREE.Vector3(0.45, 0.6, 0.35).normalize() } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `
      uniform vec3 sunDir; varying vec3 vDir;
      void main(){
        float h = clamp(vDir.y, -0.2, 1.0);
        vec3 horizon = vec3(0.86, 0.93, 0.98);
        vec3 zenith = vec3(0.16, 0.45, 0.85);
        vec3 col = mix(horizon, zenith, pow(max(h,0.0), 0.55));
        float s = max(dot(normalize(vDir), sunDir), 0.0);
        col += vec3(1.0, 0.95, 0.85) * (pow(s, 400.0) * 2.0 + pow(s, 12.0) * 0.18);
        // soft cloud bands
        float c = sin(vDir.x * 9.0 + vDir.z * 4.0) * sin(vDir.z * 7.0 - vDir.x * 3.0);
        col = mix(col, vec3(1.0), smoothstep(0.55, 0.95, c) * smoothstep(0.02, 0.18, h) * (1.0 - smoothstep(0.3, 0.6, h)) * 0.55);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), skyMat);
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);
  scene.userData.sky = sky;
}
