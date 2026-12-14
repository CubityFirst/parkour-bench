import * as THREE from 'three';
import { makeFacadeTexture } from './Materials';

function randomGenerator(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export class CityGenerator {
  readonly group = new THREE.Group();
  private readonly clouds: THREE.Sprite[] = [];

  constructor(scene: THREE.Scene) {
    this.group.name = 'Procedural city';
    scene.add(this.group);
    this.buildGround();
    this.buildBuildings();
    this.buildClouds();
  }

  update(time: number): void {
    for (let index = 0; index < this.clouds.length; index++) {
      const cloud = this.clouds[index];
      cloud.position.x += Math.sin(time * 0.015 + index) * 0.0007;
    }
  }

  private buildGround(): void {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 1600),
      new THREE.MeshStandardMaterial({ color: 0x6f8993, roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -43, -220);
    ground.receiveShadow = true;
    this.group.add(ground);

    const roadMaterial = new THREE.MeshBasicMaterial({ color: 0x405963 });
    for (const x of [-95, -48, 48, 95]) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(7, 900), roadMaterial);
      road.rotation.x = -Math.PI / 2;
      road.position.set(x, -42.96, -220);
      this.group.add(road);
    }
  }

  private buildBuildings(): void {
    const random = randomGenerator(98321);
    const count = 250;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const materials = [0, 1, 2].map((variant) => new THREE.MeshStandardMaterial({
      map: makeFacadeTexture(variant, true),
      color: variant === 2 ? 0xa5c6d2 : 0xffffff,
      roughness: variant === 2 ? 0.32 : 0.57,
      metalness: variant === 2 ? 0.18 : 0.04,
    }));
    const meshes = materials.map((material) => {
      const mesh = new THREE.InstancedMesh(geometry, material, Math.ceil(count / 3));
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      this.group.add(mesh);
      return mesh;
    });
    const caps = new THREE.InstancedMesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: 0xdde5e5, roughness: 0.88 }),
      count,
    );
    this.group.add(caps);

    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const indices = [0, 0, 0];
    for (let index = 0; index < count; index++) {
      const side = index % 2 === 0 ? -1 : 1;
      const lane = Math.floor(random() * 5);
      const x = side * (34 + lane * 34 + random() * 17);
      const z = 100 - random() * 720;
      const width = 10 + random() * 19;
      const depth = 10 + random() * 23;
      let height = 24 + random() * 62;
      if (lane > 2 && random() > 0.6) height += 35;
      const base = -42.8;
      const variant = index % 3;
      position.set(x, base + height * 0.5, z);
      scale.set(width, height, depth);
      matrix.compose(position, quaternion, scale);
      meshes[variant].setMatrixAt(indices[variant]++, matrix);

      position.y = base + height + 0.18;
      scale.set(width + 0.25, 0.36, depth + 0.25);
      matrix.compose(position, quaternion, scale);
      caps.setMatrixAt(index, matrix);
    }
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;

    const towerMaterial = new THREE.MeshStandardMaterial({
      color: 0x6e9fb3, roughness: 0.25, metalness: 0.28,
    });
    for (let index = 0; index < 22; index++) {
      const tower = new THREE.Mesh(geometry, towerMaterial);
      const side = index % 2 ? -1 : 1;
      tower.position.set(side * (160 + random() * 240), 5 + random() * 45, 50 - random() * 700);
      tower.scale.set(18 + random() * 25, 90 + random() * 95, 18 + random() * 28);
      this.group.add(tower);
    }
  }

  private buildClouds(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    if (!context) return;
    const blobs = [
      [115, 145, 90], [205, 105, 110], [300, 135, 105], [385, 155, 72], [250, 175, 145],
    ];
    for (const [x, y, radius] of blobs) {
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, 'rgba(255,255,255,.85)');
      gradient.addColorStop(0.5, 'rgba(255,255,255,.55)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      context.fillStyle = gradient;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const random = randomGenerator(511);
    for (let index = 0; index < 13; index++) {
      const material = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0.48, depthWrite: false });
      const cloud = new THREE.Sprite(material);
      cloud.position.set((random() - 0.5) * 700, 75 + random() * 90, 60 - random() * 700);
      const width = 90 + random() * 110;
      cloud.scale.set(width, width * 0.5, 1);
      this.clouds.push(cloud);
      this.group.add(cloud);
    }
  }
}
