/**
 * Turns the level data and background city into renderable Three.js objects:
 * sky, lights, and one merged mesh per material (few draw calls).
 */
import * as THREE from 'three';
import type { Box } from './CollisionWorld.ts';
import { CollisionWorld } from './CollisionWorld.ts';
import { generateCity, STREET_LEVEL } from './CityGenerator.ts';
import { buildLevel } from './LevelData.ts';
import type { LevelData } from './LevelData.ts';

const HAZE = 0xcfe2f3;

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function speckle(g: CanvasRenderingContext2D, s: number, count: number, alpha: number): void {
  for (let i = 0; i < count; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * alpha})`;
    g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

interface MatDef {
  material: THREE.Material;
  /** World metres covered by one texture tile. */
  tile: number;
}

function createMaterials(): Record<string, MatDef> {
  const roofTex = canvasTexture(256, (g, s) => {
    g.fillStyle = '#f4f5f6';
    g.fillRect(0, 0, s, s);
    speckle(g, s, 900, 0.035);
    g.strokeStyle = 'rgba(120,130,140,0.28)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, s - 2, s - 2);
  });
  const facadeTex = canvasTexture(256, (g, s) => {
    g.fillStyle = '#eef0f2';
    g.fillRect(0, 0, s, s);
    speckle(g, s, 500, 0.03);
    // Ribbon window with thin mullions.
    const grad = g.createLinearGradient(0, s * 0.2, 0, s * 0.66);
    grad.addColorStop(0, '#3d5874');
    grad.addColorStop(1, '#6f95b8');
    g.fillStyle = grad;
    g.fillRect(0, s * 0.2, s, s * 0.46);
    g.fillStyle = '#dfe4e8';
    for (let i = 0; i < 4; i++) g.fillRect((i * s) / 4 - 2, s * 0.2, 4, s * 0.46);
    g.fillStyle = 'rgba(90,100,110,0.35)';
    g.fillRect(0, s * 0.66, s, 3);
  });
  const glassTex = canvasTexture(256, (g, s) => {
    const grad = g.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, '#5f9fd6');
    grad.addColorStop(1, '#2f6fae');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.fillRect(0, 0, s * 0.5, s * 0.5);
    g.fillRect(s * 0.5, s * 0.5, s * 0.5, s * 0.5);
    g.fillStyle = '#e8f1f8';
    g.fillRect(0, 0, s, 5);
    g.fillRect(0, s * 0.5 - 2, s, 3);
    g.fillRect(0, 0, 4, s);
    g.fillRect(s * 0.5 - 1, 0, 3, s);
  });
  const metalTex = canvasTexture(128, (g, s) => {
    g.fillStyle = '#c9cfd4';
    g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(60,70,80,0.3)';
    for (let y = 8; y < s; y += 16) g.fillRect(0, y, s, 3);
    g.fillStyle = 'rgba(255,255,255,0.4)';
    for (let y = 11; y < s; y += 16) g.fillRect(0, y, s, 2);
  });

  return {
    roof: { material: new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.82 }), tile: 4 },
    facade: { material: new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.6 }), tile: 3.6 },
    glass: { material: new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.12, metalness: 0.55, envMapIntensity: 1.3 }), tile: 5 },
    metal: { material: new THREE.MeshStandardMaterial({ map: metalTex, roughness: 0.5, metalness: 0.25 }), tile: 1.2 },
    trim: { material: new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.8 }), tile: 1 },
    dark: { material: new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.6 }), tile: 1 },
    signal: {
      material: new THREE.MeshStandardMaterial({ color: 0xe01409, roughness: 0.45, emissive: 0x7a0a04, emissiveIntensity: 0.3 }),
      tile: 1,
    },
    amber: { material: new THREE.MeshStandardMaterial({ color: 0xf28a1c, roughness: 0.5 }), tile: 1 },
  };
}

/** Builds one geometry for many boxes with world-space UVs so textures tile evenly. */
function mergeBoxes(boxes: Box[], tile: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const quad = (
    p: number[][], n: [number, number, number], uvOf: (v: number[]) => [number, number],
  ) => {
    const base = pos.length / 3;
    for (const v of p) {
      pos.push(v[0], v[1], v[2]);
      nor.push(n[0], n[1], n[2]);
      const t = uvOf(v);
      uv.push(t[0] / tile, t[1] / tile);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (const b of boxes) {
    const { minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1 } = b;
    quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], (v) => [-v[2], v[1]]);
    quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], (v) => [v[2], v[1]]);
    quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], (v) => [v[0], v[1]]);
    quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], (v) => [-v[0], v[1]]);
    quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], (v) => [v[0], -v[2]]);
    if (y0 > STREET_LEVEL + 1) {
      quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], (v) => [v[0], v[2]]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function createSky(sunDir: THREE.Vector3): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    uniforms: { sunDir: { value: sunDir.clone() }, time: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 sunDir;
      uniform float time;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float a = 0.5; float s = 0.0;
        for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 zenith = vec3(0.13, 0.44, 0.86);
        vec3 mid = vec3(0.40, 0.68, 0.95);
        vec3 horizon = vec3(0.81, 0.89, 0.953);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
        col = mix(col, zenith, smoothstep(0.18, 0.85, h));
        if (d.y > 0.02) {
          vec2 p = d.xz / (d.y + 0.12) * 1.3 + vec2(time * 0.004, 0.0);
          float c = smoothstep(0.52, 0.78, fbm(p));
          col = mix(col, vec3(1.0), c * 0.85 * smoothstep(0.02, 0.2, d.y));
        }
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += vec3(1.0, 0.96, 0.86) * (pow(s, 900.0) * 2.0 + pow(s, 24.0) * 0.22);
        if (d.y < 0.0) col = mix(horizon, vec3(0.72, 0.80, 0.87), smoothstep(0.0, -0.5, d.y));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 16), material);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  return sky;
}

export class Level {
  readonly data: LevelData;
  readonly collision: CollisionWorld;
  readonly group = new THREE.Group();
  readonly sun: THREE.DirectionalLight;
  readonly sunDir = new THREE.Vector3(-0.66, 0.66, 0.36).normalize();
  private sky: THREE.Mesh;
  private disposables: Array<{ dispose(): void }> = [];

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.data = buildLevel();
    this.collision = new CollisionWorld(this.data.boxes);
    const mats = createMaterials();
    for (const m of Object.values(mats)) {
      this.disposables.push(m.material);
      const map = (m.material as THREE.MeshStandardMaterial).map;
      if (map) this.disposables.push(map);
    }

    // --- sky, fog, image-based ambient from the sky itself ---
    this.sky = createSky(this.sunDir);
    scene.fog = new THREE.Fog(HAZE, 70, 620);
    scene.background = new THREE.Color(HAZE);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(this.sky);
    const env = pmrem.fromScene(envScene, 0, 1, 4000);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();
    this.disposables.push(env);
    scene.add(this.sky);
    this.disposables.push(this.sky.geometry, this.sky.material as THREE.Material);

    // --- lights ---
    const hemi = new THREE.HemisphereLight(0xdcecff, 0xb9c0c8, 0.75);
    scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xfff4e2, 3.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -75; sc.right = 75; sc.top = 75; sc.bottom = -75;
    sc.near = 1; sc.far = 400;
    sc.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.06;
    scene.add(this.sun, this.sun.target);

    // --- course geometry: one mesh per material ---
    const byMat = new Map<string, Box[]>();
    for (const b of [...this.data.boxes, ...this.data.decor]) {
      if (!byMat.has(b.mat)) byMat.set(b.mat, []);
      byMat.get(b.mat)!.push(b);
    }
    for (const [key, list] of byMat) {
      if (key === 'hidden') continue;
      const def = mats[key] ?? mats.trim;
      const mesh = new THREE.Mesh(mergeBoxes(list, def.tile), def.material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.disposables.push(mesh.geometry);
    }

    // --- props (tanks, masts) ---
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 20);
    this.disposables.push(cyl);
    for (const p of this.data.props) {
      const mesh = new THREE.Mesh(cyl, p.type === 'tank' ? mats.trim.material : mats.signal.material);
      mesh.scale.set(p.r, p.h, p.r);
      mesh.position.set(p.x, p.y + p.h / 2, p.z);
      mesh.castShadow = true;
      this.group.add(mesh);
    }

    // --- background city ---
    const city = generateCity();
    const cityByMat = new Map<string, Box[]>();
    for (const b of city.boxes) {
      if (!cityByMat.has(b.mat)) cityByMat.set(b.mat, []);
      cityByMat.get(b.mat)!.push(b);
    }
    for (const [key, list] of cityByMat) {
      const def = mats[key] ?? mats.trim;
      const mesh = new THREE.Mesh(mergeBoxes(list, def.tile * 1.6), def.material);
      this.group.add(mesh);
      this.disposables.push(mesh.geometry);
    }
    const unit = new THREE.BoxGeometry(1, 1, 1);
    this.disposables.push(unit);
    const clutter = new THREE.InstancedMesh(unit, mats.metal.material, city.clutter.length);
    const m4 = new THREE.Matrix4();
    city.clutter.forEach((c, i) => {
      m4.makeScale(c.sx, c.sy, c.sz).setPosition(c.x, c.y + c.sy / 2, c.z);
      clutter.setMatrixAt(i, m4);
    });
    this.group.add(clutter);

    // --- street level far below ---
    const street = new THREE.Mesh(
      new THREE.PlaneGeometry(6000, 6000),
      new THREE.MeshStandardMaterial({ color: 0x9aa6b2, roughness: 1 }),
    );
    street.rotation.x = -Math.PI / 2;
    street.position.y = STREET_LEVEL;
    this.group.add(street);
    this.disposables.push(street.geometry, street.material as THREE.Material);

    scene.add(this.group);
  }

  /** Keeps the sky centred on the camera and the shadow frustum around the player. */
  update(camera: THREE.Camera, focus: THREE.Vector3, time: number): void {
    this.sky.position.copy(camera.position);
    (this.sky.material as THREE.ShaderMaterial).uniforms.time.value = time;
    // Snap the shadow focus to a coarse grid so shadow edges do not shimmer while running.
    const g = 6;
    const fx = Math.round(focus.x / g) * g;
    const fy = Math.round(focus.y / g) * g;
    const fz = Math.round(focus.z / g) * g;
    this.sun.target.position.set(fx, fy, fz);
    this.sun.position.set(fx, fy, fz).addScaledVector(this.sunDir, 180);
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.group.removeFromParent();
  }
}
