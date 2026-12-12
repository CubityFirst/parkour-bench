import * as THREE from "three";

/**
 * Builds a dense but cheap background skyline around the playable zone.
 * Buildings are visual-only (no collision) and placed outside a safe radius.
 * All buildings share a tiny palette of materials and textures for performance.
 */

export interface CityOptions {
  center: THREE.Vector3;
  innerRadius: number;
  outerRadius: number;
  count: number;
}

function mulberry32(a: number) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function makeWindowTexture(base: string, winCool: string, winWarm: string): THREE.CanvasTexture {
  // One 128x128 tile; buildings will set repeat based on their size.
  const w = 128, h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const cellW = 16, cellH = 16;
  for (let y = 0; y < h; y += cellH) {
    for (let x = 0; x < w; x += cellW) {
      const lit = Math.random() < 0.08;
      ctx.fillStyle = lit ? winWarm : winCool;
      ctx.fillRect(x + 3, y + 3, cellW - 6, cellH - 6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipMapLinearFilter;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCity(scene: THREE.Scene, opts: CityOptions): void {
  const { center, innerRadius, outerRadius, count } = opts;
  const rng = mulberry32(902501);

  // Three facade variants (shared textures, shared materials).
  const glassTex = makeWindowTexture("#8caacf", "#5e84a8", "#f1e4b4");
  const whiteTex = makeWindowTexture("#e8ecf1", "#c4ccd4", "#f8edc9");
  const concreteTex = makeWindowTexture("#aeb4bb", "#8f95a0", "#e2d6a8");

  const glassMat = new THREE.MeshLambertMaterial({ map: glassTex, color: 0xf5faff });
  const whiteMat = new THREE.MeshLambertMaterial({ map: whiteTex, color: 0xffffff });
  const concreteMat = new THREE.MeshLambertMaterial({ map: concreteTex, color: 0xf3f4f6 });
  const roofDarkMat = new THREE.MeshLambertMaterial({ color: 0x5c626a });
  const roofWhiteMat = new THREE.MeshLambertMaterial({ color: 0xe6ebf2 });
  const accentRedMat = new THREE.MeshLambertMaterial({ color: 0xea1c23 });
  const accentOrangeMat = new THREE.MeshLambertMaterial({ color: 0xf2843a });

  const geom = new THREE.BoxGeometry(1, 1, 1);

  for (let i = 0; i < count; i++) {
    const r = innerRadius + Math.pow(rng(), 0.55) * (outerRadius - innerRadius);
    const a = rng() * Math.PI * 2;
    const x = center.x + Math.cos(a) * r;
    const z = center.z + Math.sin(a) * r;

    const baseH = 22 + rng() * 60 + Math.max(0, r - innerRadius) * 0.08;
    const w = 11 + rng() * 22;
    const d = 11 + rng() * 22;

    const matChoice = rng();
    const mat = matChoice < 0.55 ? glassMat : (matChoice < 0.85 ? whiteMat : concreteMat);

    // Body
    const body = new THREE.Mesh(geom, mat);
    body.position.set(x, baseH / 2 - 10, z);
    body.scale.set(w, baseH, d);
    body.castShadow = false;
    body.receiveShadow = false;
    scene.add(body);

    // Rooftop cap
    const cap = new THREE.Mesh(geom, rng() < 0.6 ? roofWhiteMat : roofDarkMat);
    cap.position.set(x, baseH - 10 + 0.3, z);
    cap.scale.set(w * 0.96, 0.6, d * 0.96);
    scene.add(cap);

    // Occasional red accent on top
    if (rng() < 0.25) {
      const acc = new THREE.Mesh(geom, accentRedMat);
      const ax = 2 + rng() * 2, ay = 1.5 + rng() * 1.5, az = 2 + rng() * 2;
      acc.position.set(x + (rng() - 0.5) * (w * 0.5), baseH - 10 + ay / 2, z + (rng() - 0.5) * (d * 0.5));
      acc.scale.set(ax, ay, az);
      scene.add(acc);
    }

    // Antenna
    if (rng() < 0.35) {
      const h = 6 + rng() * 10;
      const antMat = rng() < 0.4 ? accentRedMat : roofDarkMat;
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, h, 6), antMat);
      ant.position.set(x, baseH - 10 + h / 2, z);
      scene.add(ant);
    }

    // Side billboard
    if (rng() < 0.14) {
      const bw = 6 + rng() * 6;
      const bh = 2 + rng() * 2;
      const bmMat = rng() < 0.5 ? accentOrangeMat : accentRedMat;
      const billboard = new THREE.Mesh(geom, bmMat);
      const face = Math.floor(rng() * 4);
      if (face === 0) { billboard.position.set(x + w / 2 + 0.11, baseH / 2 - 10, z + (rng() - 0.5) * (d - 2)); billboard.rotation.y = Math.PI / 2; }
      else if (face === 1) { billboard.position.set(x - w / 2 - 0.11, baseH / 2 - 10, z + (rng() - 0.5) * (d - 2)); billboard.rotation.y = Math.PI / 2; }
      else if (face === 2) { billboard.position.set(x + (rng() - 0.5) * (w - 2), baseH / 2 - 10, z + d / 2 + 0.11); }
      else { billboard.position.set(x + (rng() - 0.5) * (w - 2), baseH / 2 - 10, z - d / 2 - 0.11); }
      billboard.scale.set(bw, bh, 0.2);
      scene.add(billboard);
    }
  }

  // Ground plane far below
  const groundMat = new THREE.MeshLambertMaterial({ color: 0xaab4bf });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(outerRadius * 2.5, outerRadius * 2.5, 1, 1), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -22;
  scene.add(ground);
}
