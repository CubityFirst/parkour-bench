import * as THREE from 'three';

export interface CityMaterials {
  whiteConcrete: THREE.MeshStandardMaterial;
  rooftopDeck: THREE.MeshStandardMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  runnerRed: THREE.MeshStandardMaterial;
  runnerRedGlow: THREE.MeshStandardMaterial;
  metalGrate: THREE.MeshStandardMaterial;
  glassFacade: THREE.MeshStandardMaterial;
  officeBand: THREE.MeshStandardMaterial;
  orangeAccent: THREE.MeshStandardMaterial;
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
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCityMaterials(): CityMaterials {
  // Subtle crisp white concrete grid for rooftops
  const deckTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#f2f5f8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(180, 194, 210, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.strokeStyle = 'rgba(205, 215, 226, 0.32)';
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      // Fine subtle grain
      for (let i = 0; i < 600; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const v = 225 + Math.floor(Math.random() * 25);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
        ctx.fillRect(x, y, 2, 2);
      }
    },
    1,
    1
  );

  // Blue-tinted reflective skyscraper glass
  const glassTex = makeCanvasTexture(256, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#a6cce8');
    grad.addColorStop(0.5, '#6d9ec4');
    grad.addColorStop(1, '#4b7aa2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(235, 245, 255, 0.2)';
    for (let y = 0; y < h; y += 32) {
      ctx.fillRect(0, y, w, 3);
    }
    ctx.fillStyle = 'rgba(20, 45, 70, 0.28)';
    for (let x = 0; x < w; x += 32) {
      ctx.fillRect(x, 0, 2, h);
    }
  });

  // White office building with horizontal dark window bands (inspired by reference images)
  const officeTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e7edf2';
    ctx.fillRect(0, 0, w, h);
    for (let y = 16; y < h; y += 42) {
      ctx.fillStyle = '#2d3f52';
      ctx.fillRect(0, y, w, 20);
      ctx.fillStyle = 'rgba(130, 175, 215, 0.35)';
      ctx.fillRect(0, y + 2, w, 6);
      ctx.fillStyle = 'rgba(220, 232, 245, 0.35)';
      for (let x = 0; x < w; x += 28) {
        ctx.fillRect(x, y, 3, 20);
      }
    }
  });

  // Dark metal grate
  const grateTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#8b99a8';
    for (let y = 6; y < h; y += 16) {
      for (let x = 6; x < w; x += 16) {
        ctx.fillRect(x, y, 10, 10);
      }
    }
  });

  return {
    whiteConcrete: new THREE.MeshStandardMaterial({
      color: 0xf4f7fa,
      roughness: 0.72,
      metalness: 0.04,
    }),
    rooftopDeck: new THREE.MeshStandardMaterial({
      map: deckTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.03,
    }),
    darkTrim: new THREE.MeshStandardMaterial({
      color: 0x3b4856,
      roughness: 0.55,
      metalness: 0.25,
    }),
    runnerRed: new THREE.MeshStandardMaterial({
      color: 0xe32424,
      roughness: 0.42,
      metalness: 0.12,
    }),
    runnerRedGlow: new THREE.MeshStandardMaterial({
      color: 0xff2b2b,
      emissive: 0xd91818,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.1,
    }),
    metalGrate: new THREE.MeshStandardMaterial({
      map: grateTex,
      roughness: 0.5,
      metalness: 0.6,
    }),
    glassFacade: new THREE.MeshStandardMaterial({
      map: glassTex,
      roughness: 0.18,
      metalness: 0.65,
    }),
    officeBand: new THREE.MeshStandardMaterial({
      map: officeTex,
      roughness: 0.6,
      metalness: 0.18,
    }),
    orangeAccent: new THREE.MeshStandardMaterial({
      color: 0xf26419,
      roughness: 0.48,
      metalness: 0.1,
    }),
  };
}

export function createSkyAndLighting(scene: THREE.Scene): THREE.DirectionalLight {
  // Bright blue Mirror's Edge sky dome
  const skyGeo = new THREE.SphereGeometry(520, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1b75d0) },
      midColor: { value: new THREE.Color(0x63b3ed) },
      horizonColor: { value: new THREE.Color(0xdceeff) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t1 = smoothstep(-0.08, 0.28, h);
        float t2 = smoothstep(0.28, 0.85, h);
        vec3 col = mix(horizonColor, midColor, t1);
        col = mix(col, topColor, t2);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Soft distance haze
  scene.fog = new THREE.FogExp2(0xd6ebff, 0.0022);

  // Hemisphere lighting: bright sky above, cool blue-white bounce below
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x8ea4bd, 1.05);
  scene.add(hemi);

  // Strong crisp sunlight
  const sun = new THREE.DirectionalLight(0xfffcf2, 1.9);
  sun.position.set(85, 130, 45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 360;
  const d = 140;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // Subtle cool fill light from the opposite direction
  const fill = new THREE.DirectionalLight(0x9ec9f5, 0.55);
  fill.position.set(-70, 50, -90);
  scene.add(fill);

  return sun;
}

export function generateBackgroundCity(scene: THREE.Scene, mats: CityMaterials): void {
  const group = new THREE.Group();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  const glassCount = 65;
  const officeCount = 55;
  const glassMesh = new THREE.InstancedMesh(boxGeo, mats.glassFacade, glassCount);
  const officeMesh = new THREE.InstancedMesh(boxGeo, mats.officeBand, officeCount);

  const dummy = new THREE.Object3D();

  // Deterministic pseudo-random helper
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  let gi = 0;
  let oi = 0;

  // Surround the playable corridor (x around -10..10, z around 0..-280)
  for (let i = 0; i < glassCount + officeCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const isFar = i > 70;
    const x = side * (36 + rand() * (isFar ? 140 : 75));
    const z = 45 - rand() * 380;
    const w = 14 + rand() * 24;
    const d = 14 + rand() * 24;
    const h = 45 + rand() * (isFar ? 120 : 65);

    dummy.position.set(x, h * 0.5 - 55, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();

    if (gi < glassCount && (rand() > 0.45 || oi >= officeCount)) {
      glassMesh.setMatrixAt(gi++, dummy.matrix);
    } else if (oi < officeCount) {
      officeMesh.setMatrixAt(oi++, dummy.matrix);
    }
  }

  glassMesh.count = gi;
  officeMesh.count = oi;
  group.add(glassMesh, officeMesh);

  // Far horizon skyscrapers directly behind the finish line
  for (let i = 0; i < 16; i++) {
    const x = -110 + i * 15 + (rand() - 0.5) * 6;
    const z = -340 - rand() * 60;
    const w = 14 + rand() * 14;
    const h = 75 + rand() * 105;
    const b = new THREE.Mesh(boxGeo, i % 2 === 0 ? mats.glassFacade : mats.officeBand);
    b.position.set(x, h * 0.5 - 55, z);
    b.scale.set(w, h, 18);
    group.add(b);
  }

  // Ground haze plane far below rooftops
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshBasicMaterial({ color: 0xc2d8ee })
  );
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.set(0, -52, -140);
  group.add(ground);

  scene.add(group);
}
