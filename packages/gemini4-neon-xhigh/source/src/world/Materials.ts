import * as THREE from 'three';

export interface WorldMaterialLibrary {
  rooftopWhite: THREE.MeshStandardMaterial;
  rooftopConcreteWall: THREE.MeshStandardMaterial;
  parapetDark: THREE.MeshStandardMaterial;
  runnerRed: THREE.MeshStandardMaterial;
  runnerRedGlow: THREE.MeshStandardMaterial;
  wallRunSurface: THREE.MeshStandardMaterial;
  skylightGrate: THREE.MeshStandardMaterial;
  hvacMetal: THREE.MeshStandardMaterial;
  ductGray: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  glassReflective: THREE.MeshStandardMaterial;
  accentOrange: THREE.MeshStandardMaterial;
  accentCobalt: THREE.MeshStandardMaterial;
  facadeWhiteBanded: THREE.MeshStandardMaterial;
  facadeGrayBanded: THREE.MeshStandardMaterial;
  facadeGlassTower: THREE.MeshStandardMaterial;
  facadeOrangeAccent: THREE.MeshStandardMaterial;
  checkpointGlow: THREE.MeshStandardMaterial;
  finishBanner: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createWhiteConcreteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#f2f5f9';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural concrete mineral grain
  for (let i = 0; i < 4200; i++) {
    const x = (i * 197) % 512;
    const y = ((i * 353) + Math.floor(i / 512) * 31) % 512;
    const v = 232 + ((i * 73) % 22);
    ctx.fillStyle = `rgba(${v - 4}, ${v}, ${v + 5}, 0.45)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle slab tone variation
  const tileSize = 128;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const shade = ((gx * 7 + gy * 13) % 5) - 2;
      ctx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.14)' : 'rgba(180,194,210,0.08)';
      ctx.fillRect(gx * tileSize + 2, gy * tileSize + 2, tileSize - 4, tileSize - 4);
    }
  }

  // Crisp concrete expansion joint seams
  ctx.strokeStyle = 'rgba(130, 145, 162, 0.36)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += tileSize) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 1, true);
}

function createWallRunTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  // Crisp white concrete panel backdrop
  ctx.fillStyle = '#eef2f7';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle vertical architectural panel seams
  ctx.strokeStyle = 'rgba(135, 150, 168, 0.35)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Subtle upper & lower cool gray architectural bands
  ctx.fillStyle = '#dfe6ee';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillRect(0, 222, 512, 34);

  // Iconic Runner Vision bold crimson stripe right at runner height!
  ctx.fillStyle = '#e61919';
  ctx.fillRect(0, 96, 512, 64);

  // Crisp white inner chevron motion bars inside the red band
  ctx.fillStyle = '#ffffff';
  for (let x = -32; x < 544; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x + 12, 108);
    ctx.lineTo(x + 36, 108);
    ctx.lineTo(x + 56, 128);
    ctx.lineTo(x + 36, 148);
    ctx.lineTo(x + 12, 148);
    ctx.lineTo(x + 32, 128);
    ctx.closePath();
    ctx.fill();
  }

  // Thin crisp dark accent border framing the stripe
  ctx.fillStyle = '#b41212';
  ctx.fillRect(0, 93, 512, 4);
  ctx.fillRect(0, 159, 512, 4);

  return finalizeTexture(canvas, 1, 1, true);
}

function createSkylightGrateTexture(): THREE.CanvasTexture {
  // Directly inspired by ref-2-rooftop.png dark square-grid rooftop skylight hatch!
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#181e26';
  ctx.fillRect(0, 0, 256, 256);

  const cells = 8;
  const step = 256 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const cx = x * step + 4;
      const cy = y * step + 4;
      const sz = step - 8;
      const grad = ctx.createRadialGradient(
        cx + sz * 0.5,
        cy + sz * 0.5,
        2,
        cx + sz * 0.5,
        cy + sz * 0.5,
        sz * 0.72
      );
      grad.addColorStop(0, '#c8d8e8');
      grad.addColorStop(0.55, '#6a7c90');
      grad.addColorStop(1, '#222a34');
      ctx.fillStyle = grad;
      ctx.fillRect(cx, cy, sz, sz);
    }
  }

  // Subtle white concrete paint chipping along outer metal lip
  ctx.strokeStyle = '#d5dde6';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);

  return finalizeTexture(canvas, 1, 1, true);
}

function createHvacTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e5ebf2';
  ctx.fillRect(0, 0, 256, 256);

  // Louvered vent slats
  ctx.fillStyle = '#9aa8b8';
  for (let y = 26; y < 224; y += 14) {
    ctx.fillRect(24, y, 208, 6);
    ctx.fillStyle = '#475566';
    ctx.fillRect(24, y + 6, 208, 3);
    ctx.fillStyle = '#9aa8b8';
  }

  // Clean panel frame
  ctx.strokeStyle = '#b4c0ce';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 240);

  return finalizeTexture(canvas, 1, 1, true);
}

function createOfficeFacadeTexture(
  wallColor: string,
  windowTop: string,
  windowBottom: string,
  accentColor: string | null = null
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 512, 512);

  const floors = 8;
  const floorH = 512 / floors;

  for (let f = 0; f < floors; f++) {
    const y0 = f * floorH;

    // Optional Mirror's Edge signature accent band on every 4th floor
    if (accentColor && f % 4 === 2) {
      ctx.fillStyle = accentColor;
      ctx.fillRect(0, y0, 512, floorH * 0.44);
    }

    // Crisp horizontal glass ribbon window
    const winY = y0 + floorH * 0.36;
    const winH = floorH * 0.52;
    const grad = ctx.createLinearGradient(0, winY, 0, winY + winH);
    grad.addColorStop(0, windowTop);
    grad.addColorStop(1, windowBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, winY, 512, winH);

    // Subtle specular diagonal sky sheen on glass
    ctx.fillStyle = 'rgba(205, 236, 255, 0.16)';
    for (let wx = 0; wx < 512; wx += 64) {
      if ((wx + f * 32) % 128 === 0) {
        ctx.fillRect(wx + 4, winY + 2, 26, winH - 4);
      }
    }

    // Crisp vertical window mullions
    ctx.fillStyle = wallColor;
    for (let x = 0; x <= 512; x += 32) {
      ctx.fillRect(x - 1.5, winY, 3, winH);
    }

    // Concrete floor slab shadow overhang
    ctx.fillStyle = 'rgba(20, 38, 60, 0.28)';
    ctx.fillRect(0, winY, 512, 3);
  }

  return finalizeTexture(canvas, 1, 2, true);
}

function createGlassTowerTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#5ba7d8');
  grad.addColorStop(0.45, '#8ac9ef');
  grad.addColorStop(0.7, '#4c8fc2');
  grad.addColorStop(1, '#a9daf7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle floor spandrels & glass pane luminance variety
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    ctx.fillStyle = 'rgba(24, 58, 92, 0.35)';
    ctx.fillRect(0, y, 512, 5);
    for (let col = 0; col < 16; col++) {
      if ((row * 7 + col * 11) % 5 === 0) {
        ctx.fillStyle = 'rgba(235, 248, 255, 0.22)';
        ctx.fillRect(col * 32 + 2, y + 6, 28, 24);
      }
    }
  }

  // Thin crisp aluminum curtain wall grid
  ctx.strokeStyle = 'rgba(220, 238, 250, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 2, true);
}

function createFinishBannerTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 160);
  ctx.fillStyle = '#d80f12';
  ctx.fillRect(0, 0, 1024, 160);

  // Clean white architectural accent bars
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 146, 1024, 14);

  // Crisp left & right chevron arrows
  const drawChevron = (cx: number, flip: boolean) => {
    const s = flip ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(cx - 26 * s, 44);
    ctx.lineTo(cx - 4 * s, 44);
    ctx.lineTo(cx + 22 * s, 80);
    ctx.lineTo(cx - 4 * s, 116);
    ctx.lineTo(cx - 26 * s, 116);
    ctx.lineTo(cx, 80);
    ctx.closePath();
    ctx.fill();
  };
  drawChevron(140, false);
  drawChevron(196, false);
  drawChevron(884, true);
  drawChevron(828, true);

  ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('FINISH', 512, 84);

  return finalizeTexture(canvas, 1, 1, true);
}

export function createMaterialLibrary(): WorldMaterialLibrary {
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

  const whiteConcreteTex = trackTex(createWhiteConcreteTexture());
  const wallRunTex = trackTex(createWallRunTexture());
  const skylightTex = trackTex(createSkylightGrateTexture());
  const hvacTex = trackTex(createHvacTexture());
  const facadeWhiteTex = trackTex(createOfficeFacadeTexture('#f3f6fa', '#264362', '#4a739c', null));
  const facadeGrayTex = trackTex(createOfficeFacadeTexture('#dce3ec', '#2a4158', '#527392', null));
  const facadeOrangeTex = trackTex(createOfficeFacadeTexture('#eef2f6', '#284563', '#496f94', '#ee6b18'));
  const glassTowerTex = trackTex(createGlassTowerTexture());
  const finishBannerTex = trackTex(createFinishBannerTexture());

  const rooftopWhite = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: whiteConcreteTex,
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  const rooftopConcreteWall = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f7fb,
      roughness: 0.82,
      metalness: 0.03,
    })
  );

  const parapetDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a434e,
      roughness: 0.65,
      metalness: 0.2,
    })
  );

  const runnerRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd90f12,
      emissive: 0x1a0101,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.1,
    })
  );

  const runnerRedGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xd81818,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.1,
    })
  );

  const wallRunSurface = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wallRunTex,
      roughness: 0.58,
      metalness: 0.05,
    })
  );

  const skylightGrate = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: skylightTex,
      roughness: 0.38,
      metalness: 0.45,
    })
  );

  const hvacMetal = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: hvacTex,
      roughness: 0.52,
      metalness: 0.28,
    })
  );

  const ductGray = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d8e2,
      roughness: 0.45,
      metalness: 0.35,
    })
  );

  const darkSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a333e,
      roughness: 0.46,
      metalness: 0.58,
    })
  );

  const glassReflective = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7ac4f0,
      map: glassTowerTex,
      roughness: 0.14,
      metalness: 0.62,
    })
  );

  const accentOrange = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf46a18,
      emissive: 0x260c00,
      roughness: 0.48,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const accentCobalt = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1556bf,
      roughness: 0.42,
      metalness: 0.1,
    })
  );

  const facadeWhiteBanded = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facadeWhiteTex,
      roughness: 0.62,
      metalness: 0.12,
    })
  );

  const facadeGrayBanded = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facadeGrayTex,
      roughness: 0.65,
      metalness: 0.12,
    })
  );

  const facadeGlassTower = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9cd8fa,
      map: glassTowerTex,
      roughness: 0.16,
      metalness: 0.6,
    })
  );

  const facadeOrangeAccent = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facadeOrangeTex,
      roughness: 0.62,
      metalness: 0.1,
    })
  );

  const checkpointGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2828,
      emissive: 0xff1e1e,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.05,
      transparent: true,
      opacity: 0.85,
    })
  );

  const finishBanner = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: finishBannerTex,
      emissive: 0x3b0505,
      roughness: 0.35,
      metalness: 0.05,
    })
  );

  return {
    rooftopWhite,
    rooftopConcreteWall,
    parapetDark,
    runnerRed,
    runnerRedGlow,
    wallRunSurface,
    skylightGrate,
    hvacMetal,
    ductGray,
    darkSteel,
    glassReflective,
    accentOrange,
    accentCobalt,
    facadeWhiteBanded,
    facadeGrayBanded,
    facadeGlassTower,
    facadeOrangeAccent,
    checkpointGlow,
    finishBanner,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Creates a crisp sunlit Mirror's Edge sky dome with cerulean zenith, bright
 * horizon haze, radiant sun halo, and soft drifting cumulus clouds.
 */
export function createSkyDome(sunDirection: THREE.Vector3): {
  mesh: THREE.Mesh;
  update: (cameraPos: THREE.Vector3, elapsedTime: number) => void;
  dispose: () => void;
} {
  const geo = new THREE.SphereGeometry(900, 32, 20);
  const uniforms = {
    uSunDir: { value: sunDirection.clone().normalize() },
    uTime: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vDir;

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
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Iconic bright cyan-blue Mirror's Edge sky gradient
        vec3 horizonColor = vec3(0.82, 0.92, 0.99);
        vec3 midSkyColor  = vec3(0.24, 0.65, 0.96);
        vec3 zenithColor  = vec3(0.09, 0.43, 0.84);

        vec3 sky = mix(horizonColor, midSkyColor, pow(h, 0.42));
        sky = mix(sky, zenithColor, pow(h, 1.25));

        // Subtle pale city haze below horizon
        if (dir.y < 0.0) {
          sky = mix(horizonColor, vec3(0.75, 0.84, 0.92), clamp(-dir.y * 3.0, 0.0, 1.0));
        }

        // Soft sunlit clouds above horizon
        if (dir.y > 0.03) {
          vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.45 + vec2(uTime * 0.008, uTime * 0.004);
          float c = fbm(cloudUv);
          float cloudMask = smoothstep(0.50, 0.78, c) * smoothstep(0.03, 0.24, dir.y) * smoothstep(0.95, 0.45, dir.y);
          vec3 cloudCol = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.99, 0.97), 0.6);
          sky = mix(sky, cloudCol, cloudMask * 0.62);
        }

        // Radiant sun disc & wide atmospheric solar glow
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunGlow = pow(sunDot, 12.0) * 0.34 + pow(sunDot, 96.0) * 0.55;
        float sunDisc = smoothstep(0.9982, 0.9994, sunDot) * 1.4;
        sky += vec3(1.0, 0.97, 0.90) * (sunGlow + sunDisc);

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;

  return {
    mesh,
    update: (cameraPos: THREE.Vector3, elapsedTime: number) => {
      mesh.position.copy(cameraPos);
      uniforms.uTime.value = elapsedTime;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Generates a lightweight bright blue-sky + white-bounce PMREM environment map
 * so blue glass skyscrapers and metallic vents reflect realistic daylight sky.
 */
export function createDaylightEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(20, 16, 12);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vPos;
      void main() {
        float t = clamp(vPos.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 ground = vec3(0.76, 0.84, 0.92);
        vec3 horizon = vec3(0.88, 0.95, 1.0);
        vec3 sky = vec3(0.16, 0.55, 0.94);
        vec3 col = t < 0.5 ? mix(ground, horizon, t * 2.0) : mix(horizon, sky, (t - 0.5) * 2.0);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sphere = new THREE.Mesh(skyGeo, skyMat);
  envScene.add(sphere);

  const rt = pmrem.fromScene(envScene, 0.02);
  skyGeo.dispose();
  skyMat.dispose();
  pmrem.dispose();
  return rt.texture;
}
