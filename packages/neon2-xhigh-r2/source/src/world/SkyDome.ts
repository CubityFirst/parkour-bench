import * as THREE from 'three';

export interface SkySystem {
  mesh: THREE.Mesh;
  sunDirection: THREE.Vector3;
  update: (cameraPos: THREE.Vector3) => void;
  createEnvironmentMap: (renderer: THREE.WebGLRenderer) => THREE.Texture;
  dispose: () => void;
}

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDirection;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldDirection = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vWorldDirection;

  // Lightweight smooth procedural cloud noise
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = p * 2.04 + vec2(13.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDirection);
    float y = dir.y;

    // Bright architectural blue sky gradient matching sunlit coastal metropolis
    vec3 zenithColor = vec3(0.08, 0.42, 0.84);
    vec3 midSkyColor = vec3(0.24, 0.65, 0.96);
    vec3 horizonColor = vec3(0.80, 0.92, 0.99);
    vec3 nadirColor = vec3(0.68, 0.83, 0.94);

    vec3 sky;
    if (y >= 0.0) {
      float t1 = smoothstep(0.0, 0.28, y);
      float t2 = smoothstep(0.22, 0.88, y);
      sky = mix(horizonColor, midSkyColor, t1);
      sky = mix(sky, zenithColor, t2);
    } else {
      sky = mix(horizonColor, nadirColor, smoothstep(0.0, -0.35, y));
    }

    // Soft bright cumulus cloud deck near horizon and mid-sky
    if (y > 0.015) {
      vec2 cloudUV = dir.xz / (y + 0.16) * 0.55;
      float n = fbm(cloudUV + vec2(1.8, -0.7));
      float n2 = fbm(cloudUV * 2.1 - vec2(4.2, 2.3));
      float cloud = smoothstep(0.48, 0.78, n * 0.75 + n2 * 0.35);
      // Fade clouds softly right at the horizon and high zenith
      float band = smoothstep(0.02, 0.12, y) * (1.0 - smoothstep(0.32, 0.75, y));
      float cloudAlpha = cloud * band * 0.72;
      vec3 cloudColor = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.99, 0.97), clamp(dot(dir, uSunDir) * 0.5 + 0.5, 0.0, 1.0));
      sky = mix(sky, cloudColor, cloudAlpha);
    }

    // Sun halo and crisp disc
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 12.0) * 0.26 + pow(sunDot, 80.0) * 0.45;
    float disc = smoothstep(0.9982, 0.9994, sunDot) * 1.4;
    sky += vec3(1.0, 0.98, 0.92) * (halo + disc);

    // Luminous atmospheric horizon scatter
    float horizonGlow = pow(1.0 - abs(y), 7.0) * 0.22;
    sky += vec3(0.88, 0.96, 1.0) * horizonGlow;

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createSkySystem(): SkySystem {
  // High bright angled daylight sun casting crisp diagonal architectural shadows
  const sunDirection = new THREE.Vector3(-0.56, 0.64, -0.46).normalize();

  const geometry = new THREE.SphereGeometry(950, 32, 24);
  const material = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms: {
      uSunDir: { value: sunDirection.clone() },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;

  return {
    mesh,
    sunDirection,
    update(cameraPos: THREE.Vector3) {
      mesh.position.copy(cameraPos);
    },
    createEnvironmentMap(renderer: THREE.WebGLRenderer): THREE.Texture {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const envScene = new THREE.Scene();
      const envGeo = new THREE.SphereGeometry(50, 24, 16);
      const envMesh = new THREE.Mesh(envGeo, material);
      envScene.add(envMesh);
      const rt = pmrem.fromScene(envScene, 0.03);
      envGeo.dispose();
      pmrem.dispose();
      return rt.texture;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
