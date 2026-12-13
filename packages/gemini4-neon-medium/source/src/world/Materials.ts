import * as THREE from 'three';

export interface MaterialPalette {
  whiteConcrete: THREE.MeshStandardMaterial;
  lightConcrete: THREE.MeshStandardMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  grate: THREE.MeshStandardMaterial;
  ventMetal: THREE.MeshStandardMaterial;
  runnerRed: THREE.MeshStandardMaterial;
  runnerRedEmissive: THREE.MeshStandardMaterial;
  accentOrange: THREE.MeshStandardMaterial;
  accentBlue: THREE.MeshStandardMaterial;
  glassBlue: THREE.MeshStandardMaterial;
  glassDark: THREE.MeshStandardMaterial;
  buildingWhite: THREE.MeshStandardMaterial;
  buildingGray: THREE.MeshStandardMaterial;
  cautionStripe: THREE.MeshStandardMaterial;
  finishGlow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createMaterialPalette(): MaterialPalette {
  const textures: THREE.Texture[] = [];

  // Crisp Mirror's Edge white concrete rooftop panels
  const concreteTex = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#f5f7fa';
      ctx.fillRect(0, 0, w, h);

      // Subtle noise speckles
      for (let i = 0; i < 2400; i++) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        const v = 235 + (i % 16);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(x, y, 2, 2);
      }

      // Architectural panel seams
      ctx.strokeStyle = 'rgba(165, 178, 195, 0.35)';
      ctx.lineWidth = 2;
      const step = 128;
      for (let x = 0; x <= w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    1,
    1
  );
  textures.push(concreteTex);

