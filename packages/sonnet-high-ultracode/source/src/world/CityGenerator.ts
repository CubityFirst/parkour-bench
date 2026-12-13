import * as THREE from 'three';
import type { LevelLayout, MatKey, SolidDef } from './LevelLayout';
import { PALETTE } from './Sky';

/** Small deterministic PRNG so the city looks identical on every load. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Height of the route's rooftops near a given z (used to scale neighbours). */
function routeTopAt(layout: LevelLayout, z: number): number {
  let best = 0;
  let bestD = Infinity;
  for (const r of layout.routeRects) {
    if (r.x1 - r.x0 > 30 && r.top > 5) continue;
    const d = z < r.z0 ? r.z0 - z : z > r.z1 ? z - r.z1 : 0;
    if (d < bestD) {
      bestD = d;
      best = r.top;
    }
  }
  return best;
}

/**
 * Near-field city: full-detail, collidable buildings that flank the route so
 * the rooftops feel embedded in a dense downtown. Everything keeps a clear
 * margin from the playable roofs so nothing can be touched by accident.
 */
export function generateNeighbors(layout: LevelLayout): SolidDef[] {
  const rnd = mulberry32(20261212);
  const out: SolidDef[] = [];
  const MARGIN = 9;

  const blocked = (x0: number, x1: number, z0: number, z1: number): boolean => {
    for (const r of layout.routeRects) {
      if (x1 > r.x0 - MARGIN && x0 < r.x1 + MARGIN && z1 > r.z0 - MARGIN && z0 < r.z1 + MARGIN) return true;
    }
    return false;
  };
  const overlapsExisting = (x0: number, x1: number, z0: number, z1: number): boolean => {
    for (const s of out) {
      if (x1 > s.min[0] - 3 && x0 < s.max[0] + 3 && z1 > s.min[2] - 3 && z0 < s.max[2] + 3) return true;
    }
    return false;
  };

  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      let z = 70 + rnd() * 10;
      while (z > -590) {
        const depth = 16 + rnd() * 14;
        const width = 18 + rnd() * 20;
        const baseX = 18 + row * 40 + rnd() * 10;
        const x0 = side < 0 ? -(baseX + width) : baseX;
        const x1 = side < 0 ? -baseX : baseX + width;
        const zBack = z;
        const zFront = z - depth;
        z = zFront - (5 + rnd() * 9);

        if (blocked(x0, x1, zFront, zBack) || overlapsExisting(x0, x1, zFront, zBack)) continue;

        const base = routeTopAt(layout, (zBack + zFront) / 2);
        let top = base + (rnd() - 0.5) * 22;
        if (rnd() < 0.22) top = base + 14 + rnd() * 34;
        if (row > 0) top += rnd() * 22;
        const glass = rnd() < 0.42;
        out.push({
          min: [x0, layout.bottom, zFront],
          max: [x1, top, zBack],
          top: 'roof',
          side: (glass ? 'glass' : 'facade') as MatKey,
          collide: true,
          aoGradient: true,
          label: 'neighbor',
        });
      }
    }
  }
  return out;
}

// ----------------------------------------------------------------------
// Far skyline: two instanced meshes (slabs + glass towers) and rooftop details
// ----------------------------------------------------------------------

const facadeVertex = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying vec3 vTint;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec4 lp = vec4(position, 1.0);
    vec3 tint = vec3(1.0);
    #ifdef USE_INSTANCING
      lp = instanceMatrix * lp;
    #endif
    #ifdef USE_INSTANCING_COLOR
      tint = instanceColor;
    #endif
    vec4 wp = modelMatrix * lp;
    vWorldPos = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vTint = tint;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const facadeFragment = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSky;
  uniform vec3 uGround;
  uniform vec3 uHorizon;
  uniform vec3 uTop;
  uniform float uGlass;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying vec3 vTint;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec3 n = normalize(vNormalW);
    float topFace = step(0.5, n.y);
    vec2 uv = abs(n.x) > 0.5 ? vWorldPos.zy : vWorldPos.xy;

    float cw = uGlass > 0.5 ? 2.6 : 3.2;
    float ch = 3.6;
    vec2 f = fract(vec2(uv.x / cw, uv.y / ch));
    float win;
    if (uGlass > 0.5) {
      win = step(0.07, f.x) * step(f.x, 0.93) * step(0.12, f.y) * step(f.y, 0.94);
    } else {
      float mull = 1.0 - step(0.47, f.x) * step(f.x, 0.53);
      win = step(0.3, f.y) * step(f.y, 0.80) * step(0.03, f.x) * step(f.x, 0.97) * mull;
    }
    // Fade the window pattern to its average where it is too fine to resolve
    // (distance / grazing angles) so the skyline never turns into moire.
    float fw = max(fwidth(uv.x / cw), fwidth(uv.y / ch));
    float avg = uGlass > 0.5 ? 0.66 : 0.42;
    win = mix(win, avg, smoothstep(0.12, 0.45, fw));
    win *= 1.0 - topFace;

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 R = reflect(-V, n);
    float fres = pow(1.0 - max(dot(V, n), 0.0), 3.0);
    vec3 skyRefl = mix(uHorizon, uTop, clamp(R.y * 1.6 + 0.15, 0.0, 1.0));
    float band = 0.5 + 0.5 * sin(uv.y * 0.31 + uv.x * 0.07);
    vec3 glassBase = mix(vec3(0.07, 0.16, 0.28), vec3(0.16, 0.34, 0.55), band * 0.6);
    vec3 glassCol = mix(glassBase, skyRefl, 0.3 + 0.55 * fres + (uGlass > 0.5 ? 0.15 : 0.0));

    float ndl = max(dot(n, uSunDir), 0.0);
    vec3 ambient = mix(uGround, uSky, n.y * 0.5 + 0.5);
    vec3 light = ambient * 0.85 + uSunColor * ndl * 0.95;
    vec3 wall = vTint * light;
    if (topFace > 0.5) wall = vTint * 1.05 * light;
    vec3 col = mix(wall, glassCol * (0.78 + 0.35 * ndl), win);

    // Floor slab shadow lines on glass towers
    col *= 1.0 - 0.08 * step(f.y, 0.1) * (1.0 - topFace);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

