import * as THREE from 'three';

export interface SkyAndLightsRig {
  sunLight: THREE.DirectionalLight;
  skyMesh: THREE.Mesh;
  update: (focusPos: THREE.Vector3, elapsedTime: number) => void;
  dispose: () => void;
}

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDirection;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDirection = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec3 vWorldDirection;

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
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDirection);
    float elev = clamp(dir.y, -0.2, 1.0);

    // Bright minimalist azure sky fading to luminous misty horizon
    vec3 zenithCol = vec3(0.09, 0.45, 0.88);
    vec3 midSkyCol = vec3(0.32, 0.68, 0.97);
    vec3 horizonCol = vec3(0.84, 0.93, 0.99);
    vec3 lowerHazeCol = vec3(0.76, 0.87, 0.95);

    vec3 sky = mix(horizonCol, midSkyCol, smoothstep(0.0, 0.28, max(0.0, elev)));
    sky = mix(sky, zenithCol, smoothstep(0.24, 0.86, max(0.0, elev)));
    if (elev < 0.0) {
      sky = mix(horizonCol, lowerHazeCol, smoothstep(0.0, -0.18, elev));
    }

    // Soft sunlit cumulus clouds above horizon
    if (elev > 0.02) {
      vec2 cloudUv = dir.xz / (elev + 0.22) * 1.15 + vec2(uTime * 0.004, -uTime * 0.002);
      float n = fbm(cloudUv);
      float cloud = smoothstep(0.50, 0.78, n) * smoothstep(0.02, 0.22, elev) * (1.0 - smoothstep(0.65, 0.96, elev));
      vec3 cloudColor = mix(vec3(0.95, 0.98, 1.0), vec3(1.0, 0.99, 0.95), 0.35);
      sky = mix(sky, cloudColor, cloud * 0.78);
    }

    // Sun glow & crisp solar disc
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunHalo = pow(sunDot, 10.0) * 0.28 + pow(sunDot, 72.0) * 0.45;
    float sunDisc = smoothstep(0.9985, 0.9996, sunDot);
    sky += vec3(1.0, 0.96, 0.88) * sunHalo;
    sky += vec3(1.0, 0.99, 0.94) * sunDisc * 1.4;

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createSkyAndLights(scene: THREE.Scene): SkyAndLightsRig {
  const sunDir = new THREE.Vector3(0.48, 0.76, -0.44).normalize();

  // Atmospheric sunlit haze
  scene.fog = new THREE.Fog(0xd0e6f8, 130, 560);

  // Procedural sky dome
  const skyGeo = new THREE.SphereGeometry(950, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uTime: { value: 0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  // Crisp bright hemisphere ambient (vivid sky blue from top, cool sunlit concrete bounce below)
  const hemiLight = new THREE.HemisphereLight(0x9bd2ff, 0xc7d5e2, 1.15);
  hemiLight.position.set(0, 120, 0);
  scene.add(hemiLight);

  // Primary directional sunlight with dynamic player-following shadow frustum
  const sunLight = new THREE.DirectionalLight(0xfffaf0, 2.55);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 230;
  const shadowExtent = 54;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.035;

  const sunOffset = sunDir.clone().multiplyScalar(95);
  sunLight.position.copy(sunOffset);
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Cool sky fill light from opposite direction so shaded faces retain architectural crispness
  const fillLight = new THREE.DirectionalLight(0xb5dcff, 0.45);
  fillLight.position.set(-60, 45, 70);
  scene.add(fillLight);

  // Texel snapping grid size prevents shadow shimmer while moving
  const texelSnap = (shadowExtent * 2) / 2048;

  const update = (focusPos: THREE.Vector3, elapsedTime: number): void => {
    skyMat.uniforms.uTime.value = elapsedTime;
    skyMesh.position.copy(focusPos);

    const sx = Math.round(focusPos.x / texelSnap) * texelSnap;
    const sy = Math.round(focusPos.y / texelSnap) * texelSnap;
    const sz = Math.round(focusPos.z / texelSnap) * texelSnap;

    sunLight.target.position.set(sx, sy, sz);
    sunLight.position.set(sx + sunOffset.x, sy + sunOffset.y, sz + sunOffset.z);
    sunLight.target.updateMatrixWorld();
  };

  return {
    sunLight,
    skyMesh,
    update,
    dispose: () => {
      skyGeo.dispose();
      skyMat.dispose();
    },
  };
}