  // Dark metallic rooftop grate (like reference image 2)
  const grateTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#1c222b';
      ctx.fillRect(0, 0, w, h);
      const cell = 32;
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          ctx.fillStyle = '#5c6674';
          ctx.fillRect(x + 4, y + 4, cell - 8, cell - 8);
          ctx.fillStyle = '#252c36';
          ctx.fillRect(x + 7, y + 7, cell - 14, cell - 14);
        }
      }
    },
    2,
    2
  );
  textures.push(grateTex);

  // Skyscraper horizontal glass window bands (like reference images)
  const glassTex = makeCanvasTexture(
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#dde6f0';
      ctx.fillRect(0, 0, w, h);

      const floors = 16;
      const floorH = h / floors;
      for (let f = 0; f < floors; f++) {
        const y = f * floorH;
        // White/silver spandrel band
        ctx.fillStyle = '#e7eef6';
        ctx.fillRect(0, y, w, floorH * 0.34);

        // Reflective blue-slate window band
        const grad = ctx.createLinearGradient(0, y + floorH * 0.34, 0, y + floorH);
        grad.addColorStop(0, '#3a6691');
        grad.addColorStop(0.5, '#5988b5');
        grad.addColorStop(1, '#2a4a6b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, y + floorH * 0.34, w, floorH * 0.66);

        // Mullions
        ctx.fillStyle = 'rgba(215, 228, 240, 0.45)';
        for (let x = 0; x < w; x += 32) {
          ctx.fillRect(x, y + floorH * 0.34, 3, floorH * 0.66);
        }
      }
    },
    1,
    1
  );
  textures.push(glassTex);

  // Darker office tower facade
  const darkGlassTex = makeCanvasTexture(
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#c8d3df';
      ctx.fillRect(0, 0, w, h);
      const floors = 16;
      const floorH = h / floors;
      for (let f = 0; f < floors; f++) {
        const y = f * floorH;
        ctx.fillStyle = '#d3dce6';
        ctx.fillRect(0, y, w, floorH * 0.28);
        ctx.fillStyle = '#243447';
        ctx.fillRect(0, y + floorH * 0.28, w, floorH * 0.72);
        ctx.fillStyle = 'rgba(130, 165, 200, 0.28)';
        for (let x = 0; x < w; x += 24) {
          ctx.fillRect(x, y + floorH * 0.28, 2, floorH * 0.72);
        }
      }
    },
    1,
    1
  );
  textures.push(darkGlassTex);

  // Subtle runner vision chevron/stripe for wall-run walls and launch edges
  const redStripeTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#e51919';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      for (let i = -h; i < w + h; i += 48) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 20, 0);
        ctx.lineTo(i - 40, h);
        ctx.lineTo(i - 60, h);
        ctx.closePath();
        ctx.fill();
      }
    },
    2,
    1
  );
  textures.push(redStripeTex);

  const whiteConcrete = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: concreteTex,
    roughness: 0.78,
    metalness: 0.04,
  });

  const lightConcrete = new THREE.MeshStandardMaterial({
    color: 0xe6ebf2,
    roughness: 0.85,
    metalness: 0.05,
  });

  const darkTrim = new THREE.MeshStandardMaterial({
    color: 0x2a313c,
    roughness: 0.55,
    metalness: 0.35,
  });

  const grate = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: grateTex,
    roughness: 0.5,
    metalness: 0.55,
  });

  const ventMetal = new THREE.MeshStandardMaterial({
    color: 0xcbd3dc,
    roughness: 0.42,
    metalness: 0.45,
  });

  const runnerRed = new THREE.MeshStandardMaterial({
    color: 0xe61c1c,
    roughness: 0.38,
    metalness: 0.12,
  });

  const runnerRedEmissive = new THREE.MeshStandardMaterial({
    color: 0xf01c1c,
    emissive: 0x5c0808,
    emissiveIntensity: 0.45,
    roughness: 0.32,
    metalness: 0.1,
  });

  const cautionStripe = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: redStripeTex,
    emissive: 0x3a0505,
    emissiveIntensity: 0.25,
    roughness: 0.36,
    metalness: 0.12,
  });

  const accentOrange = new THREE.MeshStandardMaterial({
    color: 0xf26419,
    roughness: 0.45,
    metalness: 0.1,
  });

  const accentBlue = new THREE.MeshStandardMaterial({
    color: 0x1d63b8,
    roughness: 0.45,
    metalness: 0.15,
  });

  const glassBlue = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: glassTex,
    roughness: 0.22,
    metalness: 0.55,
  });

  const glassDark = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: darkGlassTex,
    roughness: 0.25,
    metalness: 0.5,
  });

  const buildingWhite = new THREE.MeshStandardMaterial({
    color: 0xf0f4f9,
    roughness: 0.72,
    metalness: 0.08,
  });

  const buildingGray = new THREE.MeshStandardMaterial({
    color: 0xb9c5d3,
    roughness: 0.68,
    metalness: 0.15,
  });

  const finishGlow = new THREE.MeshBasicMaterial({
    color: 0xff2222,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const allMaterials: THREE.Material[] = [
    whiteConcrete,
    lightConcrete,
    darkTrim,
    grate,
    ventMetal,
    runnerRed,
    runnerRedEmissive,
    accentOrange,
    accentBlue,
    glassBlue,
    glassDark,
    buildingWhite,
    buildingGray,
    cautionStripe,
    finishGlow,
  ];

  return {
    whiteConcrete,
    lightConcrete,
    darkTrim,
    grate,
    ventMetal,
    runnerRed,
    runnerRedEmissive,
    accentOrange,
    accentBlue,
    glassBlue,
    glassDark,
    buildingWhite,
    buildingGray,
    cautionStripe,
    finishGlow,
    dispose() {
      for (const m of allMaterials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}

/**
 * Procedural sky dome matching Mirror's Edge bright azure sky with soft horizon haze and sun glow.
 */
export function createSkyDome(sunDirection: THREE.Vector3): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(900, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone().normalize() },
      uZenithColor: { value: new THREE.Color('#1c7fe8') },
      uMidSkyColor: { value: new THREE.Color('#66b5f8') },
      uHorizonColor: { value: new THREE.Color('#d8ecfc') },
      uSunColor: { value: new THREE.Color('#fff9e8') },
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
      uniform vec3 uSunColor;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidSkyColor, pow(h, 0.45));
        col = mix(col, uZenithColor, pow(h, 1.35));

        float sunAmt = max(dot(dir, uSunDir), 0.0);
        col += uSunColor * pow(sunAmt, 16.0) * 0.28;
        col += uSunColor * pow(sunAmt, 220.0) * 0.85;

        // Subtle high-altitude soft cloud bands
        float band = sin(dir.x * 5.0 + dir.z * 3.0) * cos(dir.z * 4.0 - dir.x * 2.0);
        float cloudMask = smoothstep(0.08, 0.35, h) * (1.0 - smoothstep(0.45, 0.8, h));
        col = mix(col, vec3(0.97, 0.99, 1.0), clamp(band * 0.5 + 0.3, 0.0, 1.0) * cloudMask * 0.22);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.frustumCulled = false;
  return mesh;
}