function facadeMaterial(glass: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uSunDir: { value: PALETTE.sunDir },
        uSunColor: { value: PALETTE.sunColor.clone().multiplyScalar(1.6) },
        uSky: { value: new THREE.Color('#9cc6f2') },
        uGround: { value: new THREE.Color('#d6dbe2') },
        uHorizon: { value: PALETTE.horizon },
        uTop: { value: PALETTE.top },
        uGlass: { value: glass ? 1 : 0 },
      },
    ]),
    vertexShader: facadeVertex,
    fragmentShader: facadeFragment,
    fog: true,
  });
}

export interface Skyline {
  group: THREE.Group;
  dispose(): void;
}

export function generateSkyline(layout: LevelLayout): Skyline {
  const rnd = mulberry32(777);
  const group = new THREE.Group();

  const BLOCK = 60;
  type B = { x: number; z: number; w: number; d: number; top: number; glass: boolean; tint: number };
  const slabs: B[] = [];
  const glass: B[] = [];
  const details: Array<{ x: number; y: number; z: number; w: number; h: number; d: number; red: boolean }> = [];

  const zMid = -260;
  for (let ix = -18; ix <= 18; ix++) {
    for (let iz = -26; iz <= 8; iz++) {
      const cx = ix * BLOCK + (rnd() - 0.5) * 8;
      const cz = iz * BLOCK + (rnd() - 0.5) * 8;
      // The playable corridor and the near-field neighbours own this zone.
      if (Math.abs(cx) < 122 && cz < 110 && cz > -640) continue;
      const dist = Math.hypot(cx, cz - zMid);
      const w = 22 + rnd() * 22;
      const d = 22 + rnd() * 22;
      let top = -8 + rnd() * rnd() * 34;
      // Skyscrapers: taller with distance so the horizon reads as a skyline.
      const far = Math.max(0, dist - 250) / 25;
      if (rnd() < 0.18 + Math.min(0.45, dist / 2400)) top += 20 + rnd() * (40 + far * 14);
      top += far * rnd() * 6;
      const isGlass = top > 30 ? rnd() < 0.65 : rnd() < 0.25;
      const b: B = { x: cx, z: cz, w, d, top, glass: isGlass, tint: 0.82 + rnd() * 0.16 };
      (isGlass ? glass : slabs).push(b);
      if (rnd() < 0.8) {
        const k = rnd() < 0.5 ? 1 : 2;
        for (let i = 0; i < k; i++) {
          details.push({
            x: cx + (rnd() - 0.5) * (w - 8),
            y: top,
            z: cz + (rnd() - 0.5) * (d - 8),
            w: 2.5 + rnd() * 5,
            h: 1.2 + rnd() * 2.6,
            d: 2.5 + rnd() * 5,
            red: rnd() < 0.05,
          });
        }
      }
    }
  }

  const unit = new THREE.BoxGeometry(1, 1, 1);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const col = new THREE.Color();
  const bottom = layout.bottom;

  const buildInstanced = (list: B[], mat: THREE.ShaderMaterial): THREE.InstancedMesh | null => {
    if (list.length === 0) return null;
    const mesh = new THREE.InstancedMesh(unit, mat, list.length);
    list.forEach((b, i) => {
      const h = b.top - bottom;
      m4.compose(new THREE.Vector3(b.x, bottom + h / 2, b.z), q, new THREE.Vector3(b.w, h, b.d));
      mesh.setMatrixAt(i, m4);
      if (b.glass) col.setRGB(0.95, 0.97, 1.0);
      else col.setRGB(b.tint, b.tint, b.tint * 1.01);
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  };

  const slabMat = facadeMaterial(false);
  const glassMat = facadeMaterial(true);
  const slabMesh = buildInstanced(slabs, slabMat);
  const glassMesh = buildInstanced(glass, glassMat);
  if (slabMesh) group.add(slabMesh);
  if (glassMesh) group.add(glassMesh);

  // Rooftop boxes: AC units, penthouses, a few red pops.
  const detailMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const detailMesh = new THREE.InstancedMesh(unit, detailMat, details.length);
  details.forEach((dt, i) => {
    m4.compose(new THREE.Vector3(dt.x, dt.y + dt.h / 2, dt.z), q, new THREE.Vector3(dt.w, dt.h, dt.d));
    detailMesh.setMatrixAt(i, m4);
    if (dt.red) col.set('#d8261c');
    else col.setScalar(0.78 + ((i * 37) % 17) / 90);
    detailMesh.setColorAt(i, col);
  });
  detailMesh.instanceMatrix.needsUpdate = true;
  if (detailMesh.instanceColor) detailMesh.instanceColor.needsUpdate = true;
  detailMesh.frustumCulled = false;
  group.add(detailMesh);

  return {
    group,
    dispose() {
      unit.dispose();
      slabMat.dispose();
      glassMat.dispose();
      detailMat.dispose();
      slabMesh?.dispose();
      glassMesh?.dispose();
      detailMesh.dispose();
    },
  };
}
