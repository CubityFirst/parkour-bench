/** Sky, streets and the instanced skyline around the playable route. */
import * as THREE from 'three';
import type { LevelData } from './Level';
import { seeded, type Materials } from './materials';

export const SUN_DIR = new THREE.Vector3(0.45, 0.78, 0.43).normalize();
export const HAZE = 0xc4e0f6;

export function createSky(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uSun: { value: SUN_DIR }, uHaze: { value: new THREE.Color(HAZE) } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uSun; uniform vec3 uHaze; varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
      }
      float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(uHaze, vec3(0.20, 0.55, 0.92), smoothstep(0.0, 0.25, h));
        col = mix(col, vec3(0.04, 0.27, 0.70), smoothstep(0.25, 0.9, h));
        vec2 uv = d.xz / (d.y + 0.18);
        float cloud = smoothstep(0.5, 0.82, fbm(uv * 1.3 + 3.0)) * smoothstep(0.02, 0.18, d.y) * (1.0 - smoothstep(0.55, 0.95, d.y));
        col = mix(col, vec3(1.02), cloud * 0.9);
        float s = max(dot(d, uSun), 0.0);
        col += vec3(1.0, 0.93, 0.8) * (pow(s, 900.0) * 4.0 + pow(s, 12.0) * 0.18);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 20), mat);
  sky.frustumCulled = false;
  return sky;
}

interface Block { x: number; z: number; w: number; d: number; h: number }

export function createCity(level: LevelData, materials: Materials): THREE.Group {
  const group = new THREE.Group();
  const rnd = seeded(20);
  const solids = level.world.boxes;
  // Distance from a footprint to the nearest piece of the course.
  const clearance = (b: Block) => {
    let best = Infinity;
    for (const s of solids) {
      const dx = Math.max(s.minX - (b.x + b.w / 2), b.x - b.w / 2 - s.maxX, 0);
      const dz = Math.max(s.minZ - (b.z + b.d / 2), b.z - b.d / 2 - s.maxZ, 0);
      best = Math.min(best, Math.hypot(dx, dz));
    }
    return best;
  };

  const office: Block[] = [], glass: Block[] = [], clutter: Block[] = [], accents: Block[] = [];
  for (let gx = -460; gx <= 540; gx += 36) {
    for (let gz = -860; gz <= 420; gz += 36) {
      const b: Block = {
        x: gx + (rnd() - 0.5) * 8, z: gz + (rnd() - 0.5) * 8,
        w: 15 + rnd() * 14, d: 15 + rnd() * 14, h: 0,
      };
      const near = clearance(b);
      if (near < 9) continue;
      // Keep neighbours below the running line; let the skyline rise further out.
      if (near < 70) b.h = 10 + rnd() * 23;
      else if (near < 190) b.h = 14 + rnd() * rnd() * 70;
      else b.h = 25 + rnd() * rnd() * 190;
      const isGlass = b.h > 48 || rnd() < 0.18;
      (isGlass ? glass : office).push(b);
      if (near < 160 && b.h < 40) {
        for (let i = 0; i < 4; i++) {
          clutter.push({
            x: b.x + (rnd() - 0.5) * (b.w - 4), z: b.z + (rnd() - 0.5) * (b.d - 4),
            w: 1.5 + rnd() * 3, d: 1.5 + rnd() * 3, h: b.h + 0.8 + rnd() * 1.8,
          });
        }
        if (rnd() < 0.12) accents.push({ x: b.x, z: b.z, w: b.w + 0.4, d: b.d + 0.4, h: b.h - 2 });
      }
    }
  }

  const unit = new THREE.BoxGeometry(1, 1, 1);
  unit.translate(0, 0.5, 0);
  const dummy = new THREE.Object3D();
  const instances = (list: Block[], mat: THREE.Material, base = 0, thickness = 0) => {
    const mesh = new THREE.InstancedMesh(unit, mat, list.length);
    list.forEach((b, i) => {
      dummy.position.set(b.x, thickness ? b.h - thickness : base, b.z);
      dummy.scale.set(b.w, thickness || b.h - base, b.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
    return mesh;
  };
  instances(office, materials.building);
  instances(glass, materials.tower);
  instances(office, materials.roof, 0, 0.001).position.y = 0.02;
  instances(clutter, materials.white, 0, 2);
  instances(accents, new THREE.MeshStandardMaterial({ color: 0xff7a1f, roughness: 0.7 }), 0, 1.4);

  // Two distant red tower cranes as landmarks.
  const red = materials.red;
  for (const [x, z, h] of [[-90, -260, 82], [150, -90, 96]]) {
    const mast = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), red);
    mast.position.set(x, h / 2, z);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(48, 1.4, 1.4), red);
    jib.position.set(x + 14, h, z);
    group.add(mast, jib);
  }

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2600, 2600),
    new THREE.MeshStandardMaterial({ color: 0x8d9ba8, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);
  return group;
}
