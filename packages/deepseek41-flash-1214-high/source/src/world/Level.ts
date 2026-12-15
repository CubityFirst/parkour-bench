import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CHECKPOINT_DEFS, CheckpointDef } from './Checkpoints';
import {
  createFloorArrowTexture,
  createFloorWordTexture,
  createSignMaterial,
  createSignTexture,
  createScaledBoxGeometry,
  MaterialLibrary,
} from './materials';

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface HintZone {
  id: string;
  /** Player z must be within [minZ, maxZ]. */
  minZ: number;
  maxZ: number;
  keys: string[];
  text: string;
}

export interface FinishZone {
  z: number;
  minX: number;
  maxX: number;
  topY: number;
}

export interface CheckpointVisual {
  def: CheckpointDef;
  group: THREE.Group;
  lights: THREE.MeshStandardMaterial[];
  sign: THREE.Mesh;
  idleMat: THREE.Material;
  clearedMat: THREE.Material;
  active: boolean;
}

interface RoofSpec {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

interface DashSpec {
  x: number;
  y: number;
  z: number;
  yaw: number;
  len: number;
}

interface StaticBoxSpec {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rx: number;
  ry: number;
  rz: number;
}

interface StaticCylinderSpec {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
}

interface StaticBatch<T> {
  mat: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  items: T[];
}

const ROOFS: Record<string, RoofSpec> = {
  A: { id: 'A', minX: -9, maxX: 9, minZ: -31, maxZ: 22, topY: 44.0 },
  B: { id: 'B', minX: -7, maxX: 7, minZ: -56, maxZ: -34.6, topY: 43.2 },
  C: { id: 'C', minX: -10, maxX: 0, minZ: -69.5, maxZ: -60.6, topY: 43.8 },
  D: { id: 'D', minX: -3, maxX: 8, minZ: -82.5, maxZ: -74.3, topY: 44.1 },
  E: { id: 'E', minX: 1, maxX: 10, minZ: -96.5, maxZ: -87.3, topY: 43.6 },
  F: { id: 'F', minX: -5, maxX: 10, minZ: -150, maxZ: -101.4, topY: 42.6 },
  G: { id: 'G', minX: -7, maxX: 11, minZ: -215, maxZ: -152.5, topY: 42.2 },
  H: { id: 'H', minX: -6, maxX: 10, minZ: -275, maxZ: -229.5, topY: 42.6 },
  I: { id: 'I', minX: -10, maxX: 6, minZ: -336, maxZ: -288.6, topY: 43.2 },
  J: { id: 'J', minX: -8, maxX: 8, minZ: -374.5, maxZ: -341.0, topY: 43.4 },
  K: { id: 'K', minX: -10, maxX: 2, minZ: -390.0, maxZ: -379.2, topY: 44.1 },
  L: { id: 'L', minX: -2, maxX: 10, minZ: -405.5, maxZ: -394.6, topY: 44.4 },
  M: { id: 'M', minX: -10, maxX: 10, minZ: -456.0, maxZ: -410.1, topY: 43.9 },
};

export class Level {
  readonly group = new THREE.Group();
  readonly collision = new CollisionWorld();
  readonly checkpointVisuals: CheckpointVisual[] = [];
  readonly spawn: SpawnPoint = { x: 0, y: 44, z: 14, yaw: 0 };
  readonly killY = 26;
  readonly finish: FinishZone = { z: -430.0, minX: -9.5, maxX: 9.5, topY: 43.9 };

  readonly hints: HintZone[] = [
    { id: 'move', minZ: 5.5, maxZ: 22, keys: ['W', 'A', 'S', 'D'], text: 'Move with WASD — look around with the mouse.' },
    { id: 'sprint', minZ: -0.5, maxZ: 5.5, keys: ['SHIFT'], text: 'Hold SHIFT to sprint. Momentum is everything.' },
    { id: 'vault1', minZ: -8.8, maxZ: -0.5, keys: ['E'], text: 'Vault the red barrier — or sprint-jump over it.' },
    { id: 'slide1', minZ: -15.5, maxZ: -8.8, keys: ['CTRL', 'C'], text: 'Hold CTRL or C to slide under the duct.' },
    { id: 'jump1', minZ: -28.5, maxZ: -22.0, keys: ['SPACE'], text: 'Sprint + SPACE to clear the gap.' },
    { id: 'jump2', minZ: -49.0, maxZ: -40.0, keys: ['SHIFT', 'SPACE'], text: 'Sprint-jump the rooftop gaps. Land and keep running.' },
    { id: 'slide3a', minZ: -160.0, maxZ: -153.5, keys: ['CTRL'], text: 'Slide under the low ducts — keep your speed.' },
    { id: 'slide3b', minZ: -176.4, maxZ: -170.0, keys: ['CTRL'], text: 'Stay low under the vent bank. Jump out to stand.' },
    { id: 'slide3c', minZ: -189.0, maxZ: -183.2, keys: ['CTRL'], text: 'One more slide. Keep your line straight.' },
    { id: 'wall1', minZ: -210.5, maxZ: -203.2, keys: ['SPACE'], text: 'Jump beside the red wall to wall-run — SPACE again to kick off.' },
    { id: 'vault2', minZ: -252.5, maxZ: -243.9, keys: ['E'], text: 'Vault the red barrier and cut left toward the next wall.' },
    { id: 'wall2', minZ: -272.5, maxZ: -265.0, keys: ['SPACE'], text: 'Run the left wall to cross the gap — jump to kick off.' },
    { id: 'vault3', minZ: -314.5, maxZ: -306.5, keys: ['E'], text: 'Vault the barrier without breaking stride.' },
    { id: 'slide4', minZ: -323.0, maxZ: -316.2, keys: ['CTRL'], text: 'Slide under the final duct.' },
    { id: 'jump5', minZ: -334.5, maxZ: -329.5, keys: ['SPACE'], text: 'Jump the gap into the final sprint.' },
    { id: 'final', minZ: -367.0, maxZ: -354.0, keys: ['SHIFT', 'SPACE'], text: 'Final sprint! Jump the rooftops and hit the red finish arch.' },
    { id: 'finish', minZ: -424.5, maxZ: -414.0, keys: ['SPACE'], text: 'Sprint through the finish arch!' },
  ];

  private readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  private readonly unitPlane = new THREE.PlaneGeometry(1, 1);
  private readonly unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
  private readonly up = new THREE.Vector3(0, 1, 0);

  private readonly arrowMat: THREE.MeshBasicMaterial;
  private readonly dashSpecs: DashSpec[] = [];
  private readonly wordMaterials = new Map<string, THREE.MeshBasicMaterial>();
  private readonly signMaterials: THREE.Material[] = [];
  private readonly boxBatches = new Map<string, StaticBatch<StaticBoxSpec>>();
  private readonly cylinderBatches = new Map<string, StaticBatch<StaticCylinderSpec>>();

  constructor(private readonly mats: MaterialLibrary) {
    this.group.name = 'Level';

    this.arrowMat = new THREE.MeshBasicMaterial({
      map: createFloorArrowTexture('#f02f26', 3),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });

    this.buildRooftops();
    this.buildScenicSkybridge();
    this.decorateSection1();
    this.decorateSection2();
    this.decorateSection3();
    this.decorateSection4And5();
    this.decorateSection6();
    this.buildCheckpoints();
    this.buildFinishArch();
    this.flushStaticBatches();
    this.flushRouteDashes();
  }

  /* ------------------------------------------------------------------ */
  /* Visual state helpers                                               */
  /* ------------------------------------------------------------------ */

  setCheckpointActive(index: number, active: boolean): void {
    const visual = this.checkpointVisuals[index - 1];
    if (!visual) return;
    visual.active = active;
    visual.sign.material = active ? visual.clearedMat : visual.idleMat;
    for (const mat of visual.lights) {
      if (active) {
        mat.color.setHex(0xecfbff);
        mat.emissive.setHex(0x8fd8ff);
        mat.emissiveIntensity = 1.35;
      } else {
        mat.color.setHex(0xff3a2e);
        mat.emissive.setHex(0xff2218);
        mat.emissiveIntensity = 0.85;
      }
    }
  }

  resetCheckpointVisuals(): void {
    for (const visual of this.checkpointVisuals) {
      visual.active = false;
      visual.sign.material = visual.idleMat;
      for (const mat of visual.lights) {
        mat.color.setHex(0xff3a2e);
        mat.emissive.setHex(0xff2218);
        mat.emissiveIntensity = 0.85;
      }
    }
  }

