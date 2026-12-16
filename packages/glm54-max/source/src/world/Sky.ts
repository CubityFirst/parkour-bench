/**
 * Sky - a procedural sky dome (gradient + sun + drifting clouds) that also
 * doubles as the environment map source, so glass and white surfaces pick up
 * the same blue light that the player sees.
 */

import * as THREE from 'three';

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
uniform vec3 uSunDir;
uniform float uTime;
varying vec3 vDir;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float h = d.y;

  vec3 zenith = vec3(0.17, 0.46, 0.95);
  vec3 horizon = vec3(0.80, 0.90, 1.00);
  vec3 col = mix(horizon, zenith, pow(clamp(h, 0.0, 1.0), 0.55));
  // Below the horizon everything dissolves into haze.
  col = mix(col, vec3(0.74, 0.82, 0.92), smoothstep(0.0, -0.2, h));

  float s = max(dot(d, uSunDir), 0.0);
  col += vec3(1.0, 0.96, 0.88) * (pow(s, 1500.0) * 4.0 + pow(s, 10.0) * 0.14);

  if (h > 0.0) {
    vec2 uv = d.xz / (h + 0.14) * 1.4 + vec2(uTime * 0.0045, uTime * 0.002);
    float n = fbm(uv * 1.1);
    float cov = smoothstep(0.50, 0.72, n);
    float shade = fbm(uv * 1.1 + vec2(0.2, 0.12));
    vec3 cloud = mix(vec3(0.78, 0.84, 0.94), vec3(1.08, 1.08, 1.06), shade);
    float fade = smoothstep(0.0, 0.14, h) * (1.0 - 0.45 * smoothstep(0.8, 1.0, h));
    col = mix(col, cloud, cov * fade);
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

export class Sky {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  readonly sunDirection = new THREE.Vector3(0.42, 0.78, 0.36).normalize();
  /** Linear colour of the horizon haze; used as the fog colour. */
  readonly horizonColor = new THREE.Color(0.8, 0.9, 1.0);

  constructor() {
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uSunDir: { value: this.sunDirection },
        uTime: { value: 0 },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: true,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
  }

  update(cameraPosition: THREE.Vector3, time: number): void {
    this.mesh.position.copy(cameraPosition);
    this.material.uniforms.uTime.value = time;
  }

  /** Renders the sky into a PMREM environment map for reflections and ambient light. */
  buildEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const scene = new THREE.Scene();
    const probe = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), this.material);
    scene.add(probe);
    const target = pmrem.fromScene(scene, 0, 0.1, 400);
    probe.geometry.dispose();
    pmrem.dispose();
    return target.texture;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
