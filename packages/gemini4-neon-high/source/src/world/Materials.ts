import * as THREE from 'three';

function makeCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function createConcreteTexture(): THREE.CanvasTexture | null {
  const canvas = makeCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d')!;

  // Clean sunlit architectural white
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete panel variation
  const panels = 4;
  const step = 512 / panels;
  for (let gx = 0; gx < panels; gx++) {
    for (let gy = 0; gy < panels; gy++) {
      const shade = 242 + ((gx * 7 + gy * 13) % 9);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 5})`;
      ctx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
    }
  }

  // Fine expansion joints
  ctx.strokeStyle = 'rgba(135, 152, 172, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= panels; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  // Subtle surface grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 197) % 512;
    const y = (i * 353) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 138, 160, 0.05)' : 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createWallRunTexture(): THREE.CanvasTexture | null {
  const canvas = makeCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d')!;

  // White concrete base
  ctx.fillStyle = '#f2f5f8';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle panel seams
  ctx.strokeStyle = 'rgba(140, 156, 174, 0.28)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Bold Runner Vision crimson band across runner height
  ctx.fillStyle = '#e51924';
  ctx.fillRect(0, 168, 512, 132);

  // Crisp white accent rails above and below
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 154, 512, 10);
  ctx.fillRect(0, 304, 512, 10);

  // Subtle directional stripe details inside the red band
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let x = -64; x < 576; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 300);
    ctx.lineTo(x + 36, 168);
    ctx.lineTo(x + 62, 168);
    ctx.lineTo(x + 26, 300);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createRibbonFacadeTexture(accentBand?: string): THREE.CanvasTexture | null {
  const canvas = makeCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d')!;

  // Clean sunlit white concrete facade
  ctx.fillStyle = '#edf2f7';
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal modern office window ribbons (matching reference images)
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;

    // Optional architectural accent stripe (orange or blue, never red)
    if (accentBand && r === 2) {
      ctx.fillStyle = accentBand;
      ctx.fillRect(0, y, 512, rowH * 0.42);
    }

    // Window strip gradient
    const grad = ctx.createLinearGradient(0, y + rowH * 0.42, 0, y + rowH * 0.9);
    grad.addColorStop(0, '#284562');
    grad.addColorStop(0.45, '#3b648a');
    grad.addColorStop(1, '#1e3247');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y + rowH * 0.42, 512, rowH * 0.48);

    // Subtle sunlit horizontal reflection highlight
    ctx.fillStyle = 'rgba(180, 224, 255, 0.18)';
    ctx.fillRect(0, y + rowH * 0.46, 512, rowH * 0.1);

    // Crisp vertical mullions
    ctx.fillStyle = 'rgba(225, 236, 248, 0.42)';
    for (let x = 0; x < 512; x += 32) {
      ctx.fillRect(x, y + rowH * 0.42, 2, rowH * 0.48);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createGlassCurtainTexture(): THREE.CanvasTexture | null {
  const canvas = makeCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#a9d7f5');
  grad.addColorStop(0.4, '#6aa9db');
  grad.addColorStop(0.75, '#4b86ba');
  grad.addColorStop(1, '#8ec6ed');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal sky glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(60, 0);
  ctx.lineTo(180, 0);
  ctx.lineTo(512, 340);
  ctx.lineTo(512, 460);
  ctx.closePath();
  ctx.fill();

  // Curtain-wall grid
  ctx.strokeStyle = 'rgba(230, 244, 255, 0.5)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30, 62, 96, 0.35)';
  ctx.lineWidth = 4;
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSkylightGrateTexture(): THREE.CanvasTexture | null {
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d')!;

  // Dark metallic frame (matching ref-2-rooftop.png foreground grate)
  ctx.fillStyle = '#20262e';
  ctx.fillRect(0, 0, 256, 256);

  const cells = 8;
  const cell = 256 / cells;
  for (let x = 0; x < cells; x++) {
    for (let y = 0; y < cells; y++) {
      const grad = ctx.createRadialGradient(
        x * cell + cell * 0.5,
        y * cell + cell * 0.5,
        2,
        x * cell + cell * 0.5,
        y * cell + cell * 0.5,
        cell * 0.45
      );
      grad.addColorStop(0, '#b9cde0');
      grad.addColorStop(0.7, '#5c6e80');
      grad.addColorStop(1, '#2a333d');
      ctx.fillStyle = grad;
      ctx.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFinishStripeTexture(): THREE.CanvasTexture | null {
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#e51924';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i + 288, 256);
    ctx.lineTo(i + 256, 256);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface WorldMaterials {
  whiteConcrete: THREE.MeshStandardMaterial;
  rooftopDeck: THREE.MeshStandardMaterial;
  lightGrayConcrete: THREE.MeshStandardMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  steelBridge: THREE.MeshStandardMaterial;
  skylightGrate: THREE.MeshStandardMaterial;
  runnerRed: THREE.MeshStandardMaterial;
  runnerRedEmissive: THREE.MeshStandardMaterial;
  wallRunSurface: THREE.MeshStandardMaterial;
  glassTower: THREE.MeshStandardMaterial;
  ribbonFacade: THREE.MeshStandardMaterial;
  ribbonFacadeOrange: THREE.MeshStandardMaterial;
  ribbonFacadeBlue: THREE.MeshStandardMaterial;
  accentOrange: THREE.MeshStandardMaterial;
  accentBlue: THREE.MeshStandardMaterial;
  checkpointBeacon: THREE.MeshStandardMaterial;
  finishStripe: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createWorldMaterials(): WorldMaterials {
  const concreteTex = createConcreteTexture();
  if (concreteTex) {
    concreteTex.repeat.set(3, 3);
  }
  const wallRunTex = createWallRunTexture();
  const ribbonTex = createRibbonFacadeTexture();
  const ribbonOrangeTex = createRibbonFacadeTexture('#f27921');
  const ribbonBlueTex = createRibbonFacadeTexture('#1f6fd4');
  const glassTex = createGlassCurtainTexture();
  const grateTex = createSkylightGrateTexture();
  const finishTex = createFinishStripeTexture();

  const textures = [concreteTex, wallRunTex, ribbonTex, ribbonOrangeTex, ribbonBlueTex, glassTex, grateTex, finishTex].filter(
    (t): t is THREE.CanvasTexture => t !== null
  );

  const whiteConcrete = new THREE.MeshStandardMaterial({
    color: 0xf7f9fc,
    roughness: 0.72,
    metalness: 0.04,
  });

  const rooftopDeck = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(concreteTex ? { map: concreteTex } : {}),
    roughness: 0.76,
    metalness: 0.03,
  });

  const lightGrayConcrete = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.82,
    metalness: 0.06,
  });

  const darkTrim = new THREE.MeshStandardMaterial({
    color: 0x2a333e,
    roughness: 0.48,
    metalness: 0.42,
  });

  const steelBridge = new THREE.MeshStandardMaterial({
    color: 0xcbd5e0,
    roughness: 0.42,
    metalness: 0.45,
  });

  const skylightGrate = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(grateTex ? { map: grateTex } : {}),
    roughness: 0.35,
    metalness: 0.35,
  });

  const runnerRed = new THREE.MeshStandardMaterial({
    color: 0xe61924,
    roughness: 0.36,
    metalness: 0.12,
    emissive: 0x3b0408,
    emissiveIntensity: 0.35,
  });

  const runnerRedEmissive = new THREE.MeshStandardMaterial({
    color: 0xff222e,
    roughness: 0.25,
    metalness: 0.1,
    emissive: 0xe51924,
    emissiveIntensity: 0.85,
  });

  const wallRunSurface = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(wallRunTex ? { map: wallRunTex } : {}),
    roughness: 0.58,
    metalness: 0.06,
  });

  const glassTower = new THREE.MeshStandardMaterial({
    color: 0xdcf0ff,
    ...(glassTex ? { map: glassTex } : {}),
    roughness: 0.16,
    metalness: 0.55,
  });

  const ribbonFacade = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(ribbonTex ? { map: ribbonTex } : {}),
    roughness: 0.52,
    metalness: 0.18,
  });

  const ribbonFacadeOrange = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(ribbonOrangeTex ? { map: ribbonOrangeTex } : {}),
    roughness: 0.52,
    metalness: 0.18,
  });

  const ribbonFacadeBlue = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(ribbonBlueTex ? { map: ribbonBlueTex } : {}),
    roughness: 0.52,
    metalness: 0.18,
  });

  const accentOrange = new THREE.MeshStandardMaterial({
    color: 0xf47c20,
    roughness: 0.45,
    metalness: 0.08,
  });

  const accentBlue = new THREE.MeshStandardMaterial({
    color: 0x1e6dd1,
    roughness: 0.42,
    metalness: 0.12,
  });

  const checkpointBeacon = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38b6ff,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.82,
  });

  const finishStripe = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(finishTex ? { map: finishTex } : {}),
    roughness: 0.45,
    metalness: 0.08,
  });

  const allMaterials = [
    whiteConcrete,
    rooftopDeck,
    lightGrayConcrete,
    darkTrim,
    steelBridge,
    skylightGrate,
    runnerRed,
    runnerRedEmissive,
    wallRunSurface,
    glassTower,
    ribbonFacade,
    ribbonFacadeOrange,
    ribbonFacadeBlue,
    accentOrange,
    accentBlue,
    checkpointBeacon,
    finishStripe,
  ];

  return {
    whiteConcrete,
    rooftopDeck,
    lightGrayConcrete,
    darkTrim,
    steelBridge,
    skylightGrate,
    runnerRed,
    runnerRedEmissive,
    wallRunSurface,
    glassTower,
    ribbonFacade,
    ribbonFacadeOrange,
    ribbonFacadeBlue,
    accentOrange,
    accentBlue,
    checkpointBeacon,
    finishStripe,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}

/**
 * Creates a luminous Mirror's Edge procedural sky dome with bright azure zenith,
 * soft horizon haze, warm solar glare, and subtle high-altitude clouds.
 */
export function createSkyDome(sunDirection: THREE.Vector3): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(950, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone().normalize() },
      uZenithColor: { value: new THREE.Color(0x1b7be0) },
      uMidSkyColor: { value: new THREE.Color(0x5bb8f7) },
      uHorizonColor: { value: new THREE.Color(0xdcf1ff) },
      uGroundHazeColor: { value: new THREE.Color(0xc5dff2) },
      uSunColor: { value: new THREE.Color(0xfffbe8) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundHazeColor;
      uniform vec3 uSunColor;
      varying vec3 vWorldDir;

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
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.24, h);
          float t2 = smoothstep(0.18, 0.78, h);
          col = mix(uHorizonColor, uMidSkyColor, t1);
          col = mix(col, uZenithColor, t2);

          // Soft sunlit clouds
          vec2 cloudUV = dir.xz / (h + 0.22) * 1.45;
          float c = fbm(cloudUV + vec2(2.3, -1.7));
          float cloudMask = smoothstep(0.52, 0.78, c) * smoothstep(0.02, 0.2, h) * (1.0 - smoothstep(0.55, 0.92, h));
          col = mix(col, vec3(0.98, 0.99, 1.0), cloudMask * 0.58);
        } else {
          col = mix(uHorizonColor, uGroundHazeColor, smoothstep(0.0, -0.35, h));
        }

        // Solar disc & crisp bright bloom halo
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunHalo = pow(sunDot, 10.0) * 0.32 + pow(sunDot, 64.0) * 0.55;
        float sunDisc = smoothstep(0.9985, 0.9994, sunDot);
        col += uSunColor * (sunHalo + sunDisc * 1.5);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.renderOrder = -1;
  return mesh;
}
