import * as THREE from "three";

/**
 * Background city: instanced concrete blocks, glass office towers with a
 * procedural window texture, rooftop accents and a distant street level.
 * Purely visual (no colliders) — the playable level floats above it.
 */

/** Deterministic RNG so the skyline is stable across runs. */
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

function makeWindowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#a9cfe3";
  g.fillRect(0, 0, size, size);
  // window grid
  g.strokeStyle = "rgba(255,255,255,0.85)";
  g.lineWidth = 2;
  const cell = 32;
  for (let i = 0; i <= size; i += cell) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, size);
    g.stroke();
  }
  // horizontal mullions heavier every 2 cells
  g.strokeStyle = "rgba(120,160,185,0.9)";
  g.lineWidth = 3;
  for (let j = 0; j <= size; j += cell) {
    g.beginPath();
    g.moveTo(0, j);
    g.lineTo(size, j);
    g.stroke();
  }
  // occasional lit windows
  const rng = mulberry32(1234);
  for (let k = 0; k < 90; k++) {
    const x = Math.floor(rng() * 8) * cell + 4;
    const y = Math.floor(rng() * 8) * cell + 4;
    g.fillStyle = rng() < 0.5 ? "rgba(255,244,214,0.9)" : "rgba(255,255,255,0.75)";
    g.fillRect(x, y, cell - 8, cell - 8);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export interface City {
  group: THREE.Group;
}

export function buildCity(): City {
  const group = new THREE.Group();
  const rng = mulberry32(20261213);

  // --- street level --------------------------------------------------------
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 6000),
    new THREE.MeshLambertMaterial({ color: 0x9fb2bd }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -34.2;
  ground.receiveShadow = true;
  group.add(ground);

  // --- buildings ------------------------------------------------------------
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const concrete = new THREE.InstancedMesh(
    unit,
    new THREE.MeshLambertMaterial({ color: 0xffffff }),
    900,
  );
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: makeWindowTexture(),
    roughness: 0.18,
    metalness: 0.9,
  });
  const glass = new THREE.InstancedMesh(unit, glassMat, 420);
  const roofRed = new THREE.InstancedMesh(
    unit,
    new THREE.MeshLambertMaterial({ color: 0xd21f2b }),
    160,
  );

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const c = new THREE.Vector3();
  const col = new THREE.Color();

  let ci = 0;
  let gi = 0;
  let ri = 0;
  const maxC = 900;
  const maxG = 420;
  const maxR = 160;

  // Play route exclusion box: don't let fake buildings collide visually.
  const inPlay = (x: number, z: number): boolean => x > -60 && x < 380 && z > -50 && z < 55;

  const place = (x: number, z: number, y0: number, hgt: number, w: number, d: number, tint: number) => {
    if (ci >= maxC && gi >= maxG) return;
    const isGlass = hgt > 55;
    if (isGlass) {
      if (gi >= maxG) return;
      glass.setMatrixAt(gi, m4.compose(
        c.set(x, y0 + hgt / 2, z), q, s.set(w, hgt, d),
      ));
      glass.setColorAt(gi, col.setRGB(tint, tint, tint + 0.06));
      gi++;
      if (rng() < 0.45 && ri < maxR) {
        roofRed.setMatrixAt(ri, m4.compose(
          c.set(x, y0 + hgt + 0.25, z), q, s.set(w * 0.35, 0.5, d * 0.35),
        ));
        ri++;
      }
    } else {
      if (ci >= maxC) return;
      concrete.setMatrixAt(ci, m4.compose(
        c.set(x, y0 + hgt / 2, z), q, s.set(w, hgt, d),
      ));
      concrete.setColorAt(ci, col.setRGB(tint, tint, tint * 0.985 + 0.012));
      ci++;
      if (rng() < 0.3 && ri < maxR) {
        roofRed.setMatrixAt(ri, m4.compose(
          c.set(x + (rng() - 0.5) * w * 0.5, y0 + hgt + 0.2, z + (rng() - 0.5) * d * 0.5),
          q, s.set(1.4, 0.4, 1.4),
        ));
        ri++;
      }
    }
  };

  // Dense ring around the route + scattered far towers.
  for (let x = -480; x <= 800; x += 26) {
    for (let z = -500; z <= 420; z += 22) {
      const jx = (rng() - 0.5) * 14;
      const jz = (rng() - 0.5) * 10;
      const px = x + jx;
      const pz = z + jz;
      if (inPlay(px, pz)) continue;
      const near = Math.abs(px - 150) < 260 && Math.abs(pz) < 170;
      const w = 10 + rng() * (near ? 22 : 46);
      const d = 10 + rng() * (near ? 22 : 46);
      const r = rng();
      const hgt = near
        ? 14 + rng() * 40 + (r < 0.25 ? rng() * 60 : 0)
        : r < 0.3
          ? 50 + rng() * 90
          : 16 + rng() * 42;
      const tint = 0.78 + rng() * 0.22;
      place(px, pz, -34, hgt, w, d, tint);
    }
  }

  concrete.instanceMatrix.needsUpdate = true;
  glass.instanceMatrix.needsUpdate = true;
  roofRed.instanceMatrix.needsUpdate = true;
  if (concrete.instanceColor) concrete.instanceColor.needsUpdate = true;
  if (glass.instanceColor) glass.instanceColor.needsUpdate = true;

  group.add(concrete, glass, roofRed);

  return { group };
}
