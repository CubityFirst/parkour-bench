import * as THREE from 'three';

function createWindowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e8ebee';
  ctx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 18;
  const cw = size / cols;
  const rh = size / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const lit = Math.random() < 0.3;
      const shade = Math.random() < 0.5;
      ctx.fillStyle = lit ? 'rgba(130,160,195,0.65)' : shade ? 'rgba(130,140,150,0.35)' : 'rgba(255,255,255,0.2)';
      ctx.fillRect(x * cw + 2, y * rh + 2, cw - 4, rh - 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Populates the scene with a large instanced skyline well outside the playable corridor
 *  (|x| < 46) so the city reads as much larger than the level itself. */
export function generateCity(scene: THREE.Scene): void {
  const windowTex = createWindowTexture();

  const whiteMat = new THREE.MeshStandardMaterial({ map: windowTex, color: 0xffffff, roughness: 0.88, metalness: 0.02 });
  const glassMat = new THREE.MeshStandardMaterial({ map: windowTex, color: 0x9bc0dd, roughness: 0.12, metalness: 0.65 });

  const geo = new THREE.BoxGeometry(1, 1, 1);
  const totalWhite = 150;
  const totalGlass = 55;

  const whiteMesh = new THREE.InstancedMesh(geo, whiteMat, totalWhite);
  const glassMesh = new THREE.InstancedMesh(geo, glassMat, totalGlass);
  whiteMesh.castShadow = false;
  glassMesh.castShadow = false;
  whiteMesh.receiveShadow = false;
  glassMesh.receiveShadow = false;

  const dummy = new THREE.Object3D();
  const place = (mesh: THREE.InstancedMesh, count: number) => {
    let i = 0;
    let guard = 0;
    while (i < count && guard < count * 10) {
      guard++;
      const x = THREE.MathUtils.randFloatSpread(460);
      const z = THREE.MathUtils.randFloat(-300, 60);
      if (Math.abs(x) < 46) continue;
      const w = THREE.MathUtils.randFloat(10, 28);
      const d = THREE.MathUtils.randFloat(10, 28);
      const h = THREE.MathUtils.randFloat(16, 75);
      dummy.position.set(x, h / 2, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      i++;
    }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = true;
  };

  place(whiteMesh, totalWhite);
  place(glassMesh, totalGlass);
  scene.add(whiteMesh, glassMesh);

  const groundGeo = new THREE.PlaneGeometry(3000, 3000);
  const groundMat = new THREE.MeshBasicMaterial({ color: 0xaebdcb });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -65;
  scene.add(ground);
}
