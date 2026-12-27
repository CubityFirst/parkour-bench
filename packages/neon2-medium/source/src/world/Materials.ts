import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createConcreteTexture(baseColor: string, seamColor: string, grainStrength: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural concrete slab grid (4x4 panels)
  ctx.strokeStyle = seamColor;
  ctx.lineWidth = 2;
  const step = 128;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Subtle surface micro-grain so rooftops feel tactile under bright sun
  const img = ctx.getImageData(0, 0, 512, 512);
  const data = img.data;
  let seed = 1337;
  for (let i = 0; i < data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const n = ((seed / 2147483647) - 0.5) * grainStrength;
    data[i] = Math.min(255, Math.max(0, data[i] + n));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + n));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createGrateTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1b2028';
  ctx.fillRect(0, 0, 256, 256);

  // Metallic industrial grid cells
  const cell = 32;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      ctx.fillStyle = '#2d3642';
      ctx.fillRect(x + 4, y + 4, cell - 8, cell - 8);
      ctx.fillStyle = '#0e1217';
      ctx.fillRect(x + 7, y + 7, cell - 14, cell - 14);
    }
  }
  ctx.strokeStyle = '#5a6573';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createWallRunTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#e62229';
  ctx.fillRect(0, 0, 512, 512);

  // Crisp architectural ribs and subtle directional chevrons
  ctx.fillStyle = '#cc1b22';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 512, 4);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let x = 32; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 210);
    ctx.lineTo(x + 42, 256);
    ctx.lineTo(x, 302);
    ctx.lineTo(x + 22, 302);
    ctx.lineTo(x + 64, 256);
    ctx.lineTo(x + 22, 210);
    ctx.closePath();
    ctx.fill();
  }

  // White top & bottom architectural trim bands
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 494, 512, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createBuildingFacadeTexture(
  wallColor: string,
  windowColor: string,
  accentColor: string | null
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 256, 512);

  const floorHeight = 32;
  for (let y = 0; y < 512; y += floorHeight) {
    // Horizontal ribbon window band
    ctx.fillStyle = windowColor;
    ctx.fillRect(0, y + 6, 256, 18);

    // Subtle sky reflection sheen inside glass
    ctx.fillStyle = 'rgba(170, 220, 255, 0.16)';
    ctx.fillRect(0, y + 6, 256, 7);

    // Vertical mullions
    ctx.fillStyle = wallColor;
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x, y + 6, 4, 18);
    }
  }

  if (accentColor) {
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, 256, 36);
    ctx.fillRect(0, 256, 256, 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export interface MaterialPalette {
  rooftopWhite: THREE.MeshStandardMaterial;
  concreteWall: THREE.MeshStandardMaterial;
  concreteTrim: THREE.MeshStandardMaterial;
  darkConcrete: THREE.MeshStandardMaterial;
  floorGrate: THREE.MeshStandardMaterial;
  redAccent: THREE.MeshStandardMaterial;
  redRamp: THREE.MeshStandardMaterial;
  redWallRun: THREE.MeshStandardMaterial;
  redPipe: THREE.MeshStandardMaterial;
  ductMetal: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  glassBlue: THREE.MeshPhysicalMaterial;
  flagOrange: THREE.MeshStandardMaterial;
  accentBlue: THREE.MeshStandardMaterial;
  accentAmber: THREE.MeshStandardMaterial;
  checkpointIdle: THREE.MeshStandardMaterial;
  checkpointActive: THREE.MeshStandardMaterial;
  finishBeacon: THREE.MeshStandardMaterial;
  facadeLight: THREE.MeshStandardMaterial;
  facadeGlass: THREE.MeshStandardMaterial;
  facadeOrangeBand: THREE.MeshStandardMaterial;
  facadeBlueBand: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialPalette(): MaterialPalette {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const roofTex = trackTex(createConcreteTexture('#f6f8fb', '#dce3ec', 9));
  roofTex.repeat.set(4, 4);

  const wallTex = trackTex(createConcreteTexture('#eef2f6', '#d3dce6', 7));
  wallTex.repeat.set(2, 2);

  const grateTex = trackTex(createGrateTexture());
  grateTex.repeat.set(2, 2);

  const wallRunTex = trackTex(createWallRunTexture());
  wallRunTex.repeat.set(3, 1);

  const facadeLightTex = trackTex(createBuildingFacadeTexture('#e8eef5', '#2a4563', null));
  facadeLightTex.repeat.set(2, 4);

  const facadeGlassTex = trackTex(createBuildingFacadeTexture('#9fc4df', '#1f4b78', null));
  facadeGlassTex.repeat.set(2, 5);

  const facadeOrangeTex = trackTex(createBuildingFacadeTexture('#e6edf4', '#2c4159', '#eb7a1c'));
  facadeOrangeTex.repeat.set(2, 4);

  const facadeBlueTex = trackTex(createBuildingFacadeTexture('#dde7f0', '#243e5c', '#1c63c7'));
  facadeBlueTex.repeat.set(2, 4);

  const palette: MaterialPalette = {
    rooftopWhite: trackMat(
      new THREE.MeshStandardMaterial({
        map: roofTex,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.04,
      })
    ),
    concreteWall: trackMat(
      new THREE.MeshStandardMaterial({
        map: wallTex,
        color: 0xf4f7fa,
        roughness: 0.85,
        metalness: 0.05,
      })
    ),
    concreteTrim: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd4df,
        roughness: 0.72,
        metalness: 0.12,
      })
    ),
    darkConcrete: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b4450,
        roughness: 0.88,
        metalness: 0.15,
      })
    ),
    floorGrate: trackMat(
      new THREE.MeshStandardMaterial({
        map: grateTex,
        roughness: 0.45,
        metalness: 0.65,
      })
    ),
    redAccent: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe81e25,
        emissive: 0x3b0508,
        emissiveIntensity: 0.35,
        roughness: 0.38,
        metalness: 0.15,
      })
    ),
    redRamp: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf01c24,
        emissive: 0x450608,
        emissiveIntensity: 0.4,
        roughness: 0.34,
        metalness: 0.12,
      })
    ),
    redWallRun: trackMat(
      new THREE.MeshStandardMaterial({
        map: wallRunTex,
        emissive: 0x3a0508,
        emissiveIntensity: 0.3,
        roughness: 0.42,
        metalness: 0.1,
      })
    ),
    redPipe: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe62028,
        roughness: 0.3,
        metalness: 0.45,
      })
    ),
    ductMetal: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd0d8e2,
        roughness: 0.42,
        metalness: 0.52,
      })
    ),
    darkSteel: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x262e38,
        roughness: 0.4,
        metalness: 0.72,
      })
    ),
    glassBlue: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x7bc2eb,
        roughness: 0.12,
        metalness: 0.15,
        transmission: 0.35,
        opacity: 0.78,
        transparent: true,
        reflectivity: 0.9,
      })
    ),
    flagOrange: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf46b16,
        roughness: 0.7,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),
    accentBlue: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x165cc2,
        roughness: 0.55,
        metalness: 0.1,
      })
    ),
    accentAmber: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf08518,
        roughness: 0.55,
        metalness: 0.1,
      })
    ),
    checkpointIdle: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe81e25,
        emissive: 0xe81e25,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.6,
        roughness: 0.2,
      })
    ),
    checkpointActive: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x16c784,
        emissive: 0x0ea66c,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.45,
        roughness: 0.2,
      })
    ),
    finishBeacon: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff222b,
        emissive: 0xff1e27,
        emissiveIntensity: 1.1,
        transparent: true,
        opacity: 0.72,
        roughness: 0.15,
        side: THREE.DoubleSide,
      })
    ),
    facadeLight: trackMat(
      new THREE.MeshStandardMaterial({
        map: facadeLightTex,
        roughness: 0.65,
        metalness: 0.18,
      })
    ),
    facadeGlass: trackMat(
      new THREE.MeshStandardMaterial({
        map: facadeGlassTex,
        roughness: 0.28,
        metalness: 0.55,
      })
    ),
    facadeOrangeBand: trackMat(
      new THREE.MeshStandardMaterial({
        map: facadeOrangeTex,
        roughness: 0.6,
        metalness: 0.18,
      })
    ),
    facadeBlueBand: trackMat(
      new THREE.MeshStandardMaterial({
        map: facadeBlueTex,
        roughness: 0.6,
        metalness: 0.2,
      })
    ),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  return palette;
}

