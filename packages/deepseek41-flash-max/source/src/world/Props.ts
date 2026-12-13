import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { GameMaterials } from './Materials';
import type { CollisionWorld } from './CollisionWorld';
import {
  createBannerTexture,
  createCheckpointDecalTexture,
  createChevronDecalTexture,
  createFinishDecalTexture,
  createSignTexture,
  createStartDecalTexture,
} from './Textures';
import { Rng } from '../utils/random';

type Vec2 = { x: number; z: number };

export interface FlagInstance {
  group: THREE.Group;
  mesh: THREE.Mesh;
  phase: number;
  baseRotation: number;
}

export interface FanInstance {
  mesh: THREE.Object3D;
  speed: number;
}

export interface CheckpointVisual {
  beacon: THREE.MeshStandardMaterial;
  marker: THREE.Mesh;
  light: THREE.Mesh;
}

/**
 * Reusable, procedurally built rooftop props: AC units, ducts, vents,
 * barriers, railings, signs, flags and checkpoint markers.
 */
export class Props {
  readonly group = new THREE.Group();
  readonly flags: FlagInstance[] = [];
  readonly fans: FanInstance[] = [];
  readonly checkpointVisuals: CheckpointVisual[] = [];

  private readonly boxGeo = new THREE.BoxGeometry(1, 1, 1);
  private readonly cylinderGeo = new THREE.CylinderGeometry(1, 1, 1, 16);
  private readonly torusGeo = new THREE.TorusGeometry(1, 0.08, 6, 20);
  private readonly rng = new Rng(0xa57e12);
  private readonly flagMaterial = new THREE.MeshStandardMaterial({
    color: 0xd51f18,
    roughness: 0.85,
    metalness: 0,
    side: THREE.DoubleSide,
  });

  private chevronTexture = createChevronDecalTexture();
  private startTexture = createStartDecalTexture();
  private finishTexture = createFinishDecalTexture();
  private decalCache = new Map<string, THREE.MeshBasicMaterial>();

  constructor(
    scene: THREE.Scene,
    private world: CollisionWorld,
    private mats: GameMaterials,
  ) {
    this.group.name = 'rooftop-props';
    scene.add(this.group);
  }

  /* ---------------------------------------------------------------- */
  /*  Primitives                                                       */
  /* ---------------------------------------------------------------- */