  update(time: number): void {
    // Gentle pulse on active checkpoint beacons.
    const glow = 1.05 + Math.sin(time * 5.0) * 0.25;
    for (const visual of this.checkpointVisuals) {
      if (!visual.active) continue;
      for (const mat of visual.lights) mat.emissiveIntensity = glow + 0.25;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Shared builders                                                    */
  /* ------------------------------------------------------------------ */

  /**
   * Queues a static box. Boxes are merged into per-material InstancedMeshes at the
   * end of level construction, keeping draw calls low for both the colour and shadow passes.
   */
  private addBox(
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    yCenter: number,
    z: number,
    opts: { castShadow?: boolean; receiveShadow?: boolean; yaw?: number; rx?: number; rz?: number } = {},
  ): void {
    const castShadow = opts.castShadow ?? true;
    const receiveShadow = opts.receiveShadow ?? false;
    const key = `${mat.uuid}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}`;
    let batch = this.boxBatches.get(key);
    if (!batch) {
      batch = { mat, castShadow, receiveShadow, items: [] };
      this.boxBatches.set(key, batch);
    }
    batch.items.push({
      x,
      y: yCenter,
      z,
      w,
      h,
      d,
      rx: opts.rx ?? 0,
      ry: opts.yaw ?? 0,
      rz: opts.rz ?? 0,
    });
  }

  private addPlane(
    w: number,
    h: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rotY = 0,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.unitPlane, mat);
    mesh.scale.set(w, h, 1);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    this.group.add(mesh);
    return mesh;
  }

  private addCylinder(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    radius: number,
    mat: THREE.Material,
    castShadow = true,
  ): void {
    const dir = new THREE.Vector3(bx - ax, by - ay, bz - az);
    const len = dir.length();
    if (len < 1e-5) return;
    const key = `cyl|${mat.uuid}|${castShadow ? 1 : 0}`;
    let batch = this.cylinderBatches.get(key);
    if (!batch) {
      batch = { mat, castShadow, receiveShadow: castShadow, items: [] };
      this.cylinderBatches.set(key, batch);
    }
    batch.items.push({
      position: new THREE.Vector3((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2),
      quaternion: new THREE.Quaternion().setFromUnitVectors(this.up, dir.normalize()),
      scale: new THREE.Vector3(radius * 2, len, radius * 2),
    });
  }

  private flushStaticBatches(): void {
    const dummy = new THREE.Object3D();
    for (const batch of this.boxBatches.values()) {
      if (batch.items.length === 0) continue;
      const mesh = new THREE.InstancedMesh(this.unitBox, batch.mat, batch.items.length);
      mesh.name = 'LevelBoxes';
      batch.items.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(b.rx, b.ry, b.rz);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = batch.castShadow;
      mesh.receiveShadow = batch.receiveShadow;
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    }
    for (const batch of this.cylinderBatches.values()) {
      if (batch.items.length === 0) continue;
      const mesh = new THREE.InstancedMesh(this.unitCylinder, batch.mat, batch.items.length);
      mesh.name = 'LevelCylinders';
      batch.items.forEach((c, i) => {
        dummy.position.copy(c.position);
        dummy.quaternion.copy(c.quaternion);
        dummy.scale.copy(c.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = batch.castShadow;
      mesh.receiveShadow = batch.receiveShadow;
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    }
  }

  private addHazardStrip(x: number, z: number, width: number, depth: number, topY: number, yaw = 0): THREE.Mesh {
    const tex = this.mats.textures.hazard.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, width / 2.2), 1);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      depthWrite: false,
    });
    const geo = new THREE.PlaneGeometry(width, depth);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = yaw;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, topY + 0.022, z);
    mesh.renderOrder = 2;
    this.group.add(mesh);
    return mesh;
  }

  private addFloorArrow(x: number, z: number, topY: number, width = 1.7, depth = 1.7, yaw = 0): void {
    const mesh = new THREE.Mesh(this.unitPlane, this.arrowMat);
    mesh.scale.set(width, depth, 1);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = yaw;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, topY + 0.03, z);
    mesh.renderOrder = 3;
    this.group.add(mesh);
  }

