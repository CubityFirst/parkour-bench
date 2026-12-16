import * as THREE from 'three';
import { concreteTexture, glassTexture } from './Materials';

export interface CityResult {
  group: THREE.Group;
  sky: THREE.Mesh;
  sunDir: THREE.Vector3;
  environment: THREE.Texture;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Background skyline: two instanced meshes (glass + white towers), a
 * gradient sky dome, soft billboard clouds and a PMREM environment map so
 * the glazing has something to reflect. Nothing here collides.
 */
export function buildCity(renderer: THREE.WebGLRenderer): CityResult {
  const group = new THREE.Group();
  const sunDir = new THREE.Vector3(0.45, 0.72, 0.35).normalize();

  // --- sky dome -----------------------------------------------------------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zenith: { value: new THREE.Color(0x2f8fe6) },
      horizon: { value: new THREE.Color(0xdfeaf5) },
      sunDir: { value: sunDir },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(horizon, zenith, pow(h, 0.55));
        float sun = max(dot(normalize(vDir), sunDir), 0.0);
        col += vec3(1.0, 0.95, 0.85) * (pow(sun, 350.0) * 1.2 + pow(sun, 24.0) * 0.16);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(650, 32, 16), skyMat);
  sky.frustumCulled = false;

  // Environment map baked from the sky alone (cheap, one-time).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyScene = new THREE.Scene();
  skyScene.add(sky);
  const environment = pmrem.fromScene(skyScene, 0, 0.1, 1000).texture;
  pmrem.dispose();
  group.add(sky);

  // --- clouds -------------------------------------------------------------
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = cloudCanvas.height = 128;
  const cctx = cloudCanvas.getContext('2d')!;
  for (let i = 0; i < 7; i++) {
    const x = 24 + Math.random() * 80;
    const y = 44 + Math.random() * 40;
    const r = 16 + Math.random() * 22;
    const g = cctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    cctx.fillStyle = g;
    cctx.fillRect(0, 0, 128, 128);
  }
  const cloudTex = new THREE.CanvasTexture(cloudCanvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;
  const cloudMat = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.9, fog: false, depthWrite: false });
  for (let i = 0; i < 14; i++) {
    const sprite = new THREE.Sprite(cloudMat);
    const angle = rand(0, Math.PI * 2);
    const radius = rand(220, 520);
    sprite.position.set(Math.cos(angle) * radius, rand(120, 200), Math.sin(angle) * radius);
    const s = rand(70, 150);
    sprite.scale.set(s, s * 0.42, 1);
    group.add(sprite);
  }

  // --- instanced towers ---------------------------------------------------
  const inCorridor = (x: number, z: number) => Math.abs(x) < 30 && z > -45 && z < 205;

  const place = (count: number, mesh: THREE.InstancedMesh, minH: number, maxH: number) => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < count * 30) {
      const angle = rand(0, Math.PI * 2);
      const radius = rand(65, 430);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius + 80;
      if (inCorridor(x, z)) continue;
      const w = rand(10, 26);
      const d = rand(10, 26);
      const h = rand(minH, maxH) * (radius > 250 ? 1.35 : 1);
      pos.set(x, h / 2, z);
      scl.set(w, h, d);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() < 0.8 ? 0 : rand(0, Math.PI));
      m.compose(pos, q, scl);
      mesh.setMatrixAt(placed, m);
      placed++;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
  };

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const glassMap = glassTexture();
  glassMap.repeat.set(2, 4);
  const glassMat = new THREE.MeshStandardMaterial({
    map: glassMap,
    metalness: 0.6,
    roughness: 0.2,
    envMapIntensity: 1.1,
  });
  const concreteMap = concreteTexture();
  concreteMap.repeat.set(2, 4);
  const whiteMat = new THREE.MeshStandardMaterial({ map: concreteMap, roughness: 0.9 });

  place(95, new THREE.InstancedMesh(boxGeo, glassMat, 95), 25, 85);
  place(75, new THREE.InstancedMesh(boxGeo, whiteMat, 75), 18, 60);

  // A few rooftop details on the nearest background towers.
  const detailMat = new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: 0.9 });
  const details = new THREE.InstancedMesh(boxGeo, detailMat, 60);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 60; i++) {
    const angle = rand(0, Math.PI * 2);
    const radius = rand(65, 180);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius + 80;
    if (inCorridor(x, z)) {
      m.makeScale(0.001, 0.001, 0.001);
      details.setMatrixAt(i, m);
      continue;
    }
    m.makeScale(rand(2, 5), rand(1.5, 4), rand(2, 5));
    m.setPosition(x, rand(30, 70), z);
    details.setMatrixAt(i, m);
  }
  details.instanceMatrix.needsUpdate = true;
  group.add(details);

  return { group, sky, sunDir, environment };
}
