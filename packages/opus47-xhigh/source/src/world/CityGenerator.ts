import * as THREE from 'three';

// Pseudo-random with stable seed so background skyline is identical each run.
function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildBackgroundCity(scene: THREE.Scene): void {
  const rand = mulberry32(1337);

  // Buildings far outside the playable rooftops. Each is a tall cube with
  // either a white-concrete or a blue-glass material.
  const matWhite = new THREE.MeshStandardMaterial({
    color: 0xeef1f4,
    roughness: 0.75,
    metalness: 0.02,
  });
  const matGlass = new THREE.MeshStandardMaterial({
    color: 0x8fb6d3,
    roughness: 0.22,
    metalness: 0.4,
    envMapIntensity: 0.6,
  });
  const matDark = new THREE.MeshStandardMaterial({
    color: 0xb9c3cb,
    roughness: 0.6,
    metalness: 0.1,
  });

  // Row buildings around the perimeter of the playable area.
  const makeBox = (x: number, z: number, w: number, d: number, h: number, mat: THREE.Material) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, h / 2, z);
    m.castShadow = false;
    m.receiveShadow = false;
    scene.add(m);
  };

  const skyRings = [
    { radius: 180, count: 28, minH: 55, maxH: 140 },
    { radius: 270, count: 34, minH: 90, maxH: 220 },
    { radius: 380, count: 36, minH: 120, maxH: 280 },
    { radius: 520, count: 24, minH: 140, maxH: 340 },
  ];

  for (const ring of skyRings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rand() * 0.2;
      const r = ring.radius + (rand() - 0.5) * 40;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const w = 12 + rand() * 24;
      const d = 12 + rand() * 24;
      const h = ring.minH + rand() * (ring.maxH - ring.minH);
      const which = rand();
      const mat = which < 0.45 ? matWhite : which < 0.85 ? matGlass : matDark;
      makeBox(x, z, w, d, h, mat);

      // Occasional red-topped billboard or antenna on tall glass buildings.
      if (mat === matGlass && rand() > 0.75 && h > 140) {
        const ant = new THREE.Mesh(
          new THREE.CylinderGeometry(0.4, 0.4, 20, 6),
          new THREE.MeshStandardMaterial({ color: 0xff2a2a, roughness: 0.4 })
        );
        ant.position.set(x, h + 10, z);
        scene.add(ant);
      }
    }
  }

  // A ground plane far below for visual context (not collidable).
  const groundG = new THREE.PlaneGeometry(2200, 2200);
  const groundM = new THREE.MeshStandardMaterial({ color: 0xcfd6dc, roughness: 0.9 });
  const ground = new THREE.Mesh(groundG, groundM);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -100;
  scene.add(ground);
}

// Procedural stripe texture for window bands — subtle horizontal lines.
export function makeWindowTexture(h: number, baseHex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#' + baseHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(14,17,22,0.18)';
  for (let y = 4; y < 64; y += 8) ctx.fillRect(0, y, 64, 1);
  ctx.fillStyle = 'rgba(14,17,22,0.08)';
  for (let x = 0; x < 64; x += 8) ctx.fillRect(x, 0, 1, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, h / 2);
  tex.anisotropy = 4;
  return tex;
}