export function createSkyDome(sunDirection: THREE.Vector3): THREE.Mesh {
  const geo = new THREE.SphereGeometry(900, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone().normalize() },
      uZenithColor: { value: new THREE.Color(0x1f7fe8) },
      uMidSkyColor: { value: new THREE.Color(0x5bb4f6) },
      uHorizonColor: { value: new THREE.Color(0xdcf1ff) },
      uGroundColor: { value: new THREE.Color(0xc2d8e8) },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        vec3 sky = uHorizonColor;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.22, 0.85, h);
          sky = mix(uHorizonColor, uMidSkyColor, t1);
          sky = mix(sky, uZenithColor, t2);

          // Soft sunlit clouds
          vec2 cloudUV = dir.xz / (h + 0.18) * 1.45;
          float c = fbm(cloudUV + vec2(1.7, -0.8));
          float cloudMask = smoothstep(0.52, 0.78, c) * smoothstep(0.03, 0.22, h) * (1.0 - smoothstep(0.65, 0.95, h));
          sky = mix(sky, vec3(0.98, 0.99, 1.0), cloudMask * 0.62);
        } else {
          sky = mix(uHorizonColor, uGroundColor, smoothstep(0.0, -0.35, h));
        }

        // Crisp sun halo and disc
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += vec3(1.0, 0.97, 0.90) * pow(sunDot, 16.0) * 0.28;
        sky += vec3(1.0, 0.99, 0.95) * smoothstep(0.9985, 0.9996, sunDot) * 1.1;

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}
