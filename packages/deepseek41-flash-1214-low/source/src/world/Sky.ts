import * as THREE from 'three';
import { createCloudTexture, mulberry32 } from './Materials';

/** Direction from the scene toward the sun (upper-left, slightly behind the runner). */
export const SUN_DIRECTION = new THREE.Vector3(-0.46, 0.72, 0.52).normalize();

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uBelowColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDirection;
  varying vec3 vDirection;

  void main() {
    vec3 dir = normalize(vDirection);
    float height = max(dir.y, 0.0);
    float horizonMix = pow(1.0 - height, 2.1);
    vec3 color = mix(uTopColor, uHorizonColor, horizonMix);
    color = mix(color, uBelowColor, smoothstep(0.0, -0.18, dir.y));

    // Bright, sunny atmospheric scattering around the sun.
    float sunDot = max(dot(dir, uSunDirection), 0.0);
    color += uSunColor * pow(sunDot, 1500.0) * 3.2;
    color += uSunColor * pow(sunDot, 64.0) * 0.36;
    color += uSunColor * pow(sunDot, 6.0) * 0.10;

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function linearColor(hex: string): THREE.Color {
  return new THREE.Color(hex).convertSRGBToLinear();
}

export class SkySystem {
  readonly mesh: THREE.Mesh;
  readonly sunDirection = SUN_DIRECTION.clone();
  private readonly clouds: THREE.Sprite[] = [];

  constructor(scene: THREE.Scene) {
    const material = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uTopColor: { value: linearColor('#166fe4') },
        uHorizonColor: { value: linearColor('#cdefff') },
        uBelowColor: { value: linearColor('#b6dcec') },
        uSunColor: { value: linearColor('#fff3d2') },
        uSunDirection: { value: this.sunDirection.clone() },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      // Keep the sky in its intended vivid azure instead of letting filmic
      // tone mapping wash the upper atmosphere toward slate grey.
      toneMapped: false,
    });

    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), material);
    this.mesh.renderOrder = -100;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);

    this.addClouds(scene);
  }

  /** Call once per frame while in gameplay; the dome is always centered on the camera. */
  follow(camera: THREE.Camera): void {
    this.mesh.position.copy(camera.position);
  }

  private addClouds(scene: THREE.Scene): void {
    const textures = [createCloudTexture(1), createCloudTexture(2), createCloudTexture(3)];
    const rnd = mulberry32(9081);
    const cloudMaterial = (variant: number, opacity: number): THREE.SpriteMaterial =>
      new THREE.SpriteMaterial({
        map: textures[variant % textures.length],
        transparent: true,
        opacity,
        depthWrite: false,
        depthTest: true,
        fog: false,
        toneMapped: false,
      });

    // A ring of soft cumulus clouds around the horizon, denser ahead of the course.
    const specs: Array<[number, number, number, number, number, number]> = [
      [-230, 118, -380, 230, 86, 0.86],
      [-70, 150, -470, 270, 96, 0.8],
      [150, 125, -430, 210, 78, 0.84],
      [310, 140, -330, 240, 92, 0.78],
      [-380, 100, -260, 190, 70, 0.7],
      [60, 88, -520, 170, 52, 0.6],
      [-130, 170, -260, 150, 48, 0.55],
      [260, 105, -120, 180, 58, 0.62],
      [-300, 128, 40, 220, 74, 0.66],
      [90, 135, 250, 240, 78, 0.66],
      [-140, 95, 340, 210, 64, 0.6],
      [430, 120, -60, 200, 66, 0.65],
    ];

    specs.forEach(([x, y, z, w, h, opacity], index) => {
      const sprite = new THREE.Sprite(cloudMaterial(index + Math.floor(rnd() * 3), opacity));
      sprite.position.set(x, y, z);
      sprite.scale.set(w, h, 1);
      sprite.renderOrder = -90;
      scene.add(sprite);
      this.clouds.push(sprite);
    });
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    for (const c of this.clouds) {
      c.parent?.remove(c);
      (c.material as THREE.Material).dispose();
    }
  }
}

/**
 * Builds a tiny reflection environment (sky + sun + pale ground) so glass and
 * painted metal pick up believable blue reflections without any external HDR.
 */
export function createSkyEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(
    new THREE.SphereGeometry(100, 32, 16),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uTopColor: { value: linearColor('#0d5bd6') },
        uHorizonColor: { value: linearColor('#d7f1ff') },
        uBelowColor: { value: linearColor('#7f98aa') },
        uSunColor: { value: linearColor('#fff6de') },
        uSunDirection: { value: SUN_DIRECTION.clone() },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  envScene.add(envSky);

  // A few big bright/dark slabs give the reflection some architectural structure.
  const lightSlab = new THREE.Mesh(
    new THREE.BoxGeometry(80, 60, 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  lightSlab.position.set(-35, 22, -62);
  envScene.add(lightSlab);
  const darkSlab = new THREE.Mesh(
    new THREE.BoxGeometry(60, 44, 2),
    new THREE.MeshBasicMaterial({ color: 0x1d3c59 }),
  );
  darkSlab.position.set(48, 6, -56);
  envScene.add(darkSlab);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();
  const target = pmrem.fromScene(envScene, 0.035, 0.1, 500);
  pmrem.dispose();
  envSky.geometry.dispose();
  (envSky.material as THREE.Material).dispose();
  lightSlab.geometry.dispose();
  (lightSlab.material as THREE.Material).dispose();
  darkSlab.geometry.dispose();
  (darkSlab.material as THREE.Material).dispose();
  return target.texture;
}
