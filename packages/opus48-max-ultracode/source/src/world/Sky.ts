import * as THREE from 'three';
import { PALETTE, RENDER } from '../core/constants';

export interface SkyHandles {
  /** Dome + clouds. Added to the scene and recentred on the camera each frame. */
  group: THREE.Group;
  /** Baked PMREM used as scene.environment (IBL + glass reflections). */
  environment: THREE.Texture;
  /** Normalised world-space direction pointing toward the sun. */
  sunDirection: THREE.Vector3;
  update(dt: number): void;
  dispose(): void;
}

const SUN_DIR = new THREE.Vector3(80, 120, 50).normalize();

/**
 * Builds the sky. The dome is a single unlit gradient sphere (BackSide) with a
 * procedural sun disc and halo in HDR so the bloom pass picks it up. One PMREM
 * is baked from a small copy of the dome for free sky-tinted IBL.
 */
export function createSky(renderer: THREE.WebGLRenderer): SkyHandles {
  const group = new THREE.Group();
  group.name = 'sky';

  // Visible runtime dome (large, depth-test off so it is never clipped).
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(RENDER.domeRadius, 32, 20),
    makeDomeMaterial(),
  );
  dome.material.depthWrite = false;
  dome.material.depthTest = false;
  dome.renderOrder = -1000;
  dome.frustumCulled = false;
  group.add(dome);

  // Clouds (REF-2): a few soft flat billboards drifting high up.
  const cloudTex = makeCloudTexture(256);
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    fog: true,
    toneMapped: false,
  });
  const cloudGeo = new THREE.PlaneGeometry(1, 1);
  const clouds: THREE.Mesh[] = [];
  const cloudSeeds = [
    [-380, 360, -300, 520],
    [260, 420, -520, 640],
    [-120, 390, 480, 700],
    [520, 440, 260, 580],
    [60, 470, -760, 820],
    [-640, 410, 120, 600],
  ];
  for (const [x, y, z, s] of cloudSeeds) {
    const m = new THREE.Mesh(cloudGeo, cloudMat);
    m.position.set(x, y, z);
    m.scale.set(s, s * 0.6, 1);
    m.rotation.x = -Math.PI / 2; // lie flat as a high cloud sheet
    m.rotation.z = (x + z) * 0.001;
    m.renderOrder = -900;
    m.frustumCulled = false;
    group.add(m);
    clouds.push(m);
  }

  // Bake a PMREM from a small copy of the dome (direction-only gradient, so a
  // tiny radius renders identically and stays inside the cube camera frustum).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const bakeScene = new THREE.Scene();
  const bakeDome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), makeDomeMaterial());
  bakeScene.add(bakeDome);
  const envRT = pmrem.fromScene(bakeScene, 0, 0.1, 100);
  const environment = envRT.texture;
  pmrem.dispose();
  bakeDome.geometry.dispose();
  (bakeDome.material as THREE.ShaderMaterial).dispose();

  let driftT = 0;
  return {
    group,
    environment,
    sunDirection: SUN_DIR.clone(),
    update(dt: number) {
      driftT += dt;
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        c.position.x += (6 + (i % 3) * 2) * dt * 0.1;
        if (c.position.x > 900) c.position.x -= 1800;
      }
    },
    dispose() {
      dome.geometry.dispose();
      (dome.material as THREE.ShaderMaterial).dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      cloudTex.dispose();
      environment.dispose();
    },
  };
}

function makeDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    fog: false,
    toneMapped: false,
    depthWrite: true,
    uniforms: {
      uZenith: { value: new THREE.Color(PALETTE.skyZenith) },
      uMid: { value: new THREE.Color(PALETTE.skyMid) },
      uHorizon: { value: new THREE.Color(PALETTE.skyHorizon) },
      uSunColor: { value: new THREE.Color('#FFF8EC') },
      uSunDir: { value: SUN_DIR.clone() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, -1.0, 1.0);
        float hh = pow(max(h, 0.0), 0.55);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.5, hh));
        col = mix(col, uZenith, smoothstep(0.35, 1.0, hh));
        // Soft wash just below the horizon rather than a hard seam.
        col = mix(col, uHorizon * 0.96, smoothstep(0.0, -0.18, h));
        // HDR sun disc + halo (feeds bloom).
        float d = max(dot(dir, normalize(uSunDir)), 0.0);
        float disc = smoothstep(0.9977, 0.9993, d);
        float halo = pow(d, 220.0) * 0.6 + pow(d, 24.0) * 0.12;
        col += uSunColor * (disc * 2.4 + halo);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/** Soft radial white blob for cloud billboards. */
function makeCloudTexture(size: number): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  // Build a lumpy cloud from a few overlapping soft radial blobs.
  ctx.clearRect(0, 0, size, size);
  const blobs = 7;
  for (let i = 0; i < blobs; i++) {
    const cx = size * (0.3 + 0.4 * Math.random());
    const cy = size * (0.35 + 0.3 * Math.random());
    const r = size * (0.12 + 0.16 * Math.random());
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
