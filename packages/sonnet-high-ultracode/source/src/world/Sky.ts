import * as THREE from 'three';

/** Palette shared by sky, fog and skyline so distant buildings melt into the haze. */
export const PALETTE = {
  horizon: new THREE.Color('#cfe5f6'),
  mid: new THREE.Color('#7fb7ec'),
  top: new THREE.Color('#2a74da'),
  sunDir: new THREE.Vector3(-0.42, 0.72, -0.55).normalize(),
  sunColor: new THREE.Color('#fff2d8'),
  fogDensity: 0.00115,
};

const vertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * p;
    // Push to the far plane so the dome is always behind everything.
    gl_Position.z = gl_Position.w * 0.99999;
  }
`;

const fragment = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uHorizon;
  uniform vec3 uMid;
  uniform vec3 uTop;
  uniform vec3 uSun;
  uniform vec3 uSunColor;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(17.1, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
    col = mix(col, uTop, smoothstep(0.16, 0.85, h));

    float s = max(dot(d, uSun), 0.0);
    col += uSunColor * (pow(s, 900.0) * 6.0 + pow(s, 14.0) * 0.16);

    // Big soft cumulus: noise on a plane projected from the view direction.
    if (d.y > 0.01) {
      vec2 uv = d.xz / (d.y + 0.2) * 0.9 + vec2(3.7, 1.3);
      float n = fbm(uv * 1.15);
      float cover = smoothstep(0.50, 0.86, n);
      float edge = smoothstep(0.50, 0.62, n);
      // Lit tops, slightly blue-grey undersides.
      float shade = 0.82 + 0.18 * smoothstep(0.5, 0.95, fbm(uv * 2.2 + 4.0));
      vec3 cloud = mix(vec3(0.80, 0.88, 0.98), vec3(1.0), shade * 0.9 + (1.0 - edge) * 0.0);
      float fade = smoothstep(0.015, 0.2, d.y);
      col = mix(col, cloud, cover * fade * 0.92);
      // faint high cirrus streaks
      float c2 = fbm(vec2(uv.x * 0.6, uv.y * 3.2) + 11.0);
      col = mix(col, vec3(1.0), smoothstep(0.55, 0.9, c2) * 0.22 * fade * smoothstep(0.2, 0.6, d.y));
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    toneMapped: false,
    uniforms: {
      uHorizon: { value: PALETTE.horizon },
      uMid: { value: PALETTE.mid },
      uTop: { value: PALETTE.top },
      uSun: { value: PALETTE.sunDir },
      uSunColor: { value: PALETTE.sunColor },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
  });
}

export interface Sky {
  mesh: THREE.Mesh;
  /** Image-based light generated from the sky, for ambient and glass reflections. */
  environment: THREE.Texture;
  dispose(): void;
}

export function createSky(renderer: THREE.WebGLRenderer): Sky {
  const geometry = new THREE.SphereGeometry(1, 40, 20);
  const material = createSkyMaterial();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.setScalar(1000);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;

  // Bake an environment map from a separate scene that only holds the dome.
  const envScene = new THREE.Scene();
  const envMesh = new THREE.Mesh(geometry, createSkyMaterial());
  envMesh.scale.setScalar(10);
  envScene.add(envMesh);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.02);
  pmrem.dispose();
  (envMesh.material as THREE.Material).dispose();

  return {
    mesh,
    environment: target.texture,
    dispose() {
      geometry.dispose();
      material.dispose();
      target.dispose();
    },
  };
}
