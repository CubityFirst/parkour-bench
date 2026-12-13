import * as THREE from 'three';
import type { GameMaterials } from './Materials';
import { Rng } from '../utils/random';

interface RouteBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface CityOptions {
  /** The playable corridor that must stay free of background geometry. */
  bounds: RouteBounds;
}

const _matrix = new THREE.Matrix4();
const _quaternion = new THREE.Quaternion();
const _position = new THREE.Vector3();
const _scale = new THREE.Vector3();

export class City {
  readonly group = new THREE.Group();
  readonly beacons: THREE.Mesh[] = [];
  private beaconTime = 0;

  constructor(scene: THREE.Scene, mats: GameMaterials, options: CityOptions) {
    const rng = new Rng(0x9e3779b9);
    const { bounds } = options;
    this.group.name = 'background-city';

    const exMinX = bounds.minX - 40;
    const exMaxX = bounds.maxX + 40;
    const exMinZ = bounds.minZ - 40;
    const exMaxZ = bounds.maxZ + 40;

    const inExclusion = (x: number, z: number, margin: number) =>
      x > exMinX - margin && x < exMaxX + margin && z > exMinZ - margin && z < exMaxZ + margin;

    const variants: {
      material: THREE.Material;
      items: { x: number; z: number; w: number; d: number; h: number; rot: number }[];
    }[] = [
      { material: mats.towerWhite, items: [] },
      { material: mats.towerGlass, items: [] },
      { material: mats.towerGrey, items: [] },
      { material: mats.towerWhite, items: [] },
    ];

    const towers: { x: number; z: number; w: number; d: number; h: number; rot: number }[] = [];

    const centerX = 30;
    const centerZ = -60;
    let attempts = 0;
    while (towers.length < 300 && attempts < 3000) {
      attempts++;
      const angle = rng.range(0, Math.PI * 2);
      const radius = rng.range(115, 620);
      const x = centerX + Math.cos(angle) * radius * rng.range(0.6, 1.25);
      const z = centerZ + Math.sin(angle) * radius * rng.range(0.6, 1.25);
      if (inExclusion(x, z, 52)) continue;

      const distance = Math.hypot(x - centerX, z - centerZ);
      const width = rng.range(10, 27) * (distance > 300 ? 1.4 : 1);
      const depth = rng.range(10, 25) * (distance > 300 ? 1.3 : 1);
      // Close towers stay below the rooftop line; the tall skyline sits farther out.
      const h =
        distance < 230
          ? rng.range(18, 52)
          : rng.range(30, 105) + (distance > 380 ? rng.range(0, 50) : 0);
      towers.push({ x, z, w: width, d: depth, h, rot: rng.range(0, 0.1) });
    }

    // Midground rooftops visible just below the playable route.
    const midground: { x: number; z: number; w: number; d: number; h: number }[] = [];
    const midgroundZones = [
      { x: -55, z: 20, w: 90, d: 180 },
      { x: 155, z: -30, w: 90, d: 220 },
      { x: 30, z: 145, w: 190, d: 90 },
      { x: 20, z: -265, w: 220, d: 90 },
    ];
    for (const zone of midgroundZones) {
      for (let i = 0; i < 14; i++) {
        const x = zone.x + rng.range(-zone.w / 2, zone.w / 2);
        const z = zone.z + rng.range(-zone.d / 2, zone.d / 2);
        if (inExclusion(x, z, 8)) continue;
        midground.push({
          x,
          z,
          w: rng.range(10, 26),
          d: rng.range(10, 26),
          h: rng.range(9, 23),
        });
      }
    }

    for (const item of [...towers, ...midground.map((m) => ({ ...m, rot: 0 }))]) {
      const pick = rng.int(0, variants.length - 1);
      variants[pick]!.items.push(item);
    }

    for (const variant of variants) {
      if (!variant.items.length) continue;
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      const mesh = new THREE.InstancedMesh(geometry, variant.material, variant.items.length);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      variant.items.forEach((item, i) => {
        _position.set(item.x, item.h / 2, item.z);
        _quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), item.rot);
        _scale.set(item.w, item.h, item.d);
        _matrix.compose(_position, _quaternion, _scale);
        mesh.setMatrixAt(i, _matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    }

    // Rooftop mechanical caps break up the skyline silhouettes.
    const capGeometry = new THREE.BoxGeometry(1, 1, 1);
    const capMaterial = mats.concrete;
    const caps = new THREE.InstancedMesh(capGeometry, capMaterial, towers.length);
    let capCount = 0;
    for (const tower of towers) {
      if (!rng.chance(0.6)) continue;
      const w = tower.w * rng.range(0.25, 0.5);
      const d = tower.d * rng.range(0.25, 0.5);
      const h = rng.range(1.5, 4);
      _position.set(tower.x, tower.h + h / 2, tower.z);
      _quaternion.identity();
      _scale.set(w, h, d);
      _matrix.compose(_position, _quaternion, _scale);
      caps.setMatrixAt(capCount++, _matrix);
    }
    caps.count = capCount;
    caps.instanceMatrix.needsUpdate = true;
    this.group.add(caps);

    // Red rooftops and antennas: sparse accents that tie the city to the route.
    const accentMaterial = mats.red;
    const accents = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), accentMaterial, 40);
    let accentCount = 0;
    for (const tower of towers) {
      if (!rng.chance(0.15) || accentCount >= 40) continue;
      _position.set(
        tower.x + tower.w * 0.15,
        tower.h + 1.2,
        tower.z - tower.d * 0.15,
      );
      _quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.range(0, Math.PI));
      _scale.set(tower.w * 0.3, 2.4, tower.d * 0.3);
      _matrix.compose(_position, _quaternion, _scale);
      accents.setMatrixAt(accentCount++, _matrix);
    }
    accents.count = accentCount;
    accents.instanceMatrix.needsUpdate = true;
    this.group.add(accents);

    // A few landmark towers give the skyline a memorable silhouette.
    const landmarkMaterial = mats.towerGlass;
    const landmarkWhite = mats.towerWhite;
    const landmarkAntenna = mats.metal;
    const beaconMaterial = new THREE.MeshStandardMaterial({
      color: 0xff2b22,
      emissive: 0xb91510,
      emissiveIntensity: 1.6,
      roughness: 0.4,
    });
    const landmarks = [
      { x: -150, z: -300, h: 115, w: 32 },
      { x: 230, z: -190, h: 138, w: 28 },
      { x: 260, z: 130, h: 92, w: 36 },
      { x: -90, z: 230, h: 80, w: 34 },
    ];
    for (const l of landmarks) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(l.w, l.h, l.w * 0.82), landmarkMaterial);
      base.position.set(l.x, l.h / 2, l.z);
      this.group.add(base);

      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(l.w * 0.62, l.h * 0.34, l.w * 0.55),
        landmarkWhite,
      );
      upper.position.set(l.x, l.h + l.h * 0.17, l.z);
      this.group.add(upper);

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.6, 32, 6), landmarkAntenna);
      spire.position.set(l.x, l.h * 1.34 + 16, l.z);
      this.group.add(spire);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8), beaconMaterial);
      beacon.position.set(l.x, l.h * 1.34 + 32, l.z);
      this.group.add(beacon);
      this.beacons.push(beacon);
    }

    // Ground plane: a procedural street grid seen far below.
    const groundTexture = this.createGroundTexture();
    groundTexture.repeat.set(42, 42);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(2600, 2600),
      new THREE.MeshStandardMaterial({
        map: groundTexture,
        color: 0x9aa6aa,
        roughness: 0.98,
        metalness: 0,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.2;
    ground.receiveShadow = false;
    this.group.add(ground);

    scene.add(this.group);
  }

  private createGroundTexture(): THREE.CanvasTexture {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rng = new Rng(0xc17c17);

    ctx.fillStyle = '#aab3b5';
    ctx.fillRect(0, 0, size, size);

    const cell = 64;
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        const shade = rng.range(146, 176);
        ctx.fillStyle = `rgb(${shade},${shade + 5},${shade + 7})`;
        ctx.fillRect(x + 7, y + 7, cell - 14, cell - 14);
      }
    }

    ctx.strokeStyle = 'rgba(70,82,88,0.7)';
    ctx.lineWidth = 12;
    for (let i = 0; i <= size; i += cell) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(230,235,235,0.3)';
    ctx.lineWidth = 1;
    for (let i = 30; i < size; i += cell) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }

  update(dt: number): void {
    this.beaconTime += dt;
    const pulse = 0.55 + 0.45 * Math.sin(this.beaconTime * 2.2);
    for (const beacon of this.beacons) {
      const material = beacon.material as THREE.MeshStandardMaterial;
      material.emissiveIntensity = 0.6 + pulse * 1.8;
    }
  }
}