  private addFloorWord(
    text: string,
    x: number,
    z: number,
    topY: number,
    width: number,
    depth: number,
    color = '#f02f26',
    sub?: string,
  ): void {
    const key = `${text}|${color}|${sub ?? ''}`;
    let mat = this.wordMaterials.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        map: createFloorWordTexture(text, color, sub),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      });
      this.wordMaterials.set(key, mat);
    }
    const mesh = new THREE.Mesh(this.unitPlane, mat);
    mesh.scale.set(width, depth, 1);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, topY + 0.028, z);
    mesh.renderOrder = 3;
    this.group.add(mesh);
  }

  private addRouteLine(points: Array<[number, number]>, topY: number, dashLen = 0.9, gap = 1.35): void {
    const y = topY + 0.038;
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i];
      const [x2, z2] = points[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const ux = dx / len;
      const uz = dz / len;
      const yaw = Math.atan2(ux, uz);
      const step = dashLen + gap;
      for (let d = 0.65; d + dashLen * 0.5 <= len + 0.3; d += step) {
        const half = dashLen * 0.5;
        const dd = Math.min(d + half, len);
        this.dashSpecs.push({ x: x1 + ux * dd, y, z: z1 + uz * dd, yaw, len: dashLen });
      }
    }
  }

  private flushRouteDashes(): void {
    if (this.dashSpecs.length === 0) return;
    const mat = new THREE.MeshBasicMaterial({ color: 0xf02f26, toneMapped: false });
    const mesh = new THREE.InstancedMesh(this.unitBox, mat, this.dashSpecs.length);
    mesh.name = 'RouteDashes';
    const dummy = new THREE.Object3D();
    this.dashSpecs.forEach((d, i) => {
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, d.yaw, 0);
      dummy.scale.set(0.14, 0.022, d.len);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.computeBoundingSphere();
    this.group.add(mesh);
  }

  private addRedFloorLine(x: number, z: number, topY: number, width: number, depth: number, mat?: THREE.Material): void {
    this.addBox(width, 0.028, depth, mat ?? this.mats.redBright, x, topY + 0.018, z, { castShadow: false });
  }

  private addRailing(x: number, z1: number, z2: number, topY: number): void {
    const minZ = Math.min(z1, z2);
    const maxZ = Math.max(z1, z2);
    const len = maxZ - minZ;
    const cz = (minZ + maxZ) * 0.5;
    // Glass infill.
    this.addBox(0.035, 0.8, len, this.mats.glass, x, topY + 0.56, cz, { castShadow: false, receiveShadow: false });
    // Top rail and lower kerb.
    this.addBox(0.1, 0.07, len + 0.06, this.mats.darkMetal, x, topY + 1.03, cz);
    this.addBox(0.08, 0.09, len, this.mats.midMetal, x, topY + 0.14, cz);
    // Posts.
    const bays = Math.max(1, Math.round(len / 2.7));
    for (let i = 0; i <= bays; i++) {
      const pz = minZ + (len * i) / bays;
      this.addBox(0.075, 1.04, 0.075, this.mats.darkMetal, x, topY + 0.52, pz);
    }
    this.collision.add({
      id: `rail-${x.toFixed(1)}-${minZ.toFixed(1)}`,
      kind: 'rail',
      minX: x - 0.08,
      maxX: x + 0.08,
      minY: topY,
      maxY: topY + 1.06,
      minZ,
      maxZ,
    });
  }

  private addSideRails(roof: RoofSpec, opts: { left?: boolean; right?: boolean; back?: boolean } = {}): void {
    const margin = 0.45;
    const xL = roof.minX + 0.14;
    const xR = roof.maxX - 0.14;
    if (opts.left !== false) {
      this.addRailing(xL, roof.minZ + margin, roof.maxZ - margin, roof.topY);
      // Cover the rear corners so the only practical way off the roof is along the route.
      this.addBox(Math.min(2.2, (roof.maxX - roof.minX) * 0.24), 1.04, 0.07, this.mats.offWhite, xL + Math.min(2.2, (roof.maxX - roof.minX) * 0.24) * 0.5, roof.topY + 0.52, roof.maxZ - 0.14);
    }
    if (opts.right !== false) {
      this.addRailing(xR, roof.minZ + margin, roof.maxZ - margin, roof.topY);
    }
    if (opts.back) {
      this.addRailingAlongX(roof.minX + margin, roof.maxX - margin, roof.maxZ - 0.14, roof.topY);
    }
  }

  private addRailingAlongX(x1: number, x2: number, z: number, topY: number): void {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const len = maxX - minX;
    const cx = (minX + maxX) * 0.5;
    this.addBox(len, 0.8, 0.035, this.mats.glass, cx, topY + 0.56, z, { castShadow: false, receiveShadow: false });
    this.addBox(len + 0.06, 0.07, 0.1, this.mats.darkMetal, cx, topY + 1.03, z);
    this.addBox(len, 0.09, 0.08, this.mats.midMetal, cx, topY + 0.14, z);
    const bays = Math.max(1, Math.round(len / 2.7));
    for (let i = 0; i <= bays; i++) {
      this.addBox(0.075, 1.04, 0.075, this.mats.darkMetal, minX + (len * i) / bays, topY + 0.52, z);
    }
    this.collision.add({
      id: `railx-${z.toFixed(1)}`,
      kind: 'rail',
      minX,
      maxX,
      minY: topY,
      maxY: topY + 1.06,
      minZ: z - 0.08,
      maxZ: z + 0.08,
    });
  }

  private addRoof(spec: RoofSpec): void {
    const w = spec.maxX - spec.minX;
    const d = spec.maxZ - spec.minZ;
    const cx = (spec.minX + spec.maxX) * 0.5;
    const cz = (spec.minZ + spec.maxZ) * 0.5;
    // Building body uses a single facade material (one draw call); the concrete roof
    // is a separate UV-tiled plane on top, so each building costs two draw calls total.
    const geo = createScaledBoxGeometry(w, spec.topY, d, 8, 8, 7);
    const mesh = new THREE.Mesh(geo, this.mats.facade);
    mesh.position.set(cx, spec.topY * 0.5, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = `Roof-${spec.id}`;
    this.group.add(mesh);

    const topGeo = new THREE.PlaneGeometry(w, d);
    const topUv = topGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < topUv.count; i++) {
      topUv.setXY(i, (topUv.getX(i) * w) / 8, (topUv.getY(i) * d) / 8);
    }
    topUv.needsUpdate = true;
    topGeo.rotateX(-Math.PI / 2);
    const topMesh = new THREE.Mesh(topGeo, this.mats.roof);
    topMesh.position.set(cx, spec.topY + 0.004, cz);
    topMesh.castShadow = false;
    topMesh.receiveShadow = true;
    topMesh.name = `RoofTop-${spec.id}`;
    this.group.add(topMesh);

    // Crisp cornice band under the roofline for believable scale and shadow depth.
    const bandY = spec.topY - 0.34;
    const bandH = 0.3;
    this.addBox(w + 0.24, bandH, 0.22, this.mats.offWhite, cx, bandY, spec.minZ - 0.04);
    this.addBox(w + 0.24, bandH, 0.22, this.mats.offWhite, cx, bandY, spec.maxZ + 0.04);
    this.addBox(0.22, bandH, d + 0.24, this.mats.offWhite, spec.minX - 0.04, bandY, cz);
    this.addBox(0.22, bandH, d + 0.24, this.mats.offWhite, spec.maxX + 0.04, bandY, cz);

    // Subtle vertical pilasters on the long facades.
    const pilasterEvery = 14;
    const count = Math.max(2, Math.floor(d / pilasterEvery));
    for (let i = 1; i < count; i++) {
      const pz = spec.minZ + (d * i) / count;
      this.addBox(0.36, spec.topY - 0.8, 0.5, this.mats.offWhite, spec.minX - 0.14, (spec.topY - 0.8) * 0.5, pz, { castShadow: false });
      this.addBox(0.36, spec.topY - 0.8, 0.5, this.mats.offWhite, spec.maxX + 0.14, (spec.topY - 0.8) * 0.5, pz, { castShadow: false });
    }

    this.collision.add({
      id: `roof-${spec.id}`,
      kind: 'roof',
      minX: spec.minX,
      maxX: spec.maxX,
      minY: 0,
      maxY: spec.topY,
      minZ: spec.minZ,
      maxZ: spec.maxZ,
      mantle: true,
      tag: 'roof',
    });
  }

  private buildRooftops(): void {
    for (const key of Object.keys(ROOFS)) {
      this.addRoof(ROOFS[key]);
    }
  }

  /**
   * Scenic annex and narrow red-truss skybridge beside Roof F. It is optional to
   * explore (the side railing separates it from the main route) and gives the
   * long sprint roof a strong piece of architectural framing on the left.
   */
  private buildScenicSkybridge(): void {
    const ax0 = -19.5;
    const ax1 = -10.2;
    const az0 = -131.8;
    const az1 = -118.8;
    const annexTop = 41.9;
    const acx = (ax0 + ax1) * 0.5;
    const acz = (az0 + az1) * 0.5;
    const aw = ax1 - ax0;
    const ad = az1 - az0;

    // Annex building body + concrete roof plate.
    const body = new THREE.Mesh(createScaledBoxGeometry(aw, annexTop, ad, 8, 8, 7), this.mats.facade);
    body.position.set(acx, annexTop * 0.5, acz);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);
    const topGeo = new THREE.PlaneGeometry(aw, ad);
    const topUv = topGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < topUv.count; i++) {
      topUv.setXY(i, (topUv.getX(i) * aw) / 8, (topUv.getY(i) * ad) / 8);
    }
    topUv.needsUpdate = true;
    topGeo.rotateX(-Math.PI / 2);
    const top = new THREE.Mesh(topGeo, this.mats.roof);
    top.position.set(acx, annexTop + 0.004, acz);
    top.receiveShadow = true;
    this.group.add(top);

    // Parapet lip around the annex roof.
    this.addBox(aw + 0.3, 0.24, 0.3, this.mats.offWhite, acx, annexTop - 0.16, az0 - 0.05);
    this.addBox(aw + 0.3, 0.24, 0.3, this.mats.offWhite, acx, annexTop - 0.16, az1 + 0.05);
    this.addBox(0.3, 0.24, ad + 0.3, this.mats.offWhite, ax0 - 0.05, annexTop - 0.16, acz);
    this.addBox(0.3, 0.24, ad + 0.3, this.mats.offWhite, ax1 + 0.05, annexTop - 0.16, acz);

    // Glass-railed back edge and side walls (the bridge side stays open).
    this.addRailingAlongX(ax0 + 0.5, ax1 - 2.6, az1 - 0.16, annexTop);
    this.addRailing(ax0 + 0.16, az0 + 0.5, az1 - 0.5, annexTop);

    // Narrow skybridge deck linking the annex to Roof F.
    const deckMinX = -10.3;
    const deckMaxX = -5.05;
    const deckCx = (deckMinX + deckMaxX) * 0.5;
    const deckLen = deckMaxX - deckMinX;
    const deckZ = -125.2;
    const deckHalfD = 1.0;
    const deckTop = 42.18;
    this.addBox(deckLen, 0.26, deckHalfD * 2, this.mats.white, deckCx, deckTop - 0.13, deckZ);
    this.addBox(deckLen + 0.2, 0.08, deckHalfD * 2 + 0.2, this.mats.concreteDark, deckCx, deckTop - 0.3, deckZ, { castShadow: false });
    // Red threshold strips and a painted centre runner line.
    this.addBox(0.24, 0.025, deckHalfD * 1.8, this.mats.redBright, deckMinX + 0.2, deckTop + 0.015, deckZ, { castShadow: false });
    this.addBox(0.24, 0.025, deckHalfD * 1.8, this.mats.redBright, deckMaxX - 0.2, deckTop + 0.015, deckZ, { castShadow: false });
    this.addBox(deckLen - 1.1, 0.022, 0.12, this.mats.redBright, deckCx, deckTop + 0.014, deckZ, { castShadow: false });

    // Red steel trusses on both sides of the bridge.
    for (const zSide of [deckZ - deckHalfD - 0.13, deckZ + deckHalfD + 0.13]) {
      const chordY = deckTop + 2.15;
      this.addBox(deckLen + 0.25, 0.16, 0.16, this.mats.red, deckCx, chordY, zSide);
      this.addBox(deckLen + 0.1, 0.14, 0.14, this.mats.redDark, deckCx, deckTop + 0.12, zSide);
      // Verticals.
      for (const px of [deckMinX + 0.1, deckCx, deckMaxX - 0.1]) {
        this.addBox(0.15, 2.0, 0.15, this.mats.red, px, deckTop + 1.08, zSide);
      }
      // Diagonal braces (rise to the right): two bays per truss.
      const dx = (deckLen - 0.2) / 2;
      const dy = 1.95;
      const diagLen = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      this.addBox(diagLen, 0.09, 0.09, this.mats.offWhite, deckMinX + 0.05 + dx * 0.5, deckTop + 0.12 + dy * 0.5, zSide, {
        rz: ang,
      });
      this.addBox(diagLen, 0.09, 0.09, this.mats.offWhite, deckMinX + 0.15 + dx * 1.5, deckTop + 0.12 + dy * 0.5, zSide, {
        rz: ang,
      });
      // Low glass side panel along the deck.
      this.addBox(deckLen - 0.2, 0.62, 0.035, this.mats.glass, deckCx, deckTop + 0.42, zSide, { castShadow: false });
      // Rail-height collider so nobody accidentally slips through the truss.
      this.collision.add({
        id: `skybridge-side-${zSide.toFixed(1)}`,
        kind: 'rail',
        minX: deckMinX,
        maxX: deckMaxX,
        minY: deckTop,
        maxY: deckTop + 1.1,
        minZ: zSide - 0.07,
        maxZ: zSide + 0.07,
      });
    }

    // Annex rooftop dressing.
    this.addACUnit(acx - 1.4, az0 + 2.6, 2.0, 2.4, 1.15, annexTop, { collider: true });
    this.addPipeOnRoof(ax1 - 0.8, az0 + 0.8, ax1 - 0.8, az1 - 0.8, annexTop, 0.26, 0.08);
    this.addGlassRailFlag(ax1 - 1.2, az1 - 1.2, annexTop, 3.2);

    // Colliders: annex roof and bridge deck. The main route's left railing keeps these optional.
    this.collision.add({
      id: 'annex-roof',
      kind: 'roof',
      minX: ax0,
      maxX: ax1,
      minY: 0,
      maxY: annexTop,
      minZ: az0,
      maxZ: az1,
      mantle: true,
      tag: 'annex',
    });
    this.collision.add({
      id: 'skybridge-deck',
      kind: 'solid',
      minX: deckMinX,
      maxX: deckMaxX,
      minY: 40.5,
      maxY: deckTop,
      minZ: deckZ - deckHalfD,
      maxZ: deckZ + deckHalfD,
      mantle: true,
    });
  }

  private addACUnit(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    roofY: number,
    opts: { bodyMat?: THREE.Material; collider?: boolean; fan?: boolean } = {},
  ): void {
    const body = opts.bodyMat ?? this.mats.white;
    this.addBox(w, h, d, body, x, roofY + h * 0.5, z);
    // Feet / plinth.
    this.addBox(w + 0.12, 0.1, d + 0.12, this.mats.concreteDark, x, roofY + 0.05, z);
    // Lid trim.
    this.addBox(w + 0.1, 0.08, d + 0.1, this.mats.offWhite, x, roofY + h + 0.02, z);
    // Louvres on the approach face (+Z).
    for (let i = 0; i < 5; i++) {
      const ly = roofY + 0.22 + i * (h - 0.42) * 0.25;
      this.addBox(w * 0.78, 0.035, 0.035, this.mats.darkMetal, x, ly, z + d * 0.5 + 0.018, { castShadow: false });
    }
    // Side vent panel.
    this.addBox(0.035, h * 0.58, d * 0.68, this.mats.offWhite, x - w * 0.5 - 0.018, roofY + h * 0.52, z, { castShadow: false });
    if (opts.fan !== false) {
      const r = Math.min(w, d) * 0.31;
      const fy = roofY + h + 0.09;
      const fan = new THREE.Mesh(this.unitCylinder, this.mats.darkMetal);
      fan.position.set(x, fy, z);
      fan.scale.set(r * 2, 0.06, r * 2);
      fan.castShadow = false;
      this.group.add(fan);
      const hub = new THREE.Mesh(this.unitCylinder, this.mats.midMetal);
      hub.position.set(x, fy + 0.04, z);
      hub.scale.set(r * 0.46, 0.05, r * 0.46);
      hub.castShadow = false;
      this.group.add(hub);
      this.addBox(r * 1.8, 0.035, 0.07, this.mats.midMetal, x, fy + 0.065, z, { castShadow: false });
      this.addBox(0.07, 0.035, r * 1.8, this.mats.midMetal, x, fy + 0.065, z, { castShadow: false });
    }
    if (opts.collider !== false) {
      this.collision.add({
        id: `ac-${x.toFixed(1)}-${z.toFixed(1)}`,
        kind: 'solid',
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minY: roofY,
        maxY: roofY + h + 0.06,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
      });
    }
  }

  private addSkylight(x: number, z: number, w: number, d: number, roofY: number, opts: { collider?: boolean } = {}): void {
    const frame = this.mats.darkMetal;
    const h = 0.28;
    this.addBox(w, 0.12, d, frame, x, roofY + 0.12, z);
    this.addBox(w - 0.24, 0.07, d - 0.24, this.mats.glass, x, roofY + 0.22, z, { castShadow: false, receiveShadow: false });
    // Raised mullions.
    this.addBox(0.08, 0.09, d - 0.2, frame, x - w * 0.24, roofY + 0.25, z, { castShadow: false });
    this.addBox(0.08, 0.09, d - 0.2, frame, x + w * 0.24, roofY + 0.25, z, { castShadow: false });
    this.addBox(w - 0.2, 0.09, 0.08, frame, x, roofY + 0.25, z - d * 0.25, { castShadow: false });
    this.addBox(w - 0.2, 0.09, 0.08, frame, x, roofY + 0.25, z + d * 0.25, { castShadow: false });
    this.addBox(w + 0.12, 0.08, 0.14, this.mats.midMetal, x, roofY + 0.16, z - d * 0.5, { castShadow: false });
    this.addBox(w + 0.12, 0.08, 0.14, this.mats.midMetal, x, roofY + 0.16, z + d * 0.5, { castShadow: false });
    if (opts.collider !== false) {
      this.collision.add({
        id: `skylight-${x.toFixed(1)}-${z.toFixed(1)}`,
        kind: 'obstacle',
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minY: roofY,
        maxY: roofY + h,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
      });
    }
  }

  private addBulkhead(
    cx: number,
    cz: number,
    w: number,
    d: number,
    h: number,
    roofY: number,
    doorSide: 'px' | 'pz',
    doorOffset = 0,
  ): void {
    this.addBox(w, h, d, this.mats.white, cx, roofY + h * 0.5, cz);
    this.addBox(w + 0.24, 0.24, d + 0.24, this.mats.offWhite, cx, roofY + h + 0.12, cz);
    this.addBox(w + 0.08, 0.16, d + 0.08, this.mats.concreteDark, cx, roofY + 0.08, cz);
    // Small roof vent on top.
    this.addBox(0.9, 0.55, 0.9, this.mats.offWhite, cx + (cx > 0 ? -w * 0.16 : w * 0.16), roofY + h + 0.51, cz, { castShadow: true });
    this.addBox(1.04, 0.08, 1.04, this.mats.darkMetal, cx + (cx > 0 ? -w * 0.16 : w * 0.16), roofY + h + 0.82, cz, { castShadow: false });

    const doorW = 1.0;
    const doorH = 2.12;
    if (doorSide === 'pz') {
      const zf = cz + d * 0.5;
      const dx = cx + doorOffset;
      this.addBox(doorW + 0.16, doorH + 0.14, 0.06, this.mats.darkMetal, dx, roofY + (doorH + 0.14) * 0.5 + 0.02, zf + 0.025);
      this.addBox(doorW, doorH, 0.08, this.mats.red, dx, roofY + 0.04 + doorH * 0.5, zf + 0.055);
      this.addBox(0.08, 0.22, 0.08, this.mats.darkMetal, dx + doorW * 0.32, roofY + 1.02, zf + 0.11, { castShadow: false });
      this.addBox(doorW * 0.42, 0.06, 0.025, this.mats.offWhite, dx, roofY + 1.55, zf + 0.1, { castShadow: false });
      const signMat = createSignMaterial(
        { kicker: 'Meridian rooftops', title: 'Roof access', subtitle: 'Sector 07 // Authorised runners', pixelWidth: 1024, pixelHeight: 256 },
        8,
      );
      this.addPlane(1.8, 0.45, signMat, dx, roofY + 2.46, zf + 0.035);
      this.addBox(1.87, 0.5, 0.05, this.mats.darkMetal, dx, roofY + 2.46, zf + 0.005);
    } else {
      const xf = cx + w * 0.5;
      const dz = cz + doorOffset;
      this.addBox(0.06, doorH + 0.14, doorW + 0.16, this.mats.darkMetal, xf + 0.025, roofY + (doorH + 0.14) * 0.5 + 0.02, dz);
      this.addBox(0.08, doorH, doorW, this.mats.red, xf + 0.055, roofY + 0.04 + doorH * 0.5, dz);
      this.addBox(0.08, 0.22, 0.08, this.mats.darkMetal, xf + 0.11, roofY + 1.02, dz + doorW * 0.32, { castShadow: false });
      this.addBox(0.025, 0.06, doorW * 0.42, this.mats.offWhite, xf + 0.1, roofY + 1.55, dz, { castShadow: false });
      const signMat = createSignMaterial(
        { kicker: 'Meridian rooftops', title: 'Roof access', subtitle: 'Sector 07 // Authorised runners', pixelWidth: 1024, pixelHeight: 256 },
        8,
      );
      this.addPlane(1.8, 0.45, signMat, xf + 0.125, roofY + 2.46, dz, Math.PI / 2);
      this.addBox(0.05, 0.5, 1.87, this.mats.darkMetal, xf + 0.09, roofY + 2.46, dz);
    }

    // Red drain pipes at the corners.
    this.addCylinder(cx - w * 0.5 - 0.13, roofY, cz - d * 0.32, cx - w * 0.5 - 0.13, roofY + h + 0.35, cz - d * 0.32, 0.075, this.mats.red);
    this.addCylinder(cx - w * 0.5 - 0.13, roofY, cz + d * 0.22, cx - w * 0.5 - 0.13, roofY + h + 0.1, cz + d * 0.22, 0.065, this.mats.red);

    this.collision.add({
      id: `bulkhead-${cx.toFixed(1)}-${cz.toFixed(1)}`,
      kind: 'solid',
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minY: roofY,
      maxY: roofY + h + 0.24,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
    });
  }

  private addVaultBarrier(id: string, cx: number, cz: number, width: number, depth: number, roofY: number, label = 'VAULT'): void {
    const totalH = 1.05;
    const bodyH = totalH - 0.08;
    // Main red body and crisp white cap.
    this.addBox(width, bodyH, depth, this.mats.red, cx, roofY + bodyH * 0.5, cz);
    this.addBox(width + 0.06, 0.08, depth + 0.06, this.mats.offWhite, cx, roofY + totalH - 0.04, cz);
    this.addBox(width + 0.12, 0.1, depth + 0.12, this.mats.darkMetal, cx, roofY + 0.05, cz);
    // Hazard bands are upright planes on both faces.
    const hazardTex = this.mats.textures.hazard.clone();
    hazardTex.needsUpdate = true;
    hazardTex.repeat.set(Math.max(1, width / 2.2), 1);
    const hazardMat = new THREE.MeshBasicMaterial({ map: hazardTex, toneMapped: false });
    this.addPlane(width * 0.86, 0.2, hazardMat, cx, roofY + 0.5, cz + depth * 0.5 + 0.026);
    const backHazard = this.addPlane(width * 0.86, 0.2, hazardMat, cx, roofY + 0.5, cz - depth * 0.5 - 0.026, Math.PI);
    backHazard.castShadow = false;
    // Compact label plate facing the runner (kept small so it reads cleanly up close).
    const signMat = createSignMaterial(
      { kicker: 'Runner vision', title: label, bg: '#0e1924', pixelWidth: 768, pixelHeight: 192 },
      8,
    );
    const plateW = Math.min(1.24, width * 0.24);
    const plateH = plateW * 0.25;
    this.addPlane(plateW, plateH, signMat, cx, roofY + 0.76, cz + depth * 0.5 + 0.028);
    this.addBox(plateW + 0.06, plateH + 0.06, 0.025, this.mats.darkMetal, cx, roofY + 0.76, cz + depth * 0.5 + 0.012, {
      castShadow: false,
    });

    this.collision.add({
      id,
      kind: 'obstacle',
      minX: cx - width * 0.5,
      maxX: cx + width * 0.5,
      minY: roofY,
      maxY: roofY + totalH,
      minZ: cz - depth * 0.5,
      maxZ: cz + depth * 0.5,
      vaultable: true,
    });
  }

  private addDuctGate(
    id: string,
    cx: number,
    cz: number,
    xMin: number,
    xMax: number,
    depth: number,
    roofY: number,
    clearance: number,
    height: number,
    opts: {
      wings?: Array<{ minX: number; maxX: number; height: number }>;
      signTitle?: string;
      signSubtitle?: string;
      signKicker?: string;
    } = {},
  ): void {
    const width = xMax - xMin;
    const bottomY = roofY + clearance;
    const centerY = bottomY + height * 0.5;

    const geo = createScaledBoxGeometry(width, height, depth, 4, 4, 4);
    const duct = new THREE.Mesh(geo, this.mats.redDuct);
    duct.position.set(cx, centerY, cz);
    duct.castShadow = true;
    duct.receiveShadow = true;
    this.group.add(duct);

    // Structural ribs wrapped around the duct.
    const ribCount = Math.max(3, Math.round(width / 3.2));
    for (let i = 1; i < ribCount; i++) {
      const rx = xMin + (width * i) / ribCount;
      this.addBox(0.13, 0.12, depth + 0.16, this.mats.redDark, rx, bottomY + 0.02, cz);
      this.addBox(0.13, 0.12, depth + 0.16, this.mats.redDark, rx, bottomY + height - 0.02, cz);
      this.addBox(0.13, height + 0.08, 0.11, this.mats.redDark, rx, centerY, cz + depth * 0.5 + 0.02);
      this.addBox(0.13, height + 0.08, 0.11, this.mats.redDark, rx, centerY, cz - depth * 0.5 - 0.02);
    }
    // End flanges.
    this.addBox(0.16, height + 0.2, depth + 0.2, this.mats.redDark, xMin + 0.04, centerY, cz);
    this.addBox(0.16, height + 0.2, depth + 0.2, this.mats.redDark, xMax - 0.04, centerY, cz);
    // Warning strip along the leading lower lip.
    const hazardTex = this.mats.textures.hazard.clone();
    hazardTex.needsUpdate = true;
    hazardTex.repeat.set(Math.max(2, width / 2.2), 1);
    const hazardMat = new THREE.MeshBasicMaterial({ map: hazardTex, toneMapped: false });
    this.addPlane(width - 0.2, 0.12, hazardMat, cx, bottomY + 0.04, cz + depth * 0.5 + 0.085);
    this.addPlane(width - 0.2, 0.12, hazardMat, cx, bottomY + 0.04, cz - depth * 0.5 - 0.085, Math.PI);

    // Sign on the approaching face.
    const signW = Math.min(width - 1.0, 3.4);
    const signMat = createSignMaterial(
      {
        kicker: opts.signKicker ?? 'Low clearance',
        title: opts.signTitle ?? 'SLIDE',
        subtitle: opts.signSubtitle ?? 'Hold CTRL or C',
        pixelWidth: 1024,
        pixelHeight: 256,
      },
      8,
    );
    const signH = signW * 0.25;
    const signY = Math.min(bottomY + height * 0.56, bottomY + height - signH * 0.5 - 0.1);
    this.addPlane(signW, signH, signMat, cx, signY, cz + depth * 0.5 + 0.075);
    this.addBox(signW + 0.08, signH + 0.08, 0.035, this.mats.darkMetal, cx, signY, cz + depth * 0.5 + 0.05, { castShadow: false });
    const signMatBack = createSignMaterial(
      {
        kicker: 'Low clearance',
        title: opts.signTitle ?? 'SLIDE',
        subtitle: 'Hold CTRL or C',
        pixelWidth: 1024,
        pixelHeight: 256,
      },
      8,
    );
    this.addPlane(signW, signH, signMatBack, cx, signY, cz - depth * 0.5 - 0.075, Math.PI);
    this.addBox(signW + 0.08, signH + 0.08, 0.035, this.mats.darkMetal, cx, signY, cz - depth * 0.5 - 0.05, { castShadow: false });

    // Corner posts holding the gantry above the roof.
    const topY = bottomY + height + 0.3;
    const postPositions: number[] = [xMin + 0.24, xMax - 0.24];
    for (const px of postPositions) {
      for (const pz of [cz - depth * 0.34, cz + depth * 0.34]) {
        this.addBox(0.2, topY - roofY, 0.2, this.mats.white, px, (topY + roofY) * 0.5, pz);
        this.addBox(0.32, 0.14, 0.32, this.mats.darkMetal, px, roofY + 0.07, pz);
      }
      // Cross beam on top.
      this.addBox(0.26, 0.18, depth + 0.7, this.mats.offWhite, px, topY + 0.02, cz);
    }
    // Slim top tie beam across the span.
    this.addBox(width - 0.3, 0.12, 0.16, this.mats.darkMetal, cx, topY + 0.16, cz);

    // Side-wing walls used by the first tutorial duct.
    if (opts.wings) {
      for (let i = 0; i < opts.wings.length; i++) {
        const wing = opts.wings[i];
        const ww = wing.maxX - wing.minX;
        const wx = (wing.minX + wing.maxX) * 0.5;
        const wd = depth + 0.6;
        this.addBox(ww, wing.height, wd, this.mats.white, wx, roofY + wing.height * 0.5, cz);
        this.addBox(ww + 0.12, 0.18, wd + 0.12, this.mats.offWhite, wx, roofY + wing.height + 0.09, cz);
        this.addBox(ww * 0.5, wing.height * 0.62, 0.05, this.mats.red, wx, roofY + wing.height * 0.5, cz + wd * 0.5 + 0.028);
        this.addBox(ww + 0.08, 0.15, wd + 0.08, this.mats.darkMetal, wx, roofY + 0.075, cz);
        this.collision.add({
          id: `${id}-wing-${i}`,
          kind: 'solid',
          minX: wing.minX,
          maxX: wing.maxX,
          minY: roofY,
          maxY: roofY + wing.height + 0.18,
          minZ: cz - wd * 0.5,
          maxZ: cz + wd * 0.5,
        });
      }
    } else {
      // The corner posts at the roof edges are solid too, so the duct never looks hollow.
      for (const px of postPositions) {
        this.collision.add({
          id: `${id}-post-${px.toFixed(1)}`,
          kind: 'solid',
          minX: px - 0.13,
          maxX: px + 0.13,
          minY: roofY,
          maxY: topY + 0.16,
          minZ: cz - depth * 0.5,
          maxZ: cz + depth * 0.5,
        });
      }
    }

    this.collision.add({
      id,
      kind: 'overhead',
      minX: xMin,
      maxX: xMax,
      minY: bottomY,
      maxY: bottomY + height,
      minZ: cz - depth * 0.5,
      maxZ: cz + depth * 0.5,
    });
  }

  private addWallRunWall(
    id: string,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    bottomY: number,
    topY: number,
    runFace: 'minX' | 'maxX',
    opts: {
      roofY: number;
      laneX: number;
      signZ: number;
      signTitle?: string;
      signSubtitle?: string;
      signKicker?: string;
      chevronZs: number[];
    },
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const h = topY - bottomY;
    const cy = (topY + bottomY) * 0.5;
    const faceX = runFace === 'minX' ? minX : maxX;
    const out = runFace === 'minX' ? -1 : 1;

    // Structural red fin.
    this.addBox(w, h, d, this.mats.red, cx, cy, cz);
    // Dark top cap and a thick white base line along the run face.
    this.addBox(w + 0.16, 0.3, d + 0.36, this.mats.darkMetal, cx, topY + 0.12, cz);
    this.addBox(0.06, 0.24, d, this.mats.offWhite, faceX + out * 0.035, opts.roofY + 0.55, cz, { castShadow: false });
    // White rim along the top of the run face.
    this.addBox(0.08, 0.16, d, this.mats.offWhite, faceX + out * 0.02, topY - 0.28, cz, { castShadow: false });
    // Vertical panel seams.
    const seams = Math.max(3, Math.floor(d / 5.2));
    for (let i = 1; i < seams; i++) {
      const sz = minZ + (d * i) / seams;
      this.addBox(0.055, h - 0.9, 0.1, this.mats.redDark, faceX + out * 0.025, cy, sz, { castShadow: false });
    }
    // White chevrons pointing down the route (-Z) so the run direction reads instantly.
    for (const z0 of opts.chevronZs) {
      const cyc = opts.roofY + 2.2;
      const stripL = 1.08;
      const ang = 0.4;
      const zc = z0 + 0.48;
      this.addBox(0.055, 0.13, stripL, this.mats.offWhite, faceX + out * 0.06, cyc + 0.24, zc, { castShadow: false, rx: ang });
      this.addBox(0.055, 0.13, stripL, this.mats.offWhite, faceX + out * 0.06, cyc - 0.2, zc, { castShadow: false, rx: -ang });
    }
    // Thin red stripe lights running the length of the wall.
    this.addBox(0.05, 0.1, d - 1.0, this.mats.redBright, faceX + out * 0.04, topY - 0.75, cz, { castShadow: false });

    // Compact bracket sign mounted above the take-off lane, facing approaching runners (+Z).
    // Kept small and high enough that it never crowds the runner's view or clashes with the HUD.
    const signW = 2.9;
    const signH = signW * 0.236;
    const signY = opts.roofY + 3.55;
    const signMat = createSignMaterial(
      {
        kicker: opts.signKicker ?? 'Sector 04 // Red wall',
        title: opts.signTitle ?? 'WALL RUN',
        subtitle: opts.signSubtitle ?? 'Jump alongside, then SPACE to kick off',
        pixelWidth: 1024,
        pixelHeight: 242,
      },
      8,
    );
    this.addPlane(signW, signH, signMat, opts.laneX, signY, opts.signZ + 0.07);
    this.addBox(signW + 0.1, signH + 0.1, 0.08, this.mats.darkMetal, opts.laneX, signY, opts.signZ, { castShadow: true });
    // Bracket arms from the wall to the sign.
    const startX = Math.min(opts.laneX, faceX);
    const endX = Math.max(opts.laneX, faceX);
    const armLen = Math.max(0.2, endX - startX);
    this.addBox(armLen, 0.07, 0.09, this.mats.darkMetal, (startX + endX) * 0.5, signY + signH * 0.5 + 0.05, opts.signZ - 0.02);
    this.addBox(armLen, 0.07, 0.09, this.mats.darkMetal, (startX + endX) * 0.5, signY - signH * 0.5 - 0.05, opts.signZ - 0.02);

    this.collision.add({
      id,
      kind: 'wallrun',
      minX,
      maxX,
      minY: bottomY,
      maxY: topY,
      minZ,
      maxZ,
      wallRun: true,
    });
  }

  private addStandingSign(
    x: number,
    z: number,
    roofY: number,
    width: number,
    height: number,
    opts: { kicker: string; title: string; subtitle?: string; variant?: 'standard' | 'accent' | 'light' | 'banner' },
  ): void {
    const mat = createSignMaterial(
      { ...opts, pixelWidth: 1024, pixelHeight: Math.round((1024 * height) / width) },
      8,
    );
    const baseY = roofY + 2.05;
    this.addPlane(width, height, mat, x, baseY, z + 0.065);
    this.addBox(width + 0.1, height + 0.1, 0.07, this.mats.darkMetal, x, baseY, z);
    // Two posts planted on the roof.
    const postTop = baseY + height * 0.5;
    for (const s of [-1, 1]) {
      const px = x + s * width * 0.36;
      this.addBox(0.09, postTop - roofY, 0.09, this.mats.darkMetal, px, (postTop + roofY) * 0.5, z - 0.03);
      this.addBox(0.2, 0.08, 0.2, this.mats.midMetal, px, roofY + 0.04, z - 0.03);
    }
  }

  private addPipeOnRoof(x1: number, z1: number, x2: number, z2: number, roofY: number, lift = 0.28, radius = 0.085): void {
    this.addCylinder(x1, roofY + lift, z1, x2, roofY + lift, z2, radius, this.mats.red);
    // Short support feet under the pipe.
    const steps = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / 3.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      this.addBox(0.12, lift, 0.12, this.mats.darkMetal, px, roofY + lift * 0.5, pz, { castShadow: false });
    }
  }

  private addGlassRailFlag(x: number, z: number, roofY: number, h = 3.4, color = 0xe32620): void {
    this.addCylinder(x, roofY, z, x, roofY + h, z, 0.055, this.mats.midMetal);
    const flagMat = new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.02, side: THREE.DoubleSide });
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.6), flagMat);
    flag.position.set(x + 0.5, roofY + h - 0.38, z);
    flag.rotation.y = 0.18;
    flag.castShadow = true;
    this.group.add(flag);
  }

  /* ------------------------------------------------------------------ */
  /* Section 1 — First Steps                                            */
  /* ------------------------------------------------------------------ */

  private decorateSection1(): void {
    const A = ROOFS.A;
    const B = ROOFS.B;
    this.addSideRails(A, { back: true });
    this.addSideRails(B);

    // Route dashes.
    this.addRouteLine([[0, 12.2], [0, -2.2]], A.topY);
    this.addRouteLine([[0, -8.2], [0, -14.2]], A.topY);
    this.addRouteLine([[0, -21.5], [0, -30.7]], A.topY);
    this.addRouteLine([[0, -36.2], [-3.0, -44.8], [-3.0, -55.4]], B.topY);

    // Start line, lettering and arrows.
    this.addFloorWord('START', 0, 9.35, A.topY, 4.5, 1.7, '#f02f26', 'Rooftop Flow // Sector 07');
    this.addHazardStrip(0, 7.65, 6.2, 0.34, A.topY);
    this.addFloorArrow(0, 4.2, A.topY, 1.9, 1.9);
    this.addFloorArrow(0, -1.2, A.topY, 1.9, 1.9);

    // Rooftop access bulkhead (left rear) with red door.
    this.addBulkhead(-7.0, 17.1, 2.5, 4.2, 2.8, A.topY, 'px', -0.1);

    // Props on the left and right flanks.
    this.addACUnit(-6.8, -8.6, 2.0, 2.6, 1.25, A.topY);
    this.addACUnit(6.8, -24.2, 2.2, 2.2, 1.15, A.topY);
    this.addSkylight(6.7, -11.2, 2.4, 5.4, A.topY);
    this.addPipeOnRoof(-8.1, -1.4, -8.1, -14.5, A.topY);
    this.addPipeOnRoof(7.8, -3.2, 7.8, -17.8, A.topY);

    // Vault barrier 1.
    this.addVaultBarrier('vault-1', 0, -5.0, 5.4, 0.78, A.topY, 'VAULT');
    this.addFloorArrow(0, -7.3, A.topY, 1.6, 1.6);

    // Slide duct 1 with white wing walls.
    this.addDuctGate('duct-1', 0, -18.9, -4.6, 4.6, 2.25, A.topY, 1.0, 1.28, {
      wings: [
        { minX: -6.2, maxX: -4.6, height: 2.82 },
        { minX: 4.6, maxX: 6.2, height: 2.82 },
      ],
      signTitle: 'SLIDE',
      signSubtitle: 'Hold CTRL or C',
      signKicker: 'Low clearance',
    });
    this.addFloorArrow(0, -15.0, A.topY, 1.9, 1.9);
    this.addFloorArrow(0, -24.2, A.topY, 1.9, 1.9);
    this.addRedFloorLine(0, -30.62, A.topY, 6.4, 0.36);
    this.addFloorArrow(0, -27.8, A.topY, 1.7, 1.7);

    // Roof B: checkpoint 1, landing arrows, take-off guide.
    this.addFloorArrow(0, -37.2, B.topY, 1.9, 1.9);
    this.addFloorArrow(-3.0, -50.5, B.topY, 1.7, 1.7);
    this.addACUnit(5.9, -51.0, 1.8, 1.8, 1.1, B.topY);
    this.addPipeOnRoof(-6.1, -37.6, -6.1, -54.6, B.topY);
    this.addRedFloorLine(-3.0, -55.55, B.topY, 3.4, 0.36);
  }

  /* ------------------------------------------------------------------ */
  /* Section 2 — Rooftop Jumps                                          */
  /* ------------------------------------------------------------------ */

  private decorateSection2(): void {
    const C = ROOFS.C;
    const D = ROOFS.D;
    const E = ROOFS.E;
    const F = ROOFS.F;
    this.addSideRails(C);
    this.addSideRails(D);
    this.addSideRails(E);
    this.addSideRails(F);

    // Roof C — landing at x≈-2.5, exit toward x=-1.3.
    this.addRouteLine([[-2.4, -61.9], [-1.5, -69.0]], C.topY);
    this.addFloorArrow(-2.4, -63.0, C.topY, 1.8, 1.8);
    this.addFloorArrow(-1.6, -68.0, C.topY, 1.6, 1.6);
    this.addACUnit(-7.9, -66.2, 1.9, 2.1, 1.1, C.topY);
    this.addPipeOnRoof(-9.0, -61.8, -9.0, -68.6, C.topY);
    this.addRedFloorLine(-1.5, -69.13, C.topY, 2.6, 0.34);

    // Roof D — diagonal line from entry -1.3 to exit 4.7.
    this.addRouteLine([[-1.3, -75.1], [4.2, -80.7], [4.7, -82.1]], D.topY);
    this.addFloorArrow(-1.3, -76.2, D.topY, 1.8, 1.8, -0.62);
    this.addFloorArrow(4.3, -81.0, D.topY, 1.7, 1.7);
    this.addACUnit(7.0, -78.4, 1.7, 2.2, 1.2, D.topY);
    this.addSkylight(-1.0, -76.0, 1.8, 2.0, D.topY);
    this.addPipeOnRoof(7.2, -81.6, 2.4, -81.6, D.topY);
    this.addRedFloorLine(4.7, -82.13, D.topY, 3.2, 0.34);

    // Roof E — short straight hop toward roof F.
    this.addRouteLine([[4.6, -87.9], [5.0, -96.0]], E.topY);
    this.addFloorArrow(4.6, -89.1, E.topY, 1.8, 1.8);
    this.addFloorArrow(5.0, -95.0, E.topY, 1.6, 1.6);
    this.addACUnit(8.5, -93.2, 1.9, 2.2, 1.2, E.topY);
    this.addPipeOnRoof(1.9, -88.2, 1.9, -95.8, E.topY);
    this.addRedFloorLine(5.0, -96.13, E.topY, 3.2, 0.34);

    // Roof F — checkpoint 2, long sprint, red-door bulkhead, props.
    this.addRouteLine([[5.0, -103.4], [2.5, -118.5], [2.0, -149.1]], F.topY);
    this.addFloorArrow(5.0, -104.2, F.topY, 1.9, 1.9, 0.34);
    this.addFloorArrow(2.5, -124.5, F.topY, 1.9, 1.9);
    this.addFloorArrow(2.0, -148.2, F.topY, 1.7, 1.7);
    this.addBulkhead(7.8, -135.8, 2.8, 4.6, 2.9, F.topY, 'pz', -0.15);
    this.addACUnit(-3.5, -128.6, 2.2, 3.0, 1.3, F.topY);
    this.addACUnit(-3.8, -145.4, 1.9, 2.3, 1.15, F.topY);
    this.addSkylight(-2.8, -137.6, 2.4, 4.2, F.topY);
    this.addPipeOnRoof(-4.1, -105.0, -4.1, -124.0, F.topY);
    this.addPipeOnRoof(8.9, -141.5, 8.9, -148.2, F.topY);
    this.addRedFloorLine(2.0, -149.63, F.topY, 4.2, 0.36);
    this.addGlassRailFlag(9.0, -148.0, F.topY, 3.6);
  }

  /* ------------------------------------------------------------------ */
  /* Section 3 — Low Clearance                                          */
  /* ------------------------------------------------------------------ */

  private decorateSection3(): void {
    const G = ROOFS.G;
    this.addSideRails(G);

    this.addRouteLine(
      [
        [2.0, -153.2],
        [2.0, -199.0],
        [3.2, -207.8],
        [3.2, -214.3],
      ],
      G.topY,
    );
    this.addFloorArrow(2.0, -157.2, G.topY, 1.9, 1.9);
    this.addFloorWord('SLIDE', 2.0, -162.4, G.topY, 3.7, 1.4, '#f02f26');
    this.addFloorArrow(2.0, -175.0, G.topY, 1.7, 1.9);
    this.addFloorArrow(2.0, -187.5, G.topY, 1.7, 1.9);
    this.addFloorArrow(3.2, -208.4, G.topY, 1.8, 1.8);
    this.addFloorArrow(3.2, -212.0, G.topY, 1.7, 1.7);
    this.addFloorWord('WALL RUN', 2.2, -210.1, G.topY, 2.6, 0.78, '#0e1924');

    // Section header sign on the left flank.
    this.addStandingSign(-4.8, -156.6, G.topY, 3.8, 1.12, {
      kicker: 'Sector 03 / Slide zone',
      title: 'LOW CLEARANCE',
      subtitle: 'Hold CTRL or C under the ducts',
    });

    // Three full-width ventilation ducts.
    this.addDuctGate('duct-3a', 2.0, -166.8, -7, 11, 2.5, G.topY, 1.02, 1.28, {
      signTitle: 'SLIDE',
      signSubtitle: 'Duck under // keep momentum',
      signKicker: 'Vent line A',
    });
    this.addDuctGate('duct-3b', 2.0, -178.6, -7, 11, 2.9, G.topY, 1.02, 1.38, {
      signTitle: 'STAY LOW',
      signSubtitle: 'Jump out of the slide to stand',
      signKicker: 'Vent line B',
    });
    this.addDuctGate('duct-3c', 2.0, -191.2, -7, 11, 2.4, G.topY, 1.02, 1.24, {
      signTitle: 'SLIDE',
      signSubtitle: 'Final duct // sprint out',
      signKicker: 'Vent line C',
    });

    // Flanking plant and pipework between the ducts.
    this.addACUnit(-5.9, -172.3, 1.7, 2.5, 1.25, G.topY);
    this.addACUnit(9.7, -173.8, 1.8, 2.6, 1.2, G.topY);
    this.addACUnit(-5.9, -184.8, 1.8, 2.5, 1.15, G.topY);
    this.addACUnit(9.6, -197.2, 2.0, 2.5, 1.25, G.topY);
    this.addSkylight(8.9, -162.0, 2.1, 3.4, G.topY);
    this.addSkylight(-4.6, -198.6, 2.3, 2.6, G.topY);
    this.addPipeOnRoof(-6.2, -153.4, -6.2, -160.5, G.topY);
    this.addPipeOnRoof(10.1, -181.0, 10.1, -188.4, G.topY);
    this.addPipeOnRoof(-6.2, -191.5, -6.2, -196.0, G.topY);
    this.addRedFloorLine(3.2, -214.62, G.topY, 2.8, 0.34);
    this.addHazardStrip(3.2, -211.0, 2.6, 0.34, G.topY, 0);
  }

  /* ------------------------------------------------------------------ */
  /* Sections 4 + 5 — Wall Runs and Flow State                          */
  /* ------------------------------------------------------------------ */

  private decorateSection4And5(): void {
    const G = ROOFS.G;
    const H = ROOFS.H;
    const I = ROOFS.I;
    const J = ROOFS.J;
    this.addSideRails(H);
    this.addSideRails(I);
    this.addSideRails(J);

    // Wall run 1 (right-side red fin across the G→H gap).
    this.addWallRunWall('wall-run-1', 4.3, 5.2, -231.3, -207.5, 25.5, 48.6, 'minX', {
      roofY: G.topY,
      laneX: 2.7,
      signZ: -209.6,
      signKicker: 'Sector 04 // Red wall',
      signTitle: 'WALL RUN',
      signSubtitle: 'Jump alongside, then SPACE to kick off',
      chevronZs: [-210.4, -214.2, -218.4, -222.8, -227.2],
    });

    // Roof H — landing, checkpoint 4, vault barrier, wall run 2 setup.
    this.addRouteLine([[3.2, -232.0], [3.0, -241.0], [2.4, -244.0], [1.5, -247.2], [1.0, -252.0], [-0.3, -262.0], [-0.3, -274.2]], H.topY);
    this.addFloorArrow(3.2, -233.6, H.topY, 1.9, 1.9);
    this.addFloorArrow(1.5, -244.0, H.topY, 1.7, 1.7);
    this.addVaultBarrier('vault-2', 1.5, -247.2, 6.0, 0.8, H.topY, 'VAULT');
    this.addFloorArrow(1.3, -250.4, H.topY, 1.7, 1.7, 0.35);
    this.addFloorArrow(-0.3, -259.8, H.topY, 1.7, 1.7);
    this.addFloorWord('LEFT WALL', 0.45, -270.2, H.topY, 2.9, 0.86, '#0e1924');
    this.addFloorArrow(-0.3, -273.0, H.topY, 1.7, 1.7);

    this.addACUnit(7.8, -255.6, 2.2, 3.0, 1.35, H.topY);
    this.addSkylight(7.6, -268.2, 2.4, 4.2, H.topY);
    this.addBulkhead(-4.5, -264.5, 2.4, 4.0, 2.7, H.topY, 'pz', 0.05);
    this.addPipeOnRoof(9.0, -233.2, 9.0, -250.4, H.topY);
    this.addPipeOnRoof(9.0, -271.6, 9.0, -274.2, H.topY);
    this.addRedFloorLine(-0.3, -274.62, H.topY, 3.0, 0.34);

    // Wall run 2 (left-side red fin across the H→I gap).
    this.addWallRunWall('wall-run-2', -2.1, -1.2, -291.5, -268.5, 25.5, 49.2, 'maxX', {
      roofY: H.topY,
      laneX: 0.7,
      signZ: -271.6,
      signKicker: 'Sector 05 // Left wall',
      signTitle: 'RUN THE WALL',
      signSubtitle: 'Jump beside the red wall — SPACE to kick off',
      chevronZs: [-271.2, -275.0, -279.2, -283.5, -287.8],
    });

    // Roof I — landing, vault barrier 3, final duct, gap to final sprint.
    this.addRouteLine([[-0.3, -292.0], [-0.3, -304.8]], I.topY);
    this.addRouteLine([[-0.4, -313.0], [-0.2, -336.0]], I.topY);
    this.addFloorArrow(-0.3, -294.2, I.topY, 1.9, 1.9);
    this.addFloorArrow(-0.4, -307.2, I.topY, 1.7, 1.7);
    this.addVaultBarrier('vault-3', -0.5, -310.0, 6.0, 0.8, I.topY, 'VAULT');
    this.addFloorArrow(-0.3, -317.0, I.topY, 1.7, 1.7);
    this.addFloorWord('SLIDE', -0.3, -319.6, I.topY, 3.0, 1.1, '#f02f26');
    this.addDuctGate('duct-5', -2.0, -324.0, -10, 6, 2.5, I.topY, 1.02, 1.28, {
      signTitle: 'SLIDE',
      signSubtitle: 'Final duct // then jump',
      signKicker: 'Sector 05',
    });
    this.addFloorArrow(0.0, -331.6, I.topY, 1.8, 1.8);
    this.addFloorArrow(0.0, -334.2, I.topY, 1.7, 1.7);
    this.addRedFloorLine(0.0, -335.62, I.topY, 4.4, 0.36);

    this.addACUnit(-7.9, -303.0, 2.2, 3.0, 1.3, I.topY);
    this.addACUnit(4.2, -317.4, 2.2, 2.4, 1.25, I.topY);
    this.addACUnit(-8.2, -330.8, 1.9, 2.3, 1.15, I.topY);
    this.addSkylight(3.9, -302.4, 2.6, 4.0, I.topY);
    this.addPipeOnRoof(-9.1, -290.2, -9.1, -300.2, I.topY);
    this.addPipeOnRoof(-9.1, -322.2, -9.1, -334.8, I.topY);
    this.addPipeOnRoof(5.1, -292.2, 5.1, -309.2, I.topY);
  }

  /* ------------------------------------------------------------------ */
  /* Section 6 — Final Sprint                                           */
  /* ------------------------------------------------------------------ */

  private decorateSection6(): void {
    const J = ROOFS.J;
    const K = ROOFS.K;
    const L = ROOFS.L;
    const M = ROOFS.M;
    this.addSideRails(K);
    this.addSideRails(L);
    this.addSideRails(M, { back: true });

    // Roof J — checkpoint 5, final sprint send-off.
    this.addRouteLine([[0, -355.0], [-2.6, -366.0], [-3.2, -373.9]], J.topY);
    this.addFloorArrow(0, -356.2, J.topY, 1.9, 1.9);
    this.addFloorArrow(-2.5, -364.0, J.topY, 1.8, 1.8, 0.3);
    this.addFloorWord('FINAL SPRINT', -2.3, -368.6, J.topY, 5.2, 1.5, '#f02f26');
    this.addFloorArrow(-3.2, -372.8, J.topY, 1.7, 1.7);
    this.addACUnit(6.5, -364.0, 2.2, 3.0, 1.3, J.topY);
    this.addSkylight(6.2, -347.2, 2.2, 3.8, J.topY);
    this.addStandingSign(-5.3, -345.2, J.topY, 3.4, 1.0, {
      kicker: 'Sector 06 / Last push',
      title: 'FINAL SPRINT',
      subtitle: 'Three jumps to the finish arch',
      variant: 'accent',
    });
    this.addPipeOnRoof(-7.1, -355.0, -7.1, -371.2, J.topY);
    this.addRedFloorLine(-3.2, -374.13, J.topY, 3.6, 0.36);

    // Roof K — shift right to line up with roof L.
    this.addRouteLine([[-3.2, -380.0], [0.2, -384.8], [0.2, -389.4]], K.topY);
    this.addFloorArrow(-3.2, -381.2, K.topY, 1.8, 1.8, 0.5);
    this.addFloorArrow(0.2, -388.2, K.topY, 1.7, 1.7);
    this.addACUnit(-8.0, -385.8, 2.2, 2.8, 1.25, K.topY);
    this.addSkylight(-6.9, -381.2, 2.0, 2.2, K.topY);
    this.addPipeOnRoof(1.2, -380.2, 1.2, -389.4, K.topY);
    this.addRedFloorLine(0.2, -389.63, K.topY, 3.2, 0.34);

    // Roof L — line up for the finish terrace.
    this.addRouteLine([[0.2, -395.4], [1.0, -405.0]], L.topY);
    this.addFloorArrow(0.3, -396.4, L.topY, 1.8, 1.8);
    this.addFloorArrow(1.0, -404.2, L.topY, 1.7, 1.7);
    this.addACUnit(8.2, -401.0, 2.0, 3.0, 1.25, L.topY);
    this.addSkylight(6.3, -397.0, 2.1, 2.4, L.topY);
    this.addPipeOnRoof(-1.2, -395.8, -1.2, -404.8, L.topY);
    this.addRedFloorLine(1.0, -405.13, L.topY, 3.4, 0.34);

    // Roof M — finish terrace.
    this.addRouteLine([[1.0, -411.0], [0.2, -426.8]], M.topY);
    this.addFloorArrow(0.8, -412.4, M.topY, 1.9, 1.9);
    this.addFloorWord('FINISH', 0, -426.6, M.topY, 7.0, 2.6, '#f02f26', 'Rooftop Flow // District 07');
    this.addFloorArrow(0.2, -421.2, M.topY, 1.9, 1.9);
    this.addHazardStrip(0, -430.0, 15.4, 0.7, M.topY);

    this.addACUnit(-7.8, -420.4, 2.2, 3.0, 1.3, M.topY);
    this.addACUnit(7.8, -439.6, 2.2, 3.0, 1.3, M.topY);
    this.addSkylight(-6.6, -446.2, 3.0, 4.8, M.topY);
    this.addPipeOnRoof(-9.1, -411.4, -9.1, -417.0, M.topY);
    this.addPipeOnRoof(9.1, -432.0, 9.1, -449.0, M.topY);
    this.addGlassRailFlag(-9.2, -431.4, M.topY, 4.2);
    this.addGlassRailFlag(9.2, -431.4, M.topY, 4.2);

    // Finish backdrop structure beyond the arch.
    this.addBulkhead(6.2, -449.2, 3.2, 4.4, 3.1, M.topY, 'pz', 0.0);
    this.addStandingSign(-4.6, -448.2, M.topY, 6.6, 1.7, {
      kicker: 'District 07 // Run complete',
      title: 'ROOFTOP FLOW',
      subtitle: 'Keep moving // Find your line',
      variant: 'standard',
    });
  }

  /* ------------------------------------------------------------------ */
  /* Checkpoint gates                                                   */
  /* ------------------------------------------------------------------ */

  private buildCheckpoints(): void {
    for (const def of CHECKPOINT_DEFS) {
      const group = new THREE.Group();
      group.name = `Checkpoint-${def.index}`;
      const gateW = def.gateHalfWidth * 2;
      const signW = gateW - 0.6;
      const signH = signW * 0.2;
      const signCenterY = def.y + 2.62;

      const idleMat = createSignMaterial(
        {
          kicker: `Sector gate 0${def.index}`,
          title: `CHECKPOINT 0${def.index}`,
          subtitle: `${def.name} // Standby`,
          pixelWidth: 1024,
          pixelHeight: 200,
          variant: 'standard',
        },
        8,
      );
      const clearedMat = createSignMaterial(
        {
          kicker: `Gate cleared 0${def.index}`,
          title: `CHECKPOINT 0${def.index}`,
          subtitle: `${def.name} // Cleared`,
          pixelWidth: 1024,
          pixelHeight: 200,
          variant: 'banner',
        },
        8,
      );

      const lights: THREE.MeshStandardMaterial[] = [];
      for (const side of [-1, 1]) {
        const px = def.x + side * def.gateHalfWidth;
        // Post, base, top beacon, emissive strip.
        this.addBox(0.24, 3.25, 0.24, this.mats.white, px, def.y + 1.625, def.z);
        this.addBox(0.5, 0.14, 0.5, this.mats.darkMetal, px, def.y + 0.07, def.z);
        this.addBox(0.34, 0.24, 0.34, this.mats.darkMetal, px, def.y + 3.3, def.z);
        const lightMat = new THREE.MeshStandardMaterial({
          color: 0xff3a2e,
          emissive: 0xff2218,
          emissiveIntensity: 0.85,
          roughness: 0.3,
          metalness: 0.1,
        });
        lights.push(lightMat);
        const cap = new THREE.Mesh(this.unitBox, lightMat);
        cap.scale.set(0.34, 0.24, 0.34);
        cap.position.set(px, def.y + 3.32, def.z);
        group.add(cap);
        const strip = new THREE.Mesh(this.unitBox, lightMat);
        strip.scale.set(0.09, 1.8, 0.055);
        strip.position.set(px, def.y + 1.65, def.z + 0.14);
        group.add(strip);
        const stripBack = new THREE.Mesh(this.unitBox, lightMat);
        stripBack.scale.set(0.09, 1.8, 0.055);
        stripBack.position.set(px, def.y + 1.65, def.z - 0.14);
        group.add(stripBack);
        // Red accent band on the column foot.
        this.addBox(0.27, 0.26, 0.27, this.mats.red, px, def.y + 0.32, def.z);
        this.collision.add({
          id: `cp-gate-${def.index}-${side}`,
          kind: 'solid',
          minX: px - 0.15,
          maxX: px + 0.15,
          minY: def.y,
          maxY: def.y + 3.4,
          minZ: def.z - 0.15,
          maxZ: def.z + 0.15,
        });
      }

      // Top beam.
      this.addBox(gateW + 0.4, 0.12, 0.16, this.mats.darkMetal, def.x, def.y + 3.48, def.z);

      // Sign backing and face.
      this.addBox(signW + 0.1, signH + 0.1, 0.07, this.mats.darkMetal, def.x, signCenterY, def.z);
      const sign = new THREE.Mesh(this.unitPlane, idleMat);
      sign.scale.set(signW, signH, 1);
      sign.position.set(def.x, signCenterY, def.z + 0.04);
      group.add(sign);
      // Small hangers from the top beam to the sign.
      for (const s of [-0.32, 0.32]) {
        this.addBox(0.045, 0.36, 0.045, this.mats.darkMetal, def.x + s * gateW * 0.5, def.y + 3.28, def.z);
      }

      // Floor gate strip.
      this.addHazardStrip(def.x, def.z, gateW + 0.5, 0.46, def.y);

      this.group.add(group);
      this.checkpointVisuals.push({ def, group, lights, sign, idleMat, clearedMat, active: false });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Finish arch                                                        */
  /* ------------------------------------------------------------------ */

  private buildFinishArch(): void {
    const z = this.finish.z;
    const roofY = this.finish.topY;
    const halfSpan = 7.7;

    // Pylons.
    for (const side of [-1, 1]) {
      const px = side * halfSpan;
      this.addBox(1.0, 0.28, 1.0, this.mats.darkMetal, px, roofY + 0.14, z);
      this.addBox(0.76, 5.7, 0.76, this.mats.red, px, roofY + 0.28 + 2.85, z);
      this.addBox(0.88, 0.42, 0.88, this.mats.redBright, px, roofY + 6.12, z);
      // White inset strip facing the runner.
      this.addBox(0.2, 4.2, 0.045, this.mats.offWhite, px, roofY + 3.1, z + 0.405, { castShadow: false });
      this.addBox(0.82, 0.28, 0.05, this.mats.redDark, px, roofY + 0.62, z + 0.405, { castShadow: false });
      this.collision.add({
        id: `finish-pylon-${side}`,
        kind: 'solid',
        minX: px - 0.44,
        maxX: px + 0.44,
        minY: roofY,
        maxY: roofY + 6.4,
        minZ: z - 0.44,
        maxZ: z + 0.44,
      });
      // Top flag poles with white/red pennants.
      this.addCylinder(px, roofY + 6.3, z, px, roofY + 8.0, z, 0.055, this.mats.midMetal);
      const flagMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.7, metalness: 0.02, side: THREE.DoubleSide });
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.7), flagMat);
      flag.position.set(px + (side > 0 ? -0.68 : 0.68), roofY + 7.6, z);
      flag.rotation.y = 0.12;
      flag.castShadow = true;
      this.group.add(flag);
    }

    // Top beam and racing checker detail.
    this.addBox(halfSpan * 2 + 1.4, 0.82, 0.9, this.mats.red, 0, roofY + 6.42, z);
    this.addBox(halfSpan * 2 + 1.7, 0.16, 1.04, this.mats.redDark, 0, roofY + 6.92, z);
    const checkCount = 14;
    const checkW = (halfSpan * 2) / checkCount;
    for (let i = 0; i < checkCount; i++) {
      const mat = i % 2 === 0 ? this.mats.offWhite : this.mats.charcoal;
      this.addBox(checkW - 0.04, 0.42, 0.045, mat, -halfSpan + checkW * (i + 0.5), roofY + 6.42, z + 0.475, { castShadow: false });
    }

    // Main FINISH banner hanging from the beam.
    const bannerW = 7.6;
    const bannerH = bannerW * 0.34;
    const bannerY = roofY + 5.02;
    const finishMat = createSignMaterial(
      {
        kicker: 'Rooftop Flow // District 07',
        title: 'FINISH',
        subtitle: 'Cross the line // Finish clean',
        pixelWidth: 1024,
        pixelHeight: 348,
        variant: 'banner',
      },
      8,
    );
    this.addBox(bannerW + 0.14, bannerH + 0.14, 0.1, this.mats.darkMetal, 0, bannerY, z + 0.5);
    this.addPlane(bannerW, bannerH, finishMat, 0, bannerY, z + 0.57);
    // Hanger rods.
    for (const dx of [-bannerW * 0.36, bannerW * 0.36]) {
      this.addBox(0.06, 0.75, 0.06, this.mats.darkMetal, dx, bannerY + bannerH * 0.5 + 0.37, z + 0.3);
    }

    // Vertical side pennants hanging inside the pylons.
    const pennantTex = createSignTexture(
      { kicker: '', title: 'RUN', subtitle: '', bg: '#0e1924', fg: '#ffffff', accent: '#f02f26', pixelWidth: 512, pixelHeight: 192, border: true },
      8,
    );
    const pennantMat = new THREE.MeshBasicMaterial({ map: pennantTex, toneMapped: false });
    for (const side of [-1, 1]) {
      this.addBox(0.95, 0.38, 0.05, this.mats.darkMetal, side * (halfSpan - 0.72), roofY + 4.35, z + 0.42);
      this.addPlane(0.9, 0.34, pennantMat, side * (halfSpan - 0.72), roofY + 4.35, z + 0.46);
    }

    // Low finish-plaza barrier wings on both sides of the arch.
    for (const side of [-1, 1]) {
      this.addBox(1.6, 0.95, 0.28, this.mats.red, side * 9.0, roofY + 0.475, z + 0.6);
      this.addBox(1.66, 0.09, 0.34, this.mats.offWhite, side * 9.0, roofY + 0.985, z + 0.6);
    }
  }
}
