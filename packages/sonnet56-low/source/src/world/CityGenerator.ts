/** Turns level data into meshes and surrounds it with a procedural skyline. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LevelData, Solid, Surface } from './Level.ts';

/** Seeded random so the city looks the same every visit. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Draws window bands from world position, so buildings of any size keep even floors. */
function facadeMaterial(wall: number, glass: number, floor: number, bay: number, params: THREE.MeshStandardMaterialParameters) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, ...params });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWall = { value: new THREE.Color(wall) };
    s.uniforms.uGlass = { value: new THREE.Color(glass) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 wp = vec4(transformed, 1.0);
        vec3 wn = objectNormal;
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
          wn = mat3(instanceMatrix) * wn;
        #endif
        vWp = (modelMatrix * wp).xyz;
        vWn = normalize(wn);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn; uniform vec3 uWall; uniform vec3 uGlass;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float side = step(abs(vWn.y), 0.5);
        float u = (abs(vWn.x) > 0.5 ? vWp.z : vWp.x) / ${bay.toFixed(2)};
        float v = vWp.y / ${floor.toFixed(2)};
        float fu = fwidth(u), fv = fwidth(v);
        float winV = smoothstep(0.32 - fv, 0.32 + fv, fract(v)) * (1.0 - smoothstep(0.9 - fv, 0.9 + fv, fract(v)));
        float winU = smoothstep(0.06 - fu, 0.06 + fu, fract(u)) * (1.0 - smoothstep(0.94 - fu, 0.94 + fu, fract(u)));
        float detail = clamp(1.0 - max(fu, fv) * 2.0, 0.0, 1.0);
        float win = mix(0.52, winU * winV, detail) * side;
        float shade = fract(sin(dot(floor(vec2(u, v)), vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb = mix(uWall, uGlass * (0.85 + 0.3 * shade * detail), win);`);
  };
  m.customProgramCacheKey = () => `facade-${floor}-${bay}`;
  return m;
}

function canvasTexture(draw: (g: CanvasRenderingContext2D, size: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  draw(c.getContext('2d')!, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Box with UVs in metres so tiled textures keep their scale on any size. */
function boxGeometry(s: Solid): THREE.BufferGeometry {
  const b = s.box;
  const w = b.maxX - b.minX, h = b.maxY - b.minY, d = b.maxZ - b.minZ;
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv'), n = g.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    const su = Math.abs(n.getX(i)) > 0.5 ? d : w;
    const sv = Math.abs(n.getY(i)) > 0.5 ? d : h;
    uv.setXY(i, (uv.getX(i) * su) / 4, (uv.getY(i) * sv) / 4);
  }
  g.translate(b.minX + w / 2, b.minY + h / 2, b.minZ + d / 2);
  return g;
}

export function buildCity(level: LevelData): THREE.Group {
  const group = new THREE.Group();
  const random = rng(7);

  const concrete = canvasTexture((g, n) => {
    g.fillStyle = '#eceef0'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 1800; i++) {
      const v = 205 + Math.floor(random() * 50);
      g.fillStyle = `rgba(${v},${v},${v + 3},0.45)`;
      g.fillRect(random() * n, random() * n, 1 + random() * 3, 1 + random() * 3);
    }
    g.strokeStyle = '#bfc5cc'; g.lineWidth = 2; g.strokeRect(0, 0, n, n);
  });
  const slats = canvasTexture((g, n) => {
    g.fillStyle = '#c4c9cf'; g.fillRect(0, 0, n, n);
    g.fillStyle = '#8b939c';
    for (let y = 8; y < n; y += 24) g.fillRect(6, y, n - 12, 8);
  });
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...p });
  const materials: Record<Surface, THREE.Material> = {
    roof: std({ map: concrete }),
    white: std({ color: 0xf2f4f6, roughness: 0.6 }),
    red: std({ color: 0xe0150c, emissive: 0x3a0200, roughness: 0.5 }),
    duct: std({ map: slats, metalness: 0.35, roughness: 0.45 }),
    gray: std({ color: 0xaab2bb, map: concrete }),
    glass: std({ color: 0x5d93bd, metalness: 0.9, roughness: 0.12 }),
    facade: facadeMaterial(0xe9edf1, 0x3f6f98, 3.2, 2.4, { roughness: 0.55, metalness: 0.15 }),
  };

  // Static geometry is merged per material to keep draw calls low.
  const buckets = new Map<Surface, THREE.BufferGeometry[]>();
  for (const s of [...level.solids, ...level.decor]) {
    if (!buckets.has(s.surface)) buckets.set(s.surface, []);
    buckets.get(s.surface)!.push(boxGeometry(s));
  }
  for (const [surface, list] of buckets) {
    const mesh = new THREE.Mesh(mergeGeometries(list), materials[surface]);
    list.forEach((g) => g.dispose());
    mesh.castShadow = surface !== 'facade';
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Zip cable
  const l = level.zipline;
  const a = new THREE.Vector3(l.ax, l.ay, l.az), b = new THREE.Vector3(l.bx, l.by, l.bz);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, a.distanceTo(b), 6), std({ color: 0x23262b, metalness: 0.6 }));
  cable.position.copy(a).add(b).multiplyScalar(0.5);
  cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  group.add(cable);

  // Background skyline, three instanced styles.
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  unitBox.translate(0, 0.5, 0);
  const styles = [
    facadeMaterial(0xf0f3f6, 0x44749c, 3.4, 2.2, { roughness: 0.6 }),
    facadeMaterial(0xbdd4e6, 0x4c86b4, 3.6, 3.0, { roughness: 0.2, metalness: 0.55 }),
    facadeMaterial(0xdde3e9, 0x2e5578, 4.0, 8.0, { roughness: 0.45, metalness: 0.2 }),
  ];
  const transforms: THREE.Matrix4[][] = [[], [], []];
  const caps: THREE.Matrix4[] = [], accents: THREE.Matrix4[] = [];
  const length = -level.finishZ;
  const q = new THREE.Quaternion();
  const matrix = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, d));
  for (let i = 0; i < 950; i++) {
    const near = i < 260;
    const side = random() < 0.5 ? -1 : 1;
    const w = 9 + random() * 16, d = 9 + random() * 16;
    let x = side * (near ? 24 + random() * 55 : 60 + random() * 330);
    const z = near ? 40 - random() * (length + 90) : 260 - random() * (length + 620);
    // A few towers close off the far ends of the avenue.
    if (i > 900) x = (random() - 0.5) * 140;
    if (i > 900 && z < 60 && z > -length - 90) continue;
    if (near && Math.abs(x) - w / 2 < 15) continue;
    const far = Math.abs(x) > 130 || i > 900;
    const top = near ? -38 + random() * 34 : far ? -20 + random() * random() * 170 : -35 + random() * 75;
    const style = Math.floor(random() * 3);
    transforms[style].push(matrix(x, -70, z, w, top + 70, d));
    if (random() < 0.7) caps.push(matrix(x, top, z, w * 0.55, 1 + random() * 3, d * 0.55));
    if (near && random() < 0.16) accents.push(matrix(x, top + 4, z, 0.3, 4, 0.3), matrix(x + 1.1, top + 6.5, z, 2, 1.3, 0.12));
  }
  const instanced = (list: THREE.Matrix4[], material: THREE.Material) => {
    const m = new THREE.InstancedMesh(unitBox, material, list.length);
    list.forEach((mat, i) => m.setMatrixAt(i, mat));
    group.add(m);
  };
  transforms.forEach((list, i) => instanced(list, styles[i]));
  instanced(caps, materials.white);
  instanced(accents, std({ color: 0xf2600c, emissive: 0x401400 }));

  const street = new THREE.Mesh(new THREE.PlaneGeometry(1600, 2400), std({ color: 0x8796a6, roughness: 1 }));
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, -70, -length / 2);
  group.add(street);
  return group;
}

/** Gradient sky with soft clouds. */
export function makeSky(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(vec3(0.62,0.80,0.93), vec3(0.04,0.30,0.74), pow(h, 0.6));
        vec2 p = d.xz / (h + 0.18) * 1.6;
        float c = noise(p)*0.55 + noise(p*2.7)*0.28 + noise(p*6.1)*0.17;
        col = mix(col, vec3(1.0), smoothstep(0.52, 0.8, c) * smoothstep(0.0, 0.15, d.y));
        float sun = max(dot(d, normalize(vec3(-0.45,0.75,0.35))), 0.0);
        col += vec3(1.0,0.95,0.85) * pow(sun, 200.0);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), material);
  sky.frustumCulled = false;
  return sky;
}
