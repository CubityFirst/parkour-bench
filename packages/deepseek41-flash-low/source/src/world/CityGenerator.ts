import * as THREE from 'three';

/**
 * Fills the horizon with a procedural skyline. Everything is instanced so a
 * whole city of towers costs a handful of draw calls, and all of it lives far
 * enough away from the playable corridor that it never needs collision.
 */
export function buildCity(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'city';

  const rand = mulberry32(20260214);

  // ---- near / mid towers ---------------------------------------------------
  const whiteGeo = new THREE.BoxGeometry(1, 1, 1);
  const glassGeo = new THREE.BoxGeometry(1, 1, 1);
  const farGeo = new THREE.BoxGeometry(1, 1, 1);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0xdfe5ea, roughness: 0.95 });
  const facadeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: facadeTexture('#f2f5f7', '#9fb3c4', '#6f8ea8', 8, 18),
    roughness: 0.8,
    metalness: 0.05,
  });
  const glassFacadeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: facadeTexture('#a9d2ec', '#7fb4d8', '#4d7f9f', 10, 26),
    roughness: 0.22,
    metalness: 0.5,
    emissive: 0x1e3a4e,
    emissiveIntensity: 0.15,
  });
  const farMat = new THREE.MeshStandardMaterial({
    color: 0xcfdfec,
    roughness: 1,
    metalness: 0,
  });

  // side faces textured, top/bottom plain so rooftops still read as rooftops
  const whiteMats = [facadeMat, facadeMat, roofMat, roofMat, facadeMat, facadeMat];
  const glassMats = [glassFacadeMat, glassFacadeMat, roofMat, roofMat, glassFacadeMat, glassFacadeMat];

  const white: THREE.Matrix4[] = [];
  const glass: THREE.Matrix4[] = [];
  const far: THREE.Matrix4[] = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();

  const push = (list: THREE.Matrix4[], x: number, y: number, z: number, w: number, h: number, d: number) => {
    p.set(x, y + h / 2, z);
    s.set(w, h, d);
    m.compose(p, q, s);
    list.push(m.clone());
  };

  // Ring of buildings around the route. The corridor is roughly
  // x [-20, 22], z [10, -325]; towers stay outside so the route reads clearly.
  for (let i = 0; i < 150; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const lateral = 58 + rand() * 155;
    const x = side * lateral;
    const z = 40 - rand() * 520;
    const w = 14 + rand() * 26;
    const d = 14 + rand() * 26;
    const h = 70 + rand() * 80;
    push(white, x, -120, z, w, h, d);
  }

  // A back wall of towers past the finish line and behind the start.
  for (let i = 0; i < 60; i++) {
    const x = -260 + rand() * 520;
    if (Math.abs(x) < 40) continue;
    const z = i % 2 === 0 ? -360 - rand() * 240 : 60 + rand() * 200;
    const w = 18 + rand() * 34;
    const d = 18 + rand() * 34;
    const h = 90 + rand() * 150;
    push(white, x, -120, z, w, h, d);
  }

  // Glass towers: tall, blue, reflective looking landmarks.
  const glassSpots = [
    [-72, -120, 24, 190],
    [-118, -230, 28, 230],
    [86, -70, 26, 205],
    [122, -190, 30, 250],
    [-96, -320, 26, 175],
    [104, -330, 34, 240],
    [68, -410, 30, 215],
    [-150, -40, 22, 160],
    [150, -420, 28, 190],
  ];
  for (const [x, z, w, h] of glassSpots) {
    push(glass, x, -120, z, w, h, w);
  }

  // Far silhouettes for depth.
  for (let i = 0; i < 80; i++) {
    const angle = (i / 80) * Math.PI * 2 + rand() * 0.05;
    const radius = 420 + rand() * 420;
    const x = Math.cos(angle) * radius;
    const z = -160 + Math.sin(angle) * radius;
    const w = 24 + rand() * 60;
    const d = 24 + rand() * 60;
    const h = 90 + rand() * 240;
    push(far, x, -150, z, w, h, d);
  }

  const addInstanced = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material | THREE.Material[],
    list: THREE.Matrix4[],
    shadow: boolean,
    name: string,
  ) => {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.name = name;
    for (let i = 0; i < list.length; i++) mesh.setMatrixAt(i, list[i]);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    mesh.frustumCulled = false;
    group.add(mesh);
  };

  addInstanced(whiteGeo, whiteMats, white, false, 'city-white');
  addInstanced(glassGeo, glassMats, glass, false, 'city-glass');
  addInstanced(farGeo, farMat, far, false, 'city-far');

  // (no floating rooftop vents: everything in the distance sits on a tower)

  // ---- ground plane far below (hidden in haze) ----------------------------
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2600, 2600),
    new THREE.MeshStandardMaterial({ color: 0xb3c6d4, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -122, -160);
  group.add(ground);

  return group;
}

/** Bright gradient sky with soft procedural clouds and a hot sun. */
export function buildSky(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'sky';

  const skyGeo = new THREE.SphereGeometry(1600, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2f7fd0) },
      midColor: { value: new THREE.Color(0x8ecdf0) },
      bottomColor: { value: new THREE.Color(0xf2f9fe) },
      sunDir: { value: new THREE.Vector3(0.42, 0.6, 0.68).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y * 1.15, -1.0, 1.0);
        vec3 col = mix(bottomColor, midColor, smoothstep(-0.05, 0.32, h));
        col = mix(col, topColor, smoothstep(0.24, 0.9, h));

        // soft cloud deck projected onto a plane overhead
        if (dir.y > 0.02) {
          vec2 uv = dir.xz / (dir.y + 0.18) * 1.1;
          float c = fbm(uv * 0.55 + vec2(4.0, 1.7));
          c += 0.25 * fbm(uv * 1.9 + vec2(11.0, 7.0));
          c = smoothstep(0.58, 0.86, c);
          float fade = smoothstep(0.02, 0.22, dir.y) * (1.0 - 0.45 * smoothstep(0.5, 0.95, dir.y));
          col = mix(col, vec3(1.0, 1.0, 1.0), c * fade * 0.92);
        }

        // sun disc + warm bloom
        float sun = max(dot(dir, sunDir), 0.0);
        col += vec3(1.0, 0.97, 0.9) * pow(sun, 900.0) * 2.2;
        col += vec3(1.0, 0.95, 0.85) * pow(sun, 14.0) * 0.16;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -10;
  group.add(sky);

  return group;
}

/** Simple procedural window grid, used for facade materials. */
export function facadeTexture(base: string, windowColor: string, mullion: string, cols: number, rows: number): THREE.Texture {
  const W = 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  const cw = W / cols;
  const ch = H / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = Math.random();
      ctx.fillStyle = v < 0.14 ? mullion : v < 0.3 ? shade(windowColor, 0.82) : windowColor;
      const pad = Math.max(1.5, cw * 0.14);
      ctx.fillRect(x * cw + pad, y * ch + ch * 0.22, cw - pad * 2, ch * 0.5);
    }
  }
  // floor slab lines
  ctx.fillStyle = mullion;
  for (let y = 0; y < rows; y++) {
    ctx.globalAlpha = 0.32;
    ctx.fillRect(0, y * ch, W, Math.max(1, ch * 0.07));
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function shade(hex: string, factor: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r},${g},${b})`;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
