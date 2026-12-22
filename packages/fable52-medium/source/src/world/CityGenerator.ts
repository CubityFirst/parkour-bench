import * as THREE from 'three';
import type { LevelMaterials } from './Materials.ts';
import { seededRandom } from './Materials.ts';

export const HAZE_COLOR = 0xcfe3f4;
const STREET_Y = -140;

/** Gradient sky dome with a soft sun glow. Kept as its own object so it can also light the scene. */
export function createSky(sunDir: THREE.Vector3): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zenith: { value: new THREE.Color(0x1f6fd0) },
      mid: { value: new THREE.Color(0x5ea6ea) },
      horizon: { value: new THREE.Color(HAZE_COLOR) },
      sunDir: { value: sunDir.clone().normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 zenith;
      uniform vec3 mid;
      uniform vec3 horizon;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, h));
        col = mix(col, zenith, smoothstep(0.2, 0.95, h));
        float s = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.95, 0.85) * (pow(s, 900.0) * 3.0 + pow(s, 24.0) * 0.28);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 16), material);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}

/** A handful of soft clouds on the horizon. */
export function createClouds(): THREE.Group {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const rand = seededRandom(5);
  for (let i = 0; i < 26; i++) {
    const x = 40 + rand() * 176;
    const y = 48 + rand() * 40;
    const r = 18 + rand() * 30;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, fog: false, depthWrite: false, transparent: true, opacity: 0.9 });
  const group = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const sprite = new THREE.Sprite(material);
    const angle = rand() * Math.PI * 2;
    const dist = 850 + rand() * 250;
    const w = 380 + rand() * 420;
    sprite.position.set(Math.cos(angle) * dist, 110 + rand() * 330, Math.sin(angle) * dist);
    sprite.scale.set(w, w * 0.42, 1);
    group.add(sprite);
  }
  group.renderOrder = -5;
  return group;
}

/**
 * Background skyline: hundreds of buildings drawn with three instanced meshes.
 * Nothing here has collision; the course corridor is left clear.
 */
export function createCity(mats: LevelMaterials): THREE.Group {
  const rand = seededRandom(20260);
  const group = new THREE.Group();

  // Unit box whose side UVs repeat like an office block; scaled per instance.
  const facadeMap = (mats.facade.map as THREE.Texture).clone();
  facadeMap.repeat.set(4, 14);
  facadeMap.needsUpdate = true;
  const glassMap = (mats.glass.map as THREE.Texture).clone();
  glassMap.repeat.set(4, 16);
  glassMap.needsUpdate = true;
  const whiteSide = new THREE.MeshLambertMaterial({ map: facadeMap });
  const glassSide = new THREE.MeshStandardMaterial({ map: glassMap, roughness: 0.15, metalness: 0.7, envMapIntensity: 1.5 });
  const top = new THREE.MeshLambertMaterial({ color: 0xeceef0 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);

  interface Block { x: number; z: number; w: number; d: number; h: number; glass: boolean }
  const blocks: Block[] = [];
  const cell = 36;
  for (let gx = -11; gx <= 12; gx++) {
    for (let gz = -24; gz <= 9; gz++) {
      const x = gx * cell + (rand() - 0.5) * 10;
      const z = gz * cell + (rand() - 0.5) * 10;
      const w = 16 + rand() * 12;
      const d = 16 + rand() * 12;
      // Keep the playable corridor (and a margin around it) empty.
      if (x + w / 2 > -32 && x - w / 2 < 46 && z + d / 2 > -372 && z - d / 2 < 30) continue;
      if (rand() < 0.1) continue;
      const dx = Math.max(0, -32 - x, x - 46);
      const dz = Math.max(0, -372 - z, z - 30);
      const dist = Math.hypot(dx, dz);
      // Close neighbours stay near rooftop level; the skyline rises with distance.
      let topY = -55 + rand() * 60 + Math.min(1, dist / 260) * rand() * 150;
      if (rand() < 0.07) topY += 70 + rand() * 60;
      if (dist < 60) topY = Math.min(topY, 14);
      blocks.push({ x, z, w, d, h: topY - STREET_Y, glass: rand() < 0.3 });
    }
  }

  const dummy = new THREE.Object3D();
  const fill = (list: Block[], side: THREE.Material): void => {
    const mesh = new THREE.InstancedMesh(box, [side, side, top, top, side, side], list.length);
    list.forEach((b, i) => {
      dummy.position.set(b.x, STREET_Y, b.z);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  };
  fill(blocks.filter((b) => !b.glass), whiteSide);
  fill(blocks.filter((b) => b.glass), glassSide);

  // Rooftop clutter on the skyline: small white plant boxes and the odd red accent.
  const extras = blocks.filter(() => rand() < 0.55);
  const clutter = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), extras.length);
  const color = new THREE.Color();
  extras.forEach((b, i) => {
    const red = rand() < 0.22;
    dummy.position.set(b.x + (rand() - 0.5) * b.w * 0.4, STREET_Y + b.h, b.z + (rand() - 0.5) * b.d * 0.4);
    dummy.scale.set(3 + rand() * 5, red ? 1.5 + rand() * 2 : 2 + rand() * 4, 3 + rand() * 5);
    dummy.updateMatrix();
    clutter.setMatrixAt(i, dummy.matrix);
    clutter.setColorAt(i, color.set(red ? 0xe0111c : rand() < 0.5 ? 0xf2f3f5 : 0xbfc7cf));
  });
  clutter.instanceMatrix.needsUpdate = true;
  if (clutter.instanceColor) clutter.instanceColor.needsUpdate = true;
  clutter.frustumCulled = false;
  group.add(clutter);

  // Street level far below, mostly swallowed by the haze.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshLambertMaterial({ color: 0x9db3c9 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = STREET_Y;
  group.add(ground);

  group.userData.dispose = (): void => {
    facadeMap.dispose();
    glassMap.dispose();
    whiteSide.dispose();
    glassSide.dispose();
    top.dispose();
    box.dispose();
    (clutter.material as THREE.Material).dispose();
    ground.geometry.dispose();
    (ground.material as THREE.Material).dispose();
  };
  return group;
}