  private box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    material: THREE.Material,
    cast = true,
    receive = true,
    parent: THREE.Object3D = this.group,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.boxGeo, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }

  private cylinder(
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    material: THREE.Material,
    parent: THREE.Object3D = this.group,
    cast = true,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.cylinderGeo, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(radius, height, radius);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  private collider(
    x: number,
    floorY: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tag: string,
    canWallRun = false,
  ): void {
    this.world.addBox(x, floorY, z, w, h, d, tag, canWallRun);
  }

  /* ---------------------------------------------------------------- */
  /*  Air conditioning + vents                                         */
  /* ---------------------------------------------------------------- */

  acUnit(
    x: number,
    floorY: number,
    z: number,
    rotation = 0,
    scale = 1,
    withCollision = true,
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, floorY, z);
    g.rotation.y = rotation;
    g.scale.setScalar(scale);
    this.group.add(g);

    this.box(0, 0.08, 0, 2.3, 0.16, 1.75, this.mats.concreteDark, false, true, g);
    this.box(0, 0.72, 0, 2.1, 1.15, 1.55, this.mats.whiteMetal, true, true, g);
    this.box(0, 0.72, 0.79, 1.55, 0.72, 0.04, this.mats.grille, false, false, g);
    this.box(0, 1.33, 0, 2.16, 0.1, 1.6, this.mats.white, true, false, g);
    this.box(0, 0.22, 0.8, 1.9, 0.09, 0.04, this.mats.red, false, false, g);

    // Top fan ring.
    const ring = new THREE.Mesh(this.torusGeo, this.mats.darkMetal);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0.35, 1.4, 0);
    ring.scale.setScalar(0.46);
    ring.castShadow = false;
    g.add(ring);
    const fan = new THREE.Mesh(this.cylinderGeo, this.mats.darkMetal);
    fan.scale.set(0.42, 0.03, 0.42);
    fan.position.set(0.35, 1.39, 0);
    fan.receiveShadow = true;
    g.add(fan);

    const fanHead = new THREE.Group();
    fanHead.position.set(0.35, 1.43, 0);
    fanHead.userData.dynamic = true;
    g.add(fanHead);
    this.box(0, 0, 0, 0.62, 0.02, 0.1, this.mats.metal, false, false, fanHead);
    this.box(0, 0, 0, 0.1, 0.02, 0.62, this.mats.metal, false, false, fanHead);
    this.fans.push({ mesh: fanHead, speed: 2.2 });

    // Feet.
    this.box(-0.9, 0.03, -0.65, 0.16, 0.1, 0.16, this.mats.darkMetal, false, false, g);
    this.box(0.9, 0.03, 0.65, 0.16, 0.1, 0.16, this.mats.darkMetal, false, false, g);

    if (withCollision) {
      const cos = Math.abs(Math.cos(rotation));
      const sin = Math.abs(Math.sin(rotation));
      const w = 2.1 * cos + 1.55 * sin;
      const d = 2.1 * sin + 1.55 * cos;
      this.collider(x, floorY, z, w * scale, 1.3 * scale, d * scale, 'ac-unit', false);
    }
    return g;
  }

  roofVent(x: number, floorY: number, z: number, radius = 0.5, height = 1.4, red = true): void {
    const mat = red ? this.mats.red : this.mats.whiteMetal;
    this.cylinder(x, floorY + height * 0.5, z, radius, height, mat);
    this.cylinder(x, floorY + height + 0.1, z, radius * 1.25, 0.18, this.mats.redDark);
    this.cylinder(x, floorY + 0.06, z, radius * 1.35, 0.12, this.mats.concreteDark);
    this.box(x, floorY + height * 0.65, z + radius * 0.98, radius * 1.2, 0.22, 0.06, this.mats.redDark, false, false);
  }

  pipeRun(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    y: number,
    radius = 0.16,
    material = this.mats.red,
  ): void {
    const length = Math.hypot(x2 - x1, z2 - z1);
    const mesh = new THREE.Mesh(this.cylinderGeo, material);
    mesh.scale.set(radius, length, radius);
    mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    const horizontal = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    mesh.rotation.z = horizontal ? Math.PI / 2 : 0;
    mesh.rotation.x = horizontal ? 0 : Math.PI / 2;
    mesh.castShadow = true;
    this.group.add(mesh);

    const brackets = Math.max(1, Math.floor(length / 3));
    for (let i = 1; i < brackets; i++) {
      const t = i / brackets;
      this.box(
        x1 + (x2 - x1) * t,
        y - radius * 2,
        z1 + (z2 - z1) * t,
        0.12,
        radius * 3,
        0.12,
        this.mats.darkMetal,
        false,
        false,
      );
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Traversal surfaces                                               */
  /* ---------------------------------------------------------------- */

  duct(
    start: Vec2,
    end: Vec2,
    floorY: number,
    height = 0.8,
    width = 1.1,
    withCollision = true,
  ): void {
    const horizontal = Math.abs(end.x - start.x) > Math.abs(end.z - start.z);
    const length = horizontal ? Math.abs(end.x - start.x) : Math.abs(end.z - start.z);
    const cx = (start.x + end.x) / 2;
    const cz = (start.z + end.z) / 2;

    this.box(cx, floorY + height / 2, cz, horizontal ? length : width, height, horizontal ? width : length, this.mats.red);
    // Endcaps + repeating flanges.
    const count = Math.max(2, Math.round(length / 2.4));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const x = start.x + (end.x - start.x) * t;
      const z = start.z + (end.z - start.z) * t;
      this.box(
        x,
        floorY + height / 2,
        z,
        horizontal ? 0.14 : width + 0.1,
        height + 0.08,
        horizontal ? width + 0.1 : 0.14,
        this.mats.redDark,
        false,
        false,
      );
    }
    if (withCollision) {
      this.collider(
        cx,
        floorY,
        cz,
        horizontal ? length : width,
        height,
        horizontal ? width : length,
        'duct',
        false,
      );
    }
  }

  vaultBarrier(
    x: number,
    z: number,
    floorY: number,
    width: number,
    depth: number,
    axis: 'x' | 'z' = 'x',
  ): void {
    const w = axis === 'x' ? width : depth;
    const d = axis === 'x' ? depth : width;
    this.box(x, floorY + 0.14, z, w + 0.15, 0.28, d + 0.15, this.mats.concreteDark);
    this.box(x, floorY + 0.6, z, w, 0.95, d, this.mats.red);
    this.box(x, floorY + 1.08, z, w + 0.18, 0.12, d + 0.18, this.mats.redDark);
    // White grip strip reads as a hand plant surface.
    this.box(
      x,
      floorY + 1.15,
      z,
      axis === 'x' ? width * 0.7 : 0.18,
      0.05,
      axis === 'x' ? 0.18 : width * 0.7,
      this.mats.white,
      false,
      false,
    );
    const bolts = Math.max(2, Math.floor(width / 2.4));
    for (let i = 0; i < bolts; i++) {
      const t = bolts === 1 ? 0.5 : i / (bolts - 1);
      const bx = axis === 'x' ? x - width / 2 + width * t : x + w / 2 + 0.01;
      const bz = axis === 'x' ? z + d / 2 + 0.01 : z - width / 2 + width * t;
      this.box(bx, floorY + 0.74, bz, 0.07, 0.07, 0.07, this.mats.darkMetal, false, false);
    }
    this.collider(x, floorY, z, w, 1.15, d, 'vault-barrier', false);

    // A clear, readable instruction plate on the approach face.
    if (axis === 'x') {
      this.plaque('VAULT', 'PRESS E', x, floorY + 0.82, z + d / 2 + 0.02, 0, 1.35, 0.3);
    } else {
      this.plaque('VAULT', 'PRESS E', x - w / 2 - 0.02, floorY + 0.82, z, -Math.PI / 2, 1.45, 0.3);
    }
  }

  slideGate(
    x: number,
    z: number,
    floorY: number,
    width: number,
    axis: 'x' | 'z' = 'x',
    clearance = 1.08,
    height = 0.85,
  ): void {
    const w = axis === 'x' ? width : 1.1;
    const d = axis === 'x' ? 1.1 : width;
    // Overhead duct resting on two red posts.
    this.box(x, floorY + clearance + height / 2, z, w, height, d, this.mats.red);
    this.box(x, floorY + clearance + height + 0.04, z, axis === 'x' ? w : d + 0.18, 0.08, axis === 'x' ? d + 0.18 : w, this.mats.redDark, false, false);
    this.box(x, floorY + clearance + 0.04, z, w, 0.08, d, this.mats.redDark, false, false);
    this.collider(x, floorY + clearance, z, w, height, d, 'slide-duct', false);

    for (const side of [-1, 1]) {
      const px = axis === 'x' ? x + (width / 2 - 0.1) * side : x;
      const pz = axis === 'x' ? z : z + (width / 2 - 0.1) * side;
      this.box(px, floorY + clearance / 2, pz, 0.24, clearance, 0.24, this.mats.whiteMetal);
      this.collider(px, floorY, pz, 0.24, clearance, 0.24, 'slide-leg', true);
    }

    // Hazard pips along the leading edge.
    const count = Math.floor(width / 1.4);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const px = axis === 'x' ? x - width / 2 + width * t : x;
      const pz = axis === 'x' ? z : z - width / 2 + width * t;
      this.box(px, floorY + clearance + height * 0.5, pz + (axis === 'x' ? d / 2 + 0.01 : 0), axis === 'x' ? 0.55 : 0.03, 0.12, axis === 'x' ? 0.03 : 0.55, this.mats.white, false, false);
    }

    // "SLIDE" plate and a bright underside lip clarify the low clearance.
    const plateY = floorY + clearance + height * 0.68;
    if (axis === 'x') {
      this.plaque('SLIDE', 'CTRL', x, plateY, z + d / 2 + 0.02, 0, 1.5, 0.28);
      this.box(x, floorY + clearance + 0.02, z + d / 2 - 0.02, width, 0.05, 0.05, this.mats.white, false, false);
    } else {
      this.plaque('SLIDE', 'CTRL', x - w / 2 - 0.02, plateY, z, -Math.PI / 2, 1.5, 0.28);
      this.box(x - w / 2 + 0.02, floorY + clearance + 0.02, z, 0.05, 0.05, width, this.mats.white, false, false);
    }
  }

  railing(start: Vec2, end: Vec2, floorY: number, height = 1.0): void {
    const length = Math.hypot(end.x - start.x, end.z - start.z);
    const posts = Math.max(1, Math.round(length / 2.2));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      this.box(
        start.x + (end.x - start.x) * t,
        floorY + height / 2,
        start.z + (end.z - start.z) * t,
        0.07,
        height,
        0.07,
        this.mats.whiteMetal,
        true,
        false,
      );
    }
    const horizontal = Math.abs(end.x - start.x) > Math.abs(end.z - start.z);
    const cx = (start.x + end.x) / 2;
    const cz = (start.z + end.z) / 2;
    for (const offset of [0, -0.35, -0.62]) {
      const mesh = new THREE.Mesh(this.cylinderGeo, this.mats.whiteMetal);
      mesh.scale.set(0.028, length, 0.028);
      mesh.position.set(cx, floorY + height + offset, cz);
      mesh.rotation.z = horizontal ? Math.PI / 2 : 0;
      mesh.rotation.x = horizontal ? 0 : Math.PI / 2;
      this.group.add(mesh);
    }
  }

  redEdge(x1: number, z1: number, x2: number, z2: number, floorY: number, width = 0.28): void {
    const horizontal = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const len = horizontal ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    this.box(cx, floorY + 0.012, cz, horizontal ? len : width, 0.022, horizontal ? width : len, this.mats.red, false, false);
  }

  /* ---------------------------------------------------------------- */
  /*  Decals & signage                                                 */
  /* ---------------------------------------------------------------- */

  private decalMaterial(texture: THREE.Texture): THREE.MeshBasicMaterial {
    const cached = this.decalCache.get(texture.uuid);
    if (cached) return cached;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    this.decalCache.set(texture.uuid, material);
    return material;
  }

  decal(
    texture: THREE.Texture,
    x: number,
    floorY: number,
    z: number,
    width: number,
    depth: number,
    rotation = 0,
  ): THREE.Mesh {
    const material = this.decalMaterial(texture);
    const holder = new THREE.Group();
    holder.position.set(x, floorY + 0.016, z);
    holder.rotation.y = rotation;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = false;
    holder.add(mesh);
    this.group.add(holder);
    return mesh;
  }

  chevrons(x: number, floorY: number, z: number, directionX: number, directionZ: number): void {
    const rot = Math.atan2(-directionX, -directionZ);
    this.decal(this.chevronTexture, x, floorY, z, 3.2, 4.2, rot);
  }

  startMark(x: number, floorY: number, z: number): void {
    this.decal(this.startTexture, x, floorY, z, 5.4, 5.4, 0);
  }

  finishMark(x: number, floorY: number, z: number): void {
    this.decal(this.finishTexture, x, floorY, z, 9, 9, 0);
  }

  checkpointMark(x: number, floorY: number, z: number, index: number): THREE.Mesh {
    const material = new THREE.MeshBasicMaterial({
      map: createCheckpointDecalTexture(index),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, floorY + 0.018, z);
    this.group.add(mesh);
    return mesh;
  }

  sign(
    title: string,
    subtitle: string,
    x: number,
    y: number,
    z: number,
    rotationY: number,
    width: number,
    height: number,
    backing = this.mats.concreteDark,
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotationY;
    this.group.add(g);

    this.box(0, 0, -0.14, width + 0.24, height + 0.24, 0.18, backing, true, false, g);
    const texture = createSignTexture(title, subtitle);
    const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    face.position.z = 0;
    g.add(face);
    return g;
  }

  banner(
    title: string,
    subtitle: string,
    x: number,
    y: number,
    z: number,
    rotationY: number,
    width: number,
    height: number,
  ): THREE.Mesh {
    const texture = createBannerTexture(title, subtitle);
    const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotationY;
    this.group.add(mesh);
    return mesh;
  }

  /** Small white instruction plaque with red typography. */
  plaque(
    title: string,
    subtitle: string,
    x: number,
    y: number,
    z: number,
    rotationY: number,
    width = 2.6,
    height = 0.62,
  ): THREE.Mesh {
    const texture = createBannerTexture(title, subtitle, '#edf0ec', '#e01f19');
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotationY;
    this.group.add(mesh);
    return mesh;
  }

  billboard(
    title: string,
    subtitle: string,
    x: number,
    y: number,
    z: number,
    rotationY: number,
    width = 14,
    height = 5.2,
  ): void {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotationY;
    this.group.add(g);

    this.box(0, 0, -0.3, width + 0.5, height + 0.5, 0.45, this.mats.whiteMetal, true, false, g);
    const texture = createSignTexture(title, subtitle, { background: '#f3f4f1', ink: '#15181a' });
    const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    g.add(face);

    // Support legs.
    this.box(-width * 0.32, -height * 0.5 - 2.5, -0.6, 0.5, 5, 0.5, this.mats.metal, true, false, g);
    this.box(width * 0.32, -height * 0.5 - 2.5, -0.6, 0.5, 5, 0.5, this.mats.metal, true, false, g);
  }

  /* ---------------------------------------------------------------- */
  /*  Checkpoints, flags, antennas                                     */
  /* ---------------------------------------------------------------- */

  checkpoint(x: number, floorY: number, z: number, index: number): void {
    const marker = this.checkpointMark(x, floorY, z, index);

    // Low corner marks and a slim illuminated post.
    for (const sx of [-1.6, 1.6]) {
      for (const sz of [-1.6, 1.6]) {
        this.box(x + sx, floorY + 0.035, z + sz, 0.5, 0.05, 0.08, this.mats.red, false, false);
        this.box(x + sx, floorY + 0.035, z + sz, 0.08, 0.05, 0.5, this.mats.red, false, false);
      }
    }
    this.box(x + 1.45, floorY + 0.6, z, 0.16, 1.1, 0.16, this.mats.red, true, false);
    const beaconMaterial = this.mats.redGlass.clone();
    beaconMaterial.emissive = new THREE.Color(0xff241a);
    beaconMaterial.emissiveIntensity = 0.22;
    const beaconMesh = this.box(x - 1.55, floorY + 1.3, z + 1.55, 0.34, 0.55, 0.34, beaconMaterial, false, false);
    beaconMesh.userData.dynamic = true;
    const light = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16),
      this.mats.redGlass,
    );
    light.position.set(x - 1.55, floorY + 1.6, z + 1.55);
    light.userData.dynamic = true;
    this.group.add(light);

    this.checkpointVisuals.push({
      beacon: beaconMaterial,
      marker,
      light,
    });
  }

  flag(x: number, floorY: number, z: number, poleHeight = 2.6, angle = 0): void {
    const g = new THREE.Group();
    g.position.set(x, floorY, z);
    g.rotation.y = angle;
    this.group.add(g);

    this.cylinder(0, poleHeight / 2, 0, 0.035, poleHeight, this.mats.whiteMetal, g, false);
    this.cylinder(0, poleHeight + 0.03, 0, 0.09, 0.08, this.mats.red, g, false);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0, 0, 0.9, -0.06, 0, 0.06, 0.42, 0], 3),
    );
    geometry.computeVertexNormals();
    const flag = new THREE.Mesh(geometry, this.flagMaterial);
    flag.position.set(0.02, poleHeight - 0.16, 0);
    flag.castShadow = true;
    flag.userData.dynamic = true;
    g.add(flag);

    this.flags.push({ group: g, mesh: flag, phase: this.rng.range(0, Math.PI * 2), baseRotation: angle });
  }

  antenna(x: number, floorY: number, z: number, height = 6): void {
    this.cylinder(x, floorY + height / 2, z, 0.05, height, this.mats.whiteMetal, this.group, false);
    this.cylinder(x, floorY + 0.06, z, 0.28, 0.12, this.mats.concreteDark, this.group, false);
    this.cylinder(x, floorY + height - 0.1, z, 0.12, 0.2, this.mats.red, this.group, false);
    for (let i = 1; i <= 3; i++) {
      const y = floorY + (height * i) / 4;
      this.cylinder(x, y, z, 0.02, 1.2, this.mats.metal, this.group, false).rotation.z = Math.PI / 2;
    }
  }

  pylon(x: number, floorY: number, z: number, height = 9): void {
    const width = 2.4;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        this.box(x + (width / 2) * sx, floorY + height / 2, z + (width / 2) * sz, 0.16, height, 0.16, this.mats.red);
      }
    }
    for (const y of [height * 0.25, height * 0.55, height * 0.82]) {
      this.box(x, floorY + y, z - width / 2, width, 0.14, 0.14, this.mats.redDark);
      this.box(x, floorY + y, z + width / 2, width, 0.14, 0.14, this.mats.redDark);
      this.box(x - width / 2, floorY + y, z, 0.14, 0.14, width, this.mats.redDark);
      this.box(x + width / 2, floorY + y, z, 0.14, 0.14, width, this.mats.redDark);
    }
    this.box(x, floorY + height + 0.2, z, width + 0.3, 0.4, width + 0.3, this.mats.redDark);
    this.collider(x, floorY, z, width, height, width, 'pylon', true);
  }

  cable(from: THREE.Vector3, to: THREE.Vector3, sag = 2, radius = 0.045): void {
    const mid = from.clone().lerp(to, 0.5);
    mid.y -= sag;
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    const geometry = new THREE.TubeGeometry(curve, 24, radius, 5, false);
    const mesh = new THREE.Mesh(geometry, this.mats.red);
    mesh.castShadow = false;
    this.group.add(mesh);
  }

  skylight(x: number, floorY: number, z: number, w: number, d: number): void {
    this.box(x, floorY + 0.18, z, w + 0.5, 0.36, d + 0.5, this.mats.concreteDark, false, true);
    this.box(x, floorY + 0.4, z, w, 0.28, d, this.mats.glass, false, true);
    this.box(x - w / 2, floorY + 0.48, z, 0.08, 0.5, d + 0.2, this.mats.white, false, false);
    this.box(x + w / 2, floorY + 0.48, z, 0.08, 0.5, d + 0.2, this.mats.white, false, false);
    this.collider(x, floorY, z, w, 0.55, d, 'skylight', false);
  }

  rooftopDoor(x: number, floorY: number, z: number, rotation = 0): void {
    const g = new THREE.Group();
    g.position.set(x, floorY, z);
    g.rotation.y = rotation;
    this.group.add(g);
    this.box(0, 1.5, 0, 4.2, 3, 3.2, this.mats.white, true, true, g);
    this.box(0, 3.03, 0, 4.4, 0.14, 3.4, this.mats.concreteDark, true, false, g);
    this.box(1.55, 1.1, 1.62, 0.9, 2.2, 0.08, this.mats.red, false, false, g);
    this.box(1.55, 1.1, 1.58, 1.0, 2.3, 0.04, this.mats.redDark, false, false, g);
    this.box(1.86, 1.05, 1.72, 0.07, 0.18, 0.07, this.mats.metal, false, false, g);
    this.box(-1.2, 0.55, 1.65, 1.0, 0.7, 0.05, this.mats.grille, false, false, g);
    this.collider(x, floorY, z, 4.2, 3, 3.2, 'roof-housing', true);
  }

  stairs(x: number, floorY: number, z: number, rotation = 0): void {
    const g = new THREE.Group();
    g.position.set(x, floorY, z);
    g.rotation.y = rotation;
    this.group.add(g);
    for (let i = 0; i < 4; i++) {
      this.box(0, 0.18 + i * 0.34, -i * 0.75, 2.6, 0.34, 1.4, this.mats.concrete, false, true, g);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Update                                                           */
  /* ---------------------------------------------------------------- */

  /**
   * Collapse all static, opaque prop meshes into one draw call per material.
   * Animated parts (fans, flags, checkpoint beacons) and transparent decals
   * are kept separate. This takes the rooftop dressing from hundreds of draw
   * calls down to a couple of dozen without changing the scene.
   */
  finalize(): void {
    this.group.updateMatrixWorld(true);
    const dynamicRoots = new Set<THREE.Object3D>();
    this.group.traverse((object) => {
      if (object.userData.dynamic) dynamicRoots.add(object);
    });
    const isDynamic = (object: THREE.Object3D): boolean => {
      let current: THREE.Object3D | null = object;
      while (current) {
        if (dynamicRoots.has(current)) return true;
        current = current.parent;
      }
      return false;
    };

    const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const consumed: THREE.Mesh[] = [];

    this.group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (Array.isArray(mesh.material)) return;
      const material = mesh.material as THREE.Material;
      if (!(material instanceof THREE.MeshStandardMaterial)) return;
      if (material.transparent) return;
      if (isDynamic(mesh)) return;
      if (!mesh.geometry.getAttribute('position')) return;

      let geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      if (!geometry.getAttribute('uv')) {
        const count = geometry.getAttribute('position').count;
        geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      geometry.applyMatrix4(mesh.matrixWorld);
      const bucket = buckets.get(material);
      if (bucket) bucket.push(geometry);
      else buckets.set(material, [geometry]);
      consumed.push(mesh);
    });

    for (const mesh of consumed) mesh.removeFromParent();

    for (const [material, list] of buckets) {
      const merged = mergeGeometries(list, false);
      if (merged) {
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.group.add(mesh);
      }
      for (const geometry of list) geometry.dispose();
    }
  }

  update(time: number, dt: number): void {
    for (const flag of this.flags) {
      flag.mesh.rotation.y = Math.sin(time * 3.1 + flag.phase) * 0.35;
      flag.mesh.rotation.z = Math.sin(time * 4.7 + flag.phase * 1.3) * 0.12;
    }
    for (const fan of this.fans) {
      fan.mesh.rotation.y += fan.speed * dt;
    }
  }

  setCheckpointActive(index: number): void {
    for (let i = 0; i < this.checkpointVisuals.length; i++) {
      const visual = this.checkpointVisuals[i]!;
      const active = i <= index;
      visual.beacon.emissiveIntensity = active ? 1.8 : 0.22;
      visual.beacon.color.set(active ? 0xffffff : 0xd41d18);
    }
  }
}
