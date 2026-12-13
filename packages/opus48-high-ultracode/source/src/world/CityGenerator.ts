import * as THREE from 'three';

/** Small deterministic PRNG so the skyline is stable between loads. */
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

/**
 * Builds the distant, non-interactive city skyline using instanced meshes so
 * hundreds of background buildings cost only a handful of draw calls. Buildings
 * are kept clear of the playable corridor to preserve the illusion of a huge
 * city seen from the rooftops.
 */
export class CityGenerator {
  readonly group = new THREE.Group();
  private disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];

  build(): THREE.Group {
    const rng = mulberry32(1337);
    const tex = this.makeWindowTexture(rng);
    this.disposables.push(tex);

    const baseGeo = new THREE.BoxGeometry(1, 1, 1);
    this.disposables.push(baseGeo);

    const material = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.75,
      metalness: 0.05,
      color: 0xffffff,
    });
    this.disposables.push(material);

    // The playable corridor runs roughly x∈[-10,330], z∈[-10,10].
    const corridorXMin = -12;
    const corridorXMax = 334;
    const corridorZ = 14;

    const count = 420;
    const instanced = new THREE.InstancedMesh(baseGeo, material, count);
    instanced.castShadow = false;
    instanced.receiveShadow = false;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let placed = 0;
    let guard = 0;

    while (placed < count && guard < count * 8) {
      guard++;
      const x = -180 + rng() * 720;
      const z = -260 + rng() * 520;
      // Keep the corridor clear.
      const inCorridor = x > corridorXMin && x < corridorXMax && Math.abs(z) < corridorZ;
      if (inCorridor) continue;

      // Distance from the corridor centre-line influences height/feel.
      const lateral = Math.max(0, Math.abs(z) - corridorZ);
      const w = 8 + rng() * 22;
      const d = 8 + rng() * 22;
      // Farther buildings can be taller skyscrapers; near ones are mid-rise.
      const far = lateral > 120 || x < -40 || x > 360;
      const topY = far ? 20 + rng() * 55 : 6 + rng() * 26;
      const baseY = -40;
      const h = topY - baseY;

      dummy.position.set(x, baseY + h / 2, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = (rng() - 0.5) * 0.25;
      dummy.updateMatrix();
      instanced.setMatrixAt(placed, dummy.matrix);

      // Light palette: whites, cool grays, pale blues.
      const t = rng();
      if (t < 0.6) color.setHSL(0.58, 0.05, 0.86 + rng() * 0.08);
      else if (t < 0.85) color.setHSL(0.57, 0.18, 0.72 + rng() * 0.12);
      else color.setHSL(0.55, 0.28, 0.6 + rng() * 0.15);
      instanced.setColorAt(placed, color);

      placed++;
    }

    instanced.count = placed;
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    this.group.add(instanced);

    // A ground haze plane far below to hide the void between buildings.
    const groundGeo = new THREE.PlaneGeometry(2000, 2000);
    this.disposables.push(groundGeo);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0xc7d2dc, roughness: 1 });
    this.disposables.push(groundMat);
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(160, -42, 0);
    ground.receiveShadow = false;
    this.group.add(ground);

    return this.group;
  }

  /** Procedural window-grid facade texture (a lit office-tower look). */
  private makeWindowTexture(rng: () => number): THREE.Texture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    // Base facade.
    ctx.fillStyle = '#e9edf1';
    ctx.fillRect(0, 0, c.width, c.height);
    // Window grid.
    const cols = 6;
    const rows = 14;
    const mx = 3;
    const my = 3;
    const ww = (c.width - mx * (cols + 1)) / cols;
    const wh = (c.height - my * (rows + 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const lit = rng();
        if (lit < 0.12) ctx.fillStyle = '#bcd3e8';
        else if (lit < 0.3) ctx.fillStyle = '#7f97ab';
        else ctx.fillStyle = '#5c6b7d';
        const x = mx + col * (ww + mx);
        const y = my + r * (wh + my);
        ctx.fillRect(x, y, ww, wh);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 4);
    tex.anisotropy = 2;
    return tex;
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.group.clear();
  }
}
