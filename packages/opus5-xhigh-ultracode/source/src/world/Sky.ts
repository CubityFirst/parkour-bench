import { BackSide, Color, Group, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { PALETTE } from './Palette';

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Sky, sun and clouds in one shader. The clouds are projected onto a virtual
 * plane above the camera, which gives them correct perspective towards the
 * horizon - something flat cloud quads cannot do when you are 60 m up.
 */
const fragmentShader = /* glsl */ `
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.06;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Deep blue overhead fading to a bright, slightly washed-out horizon.
    vec3 col = mix(uHorizon, uZenith, pow(h, 0.42));

    float sun = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sun, 900.0) * 3.0;
    col += uSunColor * pow(sun, 9.0) * 0.26;
    col += uSunColor * pow(sun, 2.0) * 0.08;

    // --- clouds ---------------------------------------------------------
    if (dir.y > 0.012) {
      // Clouds live on a virtual plane above the player, so the dome direction
      // is projected onto it. The scale matters more than it looks: too small
      // and the whole visible sky lands inside a single noise cell, which
      // reads as flat overcast (or, past the threshold, as no clouds at all).
      // At 1.1 the horizon-to-zenith span crosses several cells.
      vec2 uv = dir.xz / dir.y * 1.1;
      uv += vec2(uTime * 0.006, uTime * 0.0022);
      float n = fbm(uv * 1.5) * 0.74 + fbm(uv * 3.7 + 11.3) * 0.26;
      // Thresholds chosen against the measured distribution of n over the
      // dome (median ~0.44) for roughly a quarter cloud cover.
      float cover = smoothstep(0.45, 0.65, n);
      // Fade them out towards the horizon so the band does not turn to mush.
      cover *= smoothstep(0.05, 0.40, dir.y);
      float shade = smoothstep(0.47, 0.68, n);
      vec3 cloud = mix(vec3(0.80, 0.85, 0.91), vec3(1.0, 0.99, 0.96), shade);
      cloud += uSunColor * pow(sun, 3.0) * 0.18;
      col = mix(col, cloud, cover * 0.82);
    }

    // Lift the last few degrees above the skyline so the city melts into haze.
    col = mix(col, uHorizon * 1.04, smoothstep(0.08, -0.08, dir.y));
    gl_FragColor = vec4(col, 1.0);
  }
`;

export class Sky {
  readonly group = new Group();
  readonly sunDirection = new Vector3(-0.38, 0.66, 0.65).normalize();
  private material: ShaderMaterial;
  private geometry: SphereGeometry;
  private time = 0;

  constructor() {
    this.geometry = new SphereGeometry(2600, 40, 24);
    this.material = new ShaderMaterial({
      uniforms: {
        uHorizon: { value: new Color(0xdfeffc) },
        uZenith: { value: new Color(PALETTE.skyHigh) },
        uSunDir: { value: this.sunDirection.clone() },
        uSunColor: { value: new Color(0xfff1d8) },
        uTime: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      side: BackSide,
      depthWrite: false,
      fog: false,
    });
    const dome = new Mesh(this.geometry, this.material);
    dome.frustumCulled = false;
    dome.renderOrder = -1000;
    this.group.add(dome);
  }

  update(dt: number): void {
    this.time += dt;
    this.material.uniforms.uTime.value = this.time;
  }

  /** Keeps the dome centred on the camera so it never gets clipped. */
  follow(x: number, z: number): void {
    this.group.position.set(x, 0, z);
  }

  dispose(): void {
    this.material.dispose();
    this.geometry.dispose();
    this.group.clear();
  }
}
