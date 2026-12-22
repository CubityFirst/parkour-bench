import * as THREE from 'three';
import { CityGenerator } from './CityGenerator';
import { CollisionWorld } from './CollisionWorld';
import { GeometryBatcher } from './GeometryBatcher';
import { buildLevelData, type CheckpointDef, type LevelData } from './LevelData';
import { createMaterials, PALETTE, type MaterialSet } from './Materials';
import { Sky, SUN_DIRECTION } from './Sky';

const SHADOW_RANGE = 64;

/**
 * Owns everything visual about the world: the course meshes, the background city,
 * the sky, the lighting rig and the checkpoint / finish markers.
 */
export class Level {
  readonly data: LevelData;
  readonly collision: CollisionWorld;
  readonly group = new THREE.Group();
  readonly sky: Sky;
  readonly sun: THREE.DirectionalLight;

  private readonly materials: MaterialSet;
  private readonly city: CityGenerator;
  private readonly disposables: { dispose(): void }[] = [];
  private readonly pylonIdle: THREE.MeshStandardMaterial;
  private readonly pylonActive: THREE.MeshStandardMaterial;
  private readonly pylonMeshes: THREE.Mesh[][] = [];
  private readonly beacon: THREE.Mesh;
  private readonly beaconMaterial: THREE.MeshBasicMaterial;
  private readonly gateGlow: THREE.Mesh;
  private readonly shadowBasis = { right: new THREE.Vector3(), up: new THREE.Vector3() };
  private time = 0;
  private shadowMapSize = 2048;

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.data = buildLevelData();
    this.collision = new CollisionWorld(this.data.colliders);
    this.materials = createMaterials(renderer.capabilities.getMaxAnisotropy());

    // ---- Course geometry, merged per material
    const batcher = new GeometryBatcher();
    for (const b of this.data.boxes) batcher.addBox(b);
    for (const c of this.data.cylinders) batcher.addCylinder(c);
    for (const mesh of batcher.build(this.materials, true)) {
      this.group.add(mesh);
      this.disposables.push(mesh.geometry);
    }

    // ---- Background city
    this.city = new CityGenerator(this.materials, this.data.footprints);
    this.group.add(this.city.group);

    // ---- Sky, fog and light
    this.sky = new Sky();
    scene.add(this.sky.group);
    scene.fog = new THREE.FogExp2(PALETTE.haze, 0.00135);
    scene.background = new THREE.Color(PALETTE.haze);
    scene.environment = this.sky.createEnvironment(renderer);
    scene.environmentIntensity = 0.55;

    const hemi = new THREE.HemisphereLight(0xb9d6ff, 0xe6e9ee, 1.02);
    scene.add(hemi);

