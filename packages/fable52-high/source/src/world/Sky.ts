import * as THREE from 'three';
import { createCloudTexture, mulberry, PALETTE } from './Materials';

/** Direction from the world toward the sun (south-west, fairly high). */
export const SUN_DIRECTION = new THREE.Vector3(-0.52, 0.74, 0.43).normalize();

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * p;
    gl_Position.z = gl_Position.w; // always at the far plane
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 zenith;
  uniform vec3 mid;
  uniform vec3 horizon;
  uniform vec3 sunDir;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, -0.2, 1.0);
    vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, h));
    col = mix(col, zenith, smoothstep(0.2, 0.95, h));
    col = mix(col, horizon * 0.97, smoothstep(0.0, -0.18, d.y));
    float s = max(dot(d, sunDir), 0.0);
    col += vec3(1.0, 0.96, 0.86) * (pow(s, 900.0) * 4.0 + pow(s, 48.0) * 0.32 + pow(s, 6.0) * 0.1);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Sky {
  readonly group = new THREE.Group();
  private readonly dome: THREE.Mesh;
  private readonly clouds: THREE.Mesh[] = [];
  private readonly disposables: { dispose(): void }[] = [];

  constructor() {
    const domeGeo = new THREE.SphereGeometry(1, 32, 16);
    const domeMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        zenith: { value: new THREE.Color(0x1f6fd8) },
        mid: { value: new THREE.Color(0x5aa7ee) },
        horizon: { value: new THREE.Color(PALETTE.haze) },
        sunDir: { value: SUN_DIRECTION.clone() },
      },
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
    });
    this.dome = new THREE.Mesh(domeGeo, domeMat);
    this.dome.scale.setScalar(1800);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    this.group.add(this.dome);
    this.disposables.push(domeGeo, domeMat);

    // A scattering of soft clouds low on the horizon.
    const rand = mulberry(9001);
    const cloudGeo = new THREE.PlaneGeometry(1, 1);
    this.disposables.push(cloudGeo);
    const textures = [createCloudTexture(3), createCloudTexture(8), createCloudTexture(15)];
    const materials = textures.map((map) => {
      const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, opacity: 0.92 });
      this.disposables.push(map, m);
      return m;
    });
    for (let i = 0; i < 20; i++) {
      const azimuth = rand() * Math.PI * 2;
      const elevation = 0.07 + rand() * 0.34;
      const radius = 1500;
      const cloud = new THREE.Mesh(cloudGeo, materials[i % materials.length]);
      cloud.position.set(
        Math.cos(azimuth) * Math.cos(elevation) * radius,
        Math.sin(elevation) * radius,
        Math.sin(azimuth) * Math.cos(elevation) * radius,
      );
      const width = 480 + rand() * 620;
      cloud.scale.set(width, width * (0.3 + rand() * 0.14), 1);
      cloud.lookAt(0, 0, 0);
      cloud.renderOrder = -9;
      cloud.frustumCulled = false;
      this.clouds.push(cloud);
      this.group.add(cloud);
    }
  }

  /** Keeps the sky centred on the camera so it reads as infinitely far away. */
  follow(position: THREE.Vector3): void {
    this.group.position.copy(position);
  }

  /** Bakes the sky into an environment map for glass reflections. */
  createEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
    const scene = new THREE.Scene();
    const dome = this.dome.clone();
    dome.scale.setScalar(50);
    scene.add(dome);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(scene, 0, 0.1, 100);
    pmrem.dispose();
    this.disposables.push(target);
    return target.texture;
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