    this.sun = new THREE.DirectionalLight(0xffefd2, 4.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.shadowMapSize, this.shadowMapSize);
    const cam = this.sun.shadow.camera;
    cam.left = -SHADOW_RANGE;
    cam.right = SHADOW_RANGE;
    cam.top = SHADOW_RANGE;
    cam.bottom = -SHADOW_RANGE;
    cam.near = 1;
    cam.far = 420;
    cam.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.radius = 1.4;
    scene.add(this.sun);
    scene.add(this.sun.target);
    // Light-space axes used to snap the shadow frustum to whole texels (no shimmer).
    this.shadowBasis.right.crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIRECTION).normalize();
    this.shadowBasis.up.crossVectors(SUN_DIRECTION, this.shadowBasis.right).normalize();

    // ---- Checkpoint pylons
    this.pylonIdle = new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.6 });
    this.pylonActive = new THREE.MeshStandardMaterial({
      color: PALETTE.red,
      emissive: PALETTE.red,
      emissiveIntensity: 0.85,
      roughness: 0.4,
    });
    const pylonGeo = new THREE.BoxGeometry(0.32, 3.2, 0.32);
    const capGeo = new THREE.BoxGeometry(0.46, 0.5, 0.46);
    this.disposables.push(this.pylonIdle, this.pylonActive, pylonGeo, capGeo);
    for (const cp of this.data.checkpoints) {
      const meshes: THREE.Mesh[] = [];
      for (const p of cp.pylons) {
        const post = new THREE.Mesh(pylonGeo, this.materials.byName.white);
        post.position.set(p.x, p.y + 1.6, p.z);
        post.castShadow = true;
        post.receiveShadow = true;
        const cap = new THREE.Mesh(capGeo, this.pylonIdle);
        cap.position.set(p.x, p.y + 2.95, p.z);
        cap.castShadow = true;
        this.group.add(post, cap);
        meshes.push(cap);
      }
      this.pylonMeshes.push(meshes);
    }

    // ---- Guide beacon: a faint red column of light above the next objective
    const beaconGeo = new THREE.CylinderGeometry(0.22, 0.22, 1, 10, 1, true);
    beaconGeo.translate(0, 0.5, 0);
    this.beaconMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.red,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.beacon = new THREE.Mesh(beaconGeo, this.beaconMaterial);
    this.beacon.scale.set(1, 70, 1);
    this.beacon.renderOrder = 5;
    this.group.add(this.beacon);
    this.disposables.push(beaconGeo, this.beaconMaterial);

    // ---- Finish gate light curtain
    const gate = this.data.finishGate;
    const glowGeo = new THREE.PlaneGeometry(gate.z1 - gate.z0, gate.height);
    const glowMat = new THREE.MeshBasicMaterial({
      color: PALETTE.red,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.gateGlow = new THREE.Mesh(glowGeo, glowMat);
    this.gateGlow.rotation.y = Math.PI / 2;
    this.gateGlow.position.set(gate.x, gate.y + gate.height / 2, (gate.z0 + gate.z1) / 2);
    this.gateGlow.renderOrder = 4;
    this.group.add(this.gateGlow);
    this.disposables.push(glowGeo, glowMat);

    scene.add(this.group);
    this.setActiveCheckpoint(0);
  }

  /** Changes shadow resolution (quality scaling); the old map is released. */
  setShadowMapSize(size: number): void {
    if (size === this.shadowMapSize) return;
    this.shadowMapSize = size;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  /** Lights the pylons of reached checkpoints and moves the beacon to the next objective. */
  setActiveCheckpoint(index: number): void {
    this.pylonMeshes.forEach((meshes, i) => {
      for (const m of meshes) m.material = i <= index ? this.pylonActive : this.pylonIdle;
    });
    const next: CheckpointDef | undefined = this.data.checkpoints[index + 1];
    if (next) {
      this.beacon.position.set(next.x, next.y + 3.4, next.z);
    } else {
      const gate = this.data.finishGate;
      this.beacon.position.set(gate.x, gate.y + gate.height + 1.3, (gate.z0 + gate.z1) / 2);
    }
  }

  /** Per-frame: keep sky and shadow frustum centred on the viewer, animate the markers. */
  update(dt: number, focus: THREE.Vector3, cameraPosition: THREE.Vector3): void {
    this.time += dt;
    this.sky.follow(cameraPosition);

    // Snap the shadow camera to texel-sized steps in light space.
    const texel = (SHADOW_RANGE * 2) / this.shadowMapSize;
    const { right, up } = this.shadowBasis;
    const r = Math.round(focus.dot(right) / texel) * texel;
    const u = Math.round(focus.dot(up) / texel) * texel;
    const f = focus.dot(SUN_DIRECTION);
    const tx = right.x * r + up.x * u + SUN_DIRECTION.x * f;
    const ty = right.y * r + up.y * u + SUN_DIRECTION.y * f;
    const tz = right.z * r + up.z * u + SUN_DIRECTION.z * f;
    this.sun.target.position.set(tx, ty, tz);
    this.sun.position.set(tx + SUN_DIRECTION.x * 210, ty + SUN_DIRECTION.y * 210, tz + SUN_DIRECTION.z * 210);
    this.sun.target.updateMatrixWorld();

    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.6);
    this.beaconMaterial.opacity = 0.16 + pulse * 0.16;
    this.pylonActive.emissiveIntensity = 0.7 + pulse * 0.35;
    (this.gateGlow.material as THREE.MeshBasicMaterial).opacity = 0.12 + pulse * 0.14;
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.city.dispose();
    this.sky.dispose();
    this.materials.dispose();
  }
}
