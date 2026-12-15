import * as THREE from 'three';
import { mulberry32 } from '../utils/math';
import {
  createBillboardTexture,
  DISPLAY_FONT,
  MaterialLibrary,
} from './materials';

type BodyKey = 'glassBlue' | 'glassDark' | 'whiteOffice';
type DetailKey = 'roofCap' | 'mechWhite' | 'mechMetal' | 'redDetail' | 'whiteDetail';

interface BoxSpec {
  x: number;
  y: number; // centre
  z: number;
  w: number;
  h: number;
  d: number;
}

interface BillboardConfig {
  side: 1 | -1;
  z: number;
  baseHeight: number;
  centerY: number;
  width: number;
  height: number;
  title: string;
  subtitle: string;
  kicker: string;
  theme: 'blue' | 'red' | 'graphite' | 'orange';
  baseWidth?: number;
  baseDepth?: number;
}

const BILLBOARDS: BillboardConfig[] = [
  { side: 1, z: 46, baseHeight: 37.5, centerY: 44.8, width: 12.5, height: 4.7, title: 'MERIDIAN', subtitle: 'Rise above', kicker: 'City of tomorrow', theme: 'blue' },
  { side: 1, z: -64, baseHeight: 42.2, centerY: 49.2, width: 13.0, height: 4.9, title: 'AERIS', subtitle: 'Move different', kicker: 'Meridian Transit', theme: 'orange' },
  { side: -1, z: -156, baseHeight: 40.5, centerY: 47.4, width: 12.0, height: 4.5, title: 'HELIX', subtitle: 'Clean energy', kicker: 'Powering District 07', theme: 'graphite' },
  { side: 1, z: -262, baseHeight: 42.0, centerY: 49.0, width: 13.0, height: 4.9, title: 'SECTOR 07', subtitle: 'Keep moving', kicker: 'Meridian Rooftops', theme: 'blue' },
  { side: -1, z: -362, baseHeight: 41.2, centerY: 48.0, width: 12.5, height: 4.7, title: 'FLOW', subtitle: 'Find your line', kicker: 'Rooftop culture', theme: 'red' },
];

/**
 * Builds the procedural city around the playable rooftop corridor using a
 * handful of InstancedMeshes, plus a few hero billboards and cranes.
 */
export class CityGenerator {
  readonly group = new THREE.Group();

  private readonly bodies: Record<BodyKey, BoxSpec[]> = {
    glassBlue: [],
    glassDark: [],
    whiteOffice: [],
  };

  private readonly details: Record<DetailKey, BoxSpec[]> = {
    roofCap: [],
    mechWhite: [],
    mechMetal: [],
    redDetail: [],
    whiteDetail: [],
  };

  private readonly rand = mulberry32(202607);
  private readonly dummy = new THREE.Object3D();

  constructor(private readonly mats: MaterialLibrary) {
    this.group.name = 'City';
  }

  build(): THREE.Group {
    this.addGround();
    this.addNearCity();
    this.addDistantSkyline();
    this.addHeroBillboards();
    this.addCranes();
    this.flushInstances();
    return this.group;
  }

  private addBody(key: BodyKey, x: number, z: number, w: number, d: number, h: number, withDetails = false): void {
    this.bodies[key].push({ x, y: h / 2, z, w, h, d });
    this.details.roofCap.push({ x, y: h + 0.22, z, w: w + 0.5, h: 0.44, d: d + 0.5 });
    if (withDetails) this.addRooftopDressing(x, z, w, d, h);
  }

  private addRooftopDressing(x: number, z: number, w: number, d: number, roofY: number): void {
    const r = this.rand;
    const count = 1 + Math.floor(r() * 3);
    for (let i = 0; i < count; i++) {
      const mw = 1.4 + r() * Math.min(3.2, w * 0.16);
      const mh = 0.7 + r() * 1.8;
      const md = 1.4 + r() * Math.min(3.2, d * 0.16);
      const px = x + (r() - 0.5) * Math.max(0, w - mw - 3);
      const pz = z + (r() - 0.5) * Math.max(0, d - md - 3);
      this.details.mechWhite.push({ x: px, y: roofY + 0.44 + mh / 2, z: pz, w: mw, h: mh, d: md });
    }
    // Occasional red rooftop mast or utility frame: strong vertical runner-vision accents in the skyline.
    if (r() < 0.42) {
      const mastH = 3 + r() * 7;
      const px = x + (r() - 0.5) * Math.max(0, w * 0.5);
      const pz = z + (r() - 0.5) * Math.max(0, d * 0.5);
      this.details.redDetail.push({ x: px, y: roofY + 0.44 + mastH / 2, z: pz, w: 0.28, h: mastH, d: 0.28 });
      this.details.redDetail.push({ x: px, y: roofY + 0.44 + mastH * 0.72, z: pz, w: 1.4, h: 0.16, d: 0.16 });
      if (r() < 0.5) {
        this.details.redDetail.push({ x: px, y: roofY + 0.44 + mastH * 0.86, z: pz + 0.5, w: 0.14, h: 0.9, d: 0.9 });
      }
    } else if (r() < 0.5) {
      const tankW = 2.2 + r() * 1.4;
      const tankH = 2.0 + r() * 1.8;
      const px = x + (r() - 0.5) * Math.max(0, w * 0.45);
      const pz = z + (r() - 0.5) * Math.max(0, d * 0.45);
      this.details.mechMetal.push({ x: px, y: roofY + 0.44 + tankH / 2, z: pz, w: tankW, h: tankH, d: tankW });
      this.details.mechWhite.push({ x: px, y: roofY + 0.44 + tankH + 0.14, z: pz, w: tankW + 0.2, h: 0.28, d: tankW + 0.2 });
    }
  }

  private addNearCity(): void {
    const r = this.rand;
    // Columns run outward from the rooftop corridor. Inner edges stay at |x| >= 22.
    const columns = [
      { dist: 33, minW: 14, maxW: 20, minH: 21, maxH: 39, tallChance: 0.16, tallMax: 49 },
      { dist: 50, minW: 15, maxW: 22, minH: 24, maxH: 43, tallChance: 0.18, tallMax: 55 },
      { dist: 70, minW: 17, maxW: 25, minH: 26, maxH: 48, tallChance: 0.2, tallMax: 60 },
      { dist: 94, minW: 19, maxW: 28, minH: 30, maxH: 54, tallChance: 0.22, tallMax: 68 },
    ];
    const keys: BodyKey[] = ['glassBlue', 'glassBlue', 'whiteOffice', 'whiteOffice', 'glassDark'];

    let z = 116;
    while (z > -585) {
      const rowDepth = 21 + r() * 9;
      for (const side of [-1, 1] as const) {
        for (let ci = 0; ci < columns.length; ci++) {
          if (r() < 0.11) continue; // street / plaza gap
          const col = columns[ci];
          const w = col.minW + r() * (col.maxW - col.minW);
          const d = rowDepth * (0.72 + r() * 0.3);
          const tall = r() < col.tallChance;
          const h = tall ? col.maxH + r() * (col.tallMax - col.maxH) : col.minH + r() * (col.maxH - col.minH);
          const jitter = (r() - 0.5) * 5;
          const x = side * (col.dist + jitter);
          const zz = z - rowDepth * 0.5 + (r() - 0.5) * 5;
          // Keep the corridor clear even with jitter.
          const innerEdge = Math.abs(x) - w / 2;
          if (innerEdge < 21.5) continue;
          const key = keys[Math.floor(r() * keys.length)];
          this.addBody(key, x, zz, w, d, h, ci <= 1);
        }
      }
      z -= rowDepth + 4 + r() * 5;
    }
  }

  private addDistantSkyline(): void {
    const r = this.rand;
    const keys: BodyKey[] = ['glassBlue', 'glassBlue', 'glassDark', 'whiteOffice', 'whiteOffice'];

    const addTower = (x: number, z: number, minH: number, maxH: number, minW: number, maxW: number, force?: BodyKey, spireChance = 0.2): void => {
      const w = minW + r() * (maxW - minW);
      const d = minW + r() * (maxW - minW);
      const h = minH + Math.pow(r(), 1.5) * (maxH - minH);
      const key = force ?? keys[Math.floor(r() * keys.length)];
      this.bodies[key].push({ x, y: h / 2, z, w, h, d });
      this.details.roofCap.push({ x, y: h + 0.3, z, w: w + 0.7, h: 0.6, d: d + 0.7 });
      // Crown / mechanical penthouse.
      const crownH = 1.5 + r() * 4;
      this.details.whiteDetail.push({ x, y: h + 0.6 + crownH / 2, z, w: w * (0.35 + r() * 0.25), h: crownH, d: d * (0.35 + r() * 0.25) });
      if (r() < spireChance) {
        const spH = 8 + r() * 20;
        this.details.redDetail.push({ x, y: h + 0.6 + crownH + spH / 2, z, w: 0.55, h: spH, d: 0.55 });
      }
    };

    // Head-on skyline beyond the finish.
    for (let row = 0; row < 8; row++) {
      const z = -540 - row * 46 - r() * 16;
      const span = 250 + row * 26;
      for (let x = -span; x <= span; x += 27 + r() * 20) {
        if (Math.abs(x) < 18 && row < 2) continue;
        if (r() < 0.14) continue;
        const t = row / 7;
        addTower(x + (r() - 0.5) * 12, z, 48 + t * 35, 112 + t * 70, 18, 34);
        // Interleave shorter neighbours so the silhouette steps up and down.
        if (r() < 0.6) {
          addTower(x + 13 + r() * 10, z - 14 - r() * 12, 32, 72, 14, 26, 'whiteOffice', 0.1);
        }
      }
    }

    // Landmark supertalls (deterministic anchors in the skyline).
    const landmarks: Array<[number, number, number, number, number, BodyKey]> = [
      [-96, -650, 28, 30, 168, 'glassBlue'],
      [68, -700, 26, 28, 148, 'glassDark'],
      [136, -620, 22, 24, 122, 'whiteOffice'],
      [-170, -590, 26, 26, 134, 'glassBlue'],
      [-24, -790, 24, 24, 178, 'glassBlue'],
      [196, -760, 26, 30, 142, 'glassBlue'],
    ];
    for (const [x, z, w, d, h, key] of landmarks) {
      this.bodies[key].push({ x, y: h / 2, z, w, h, d });
      this.details.roofCap.push({ x, y: h + 0.35, z, w: w + 0.9, h: 0.7, d: d + 0.9 });
      this.details.whiteDetail.push({ x, y: h + 0.7 + 4, z, w: w * 0.6, h: 8, d: d * 0.6 });
      this.details.redDetail.push({ x, y: h + 8.7 + 18, z, w: 0.7, h: 36, d: 0.7 });
    }

    // Flanking towers left and right of the rooftop corridor.
    for (const side of [-1, 1] as const) {
      for (let col = 0; col < 3; col++) {
        const xBase = side * (124 + col * 40);
        for (let z = 120; z > -545; z -= 36 + r() * 22) {
          if (r() < 0.16) continue;
          addTower(xBase + (r() - 0.5) * 26, z + (r() - 0.5) * 16, 44 + col * 12, 92 + col * 24, 20, 34);
        }
      }
    }

    // A few blocks behind the start so turning around never reveals an empty void.
    for (let x = -170; x <= 170; x += 34 + r() * 22) {
      if (Math.abs(x) < 22) continue;
      addTower(x, 160 + r() * 50, 34, 78, 18, 30, r() < 0.45 ? 'whiteOffice' : undefined);
      if (r() < 0.7) addTower(x + 12, 238 + r() * 40, 40, 96, 18, 28);
    }
  }

  private addHeroBillboards(): void {
    const metal = this.mats.backgroundMats.metal;
    for (const b of BILLBOARDS) {
      const baseX = b.side * 34.5;
      const baseW = b.baseWidth ?? 15.5;
      const baseD = b.baseDepth ?? 15;
      // Supporting mid-rise block.
      this.bodies.whiteOffice.push({ x: baseX, y: b.baseHeight / 2, z: b.z, w: baseW, h: b.baseHeight, d: baseD });
      this.details.roofCap.push({ x: baseX, y: b.baseHeight + 0.25, z: b.z, w: baseW + 0.6, h: 0.5, d: baseD + 0.6 });

      const boardX = b.side * 25.2;
      const boardTop = b.centerY + b.height / 2;
      const boardBottom = b.centerY - b.height / 2;
      const bottomRoof = b.baseHeight + 0.5;

      // Two truss frames holding the panel above the roof.
      const supportH = boardBottom - bottomRoof + 0.4;
      for (const dz of [-b.width * 0.32, b.width * 0.32]) {
        this.details.mechMetal.push({ x: boardX + b.side * 0.5, y: bottomRoof + supportH / 2, z: b.z + dz, w: 0.34, h: supportH, d: 0.34 });
        this.details.mechMetal.push({ x: boardX + b.side * 5.2, y: (bottomRoof + boardTop) / 2, z: b.z + dz, w: 0.22, h: b.height, d: 0.22 });
      }

      // Backing board.
      const backing = new THREE.Mesh(new THREE.BoxGeometry(0.4, b.height + 0.4, b.width + 0.5), metal);
      backing.position.set(boardX + b.side * 0.22, b.centerY, b.z);
      backing.castShadow = false;
      backing.receiveShadow = false;
      this.group.add(backing);

      // Printed face toward the rooftop corridor.
      const tex = createBillboardTexture(b.title, b.subtitle, b.kicker, b.theme);
      const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(b.width, b.height), mat);
      face.position.set(boardX - b.side * 0.01, b.centerY, b.z);
      face.rotation.y = b.side > 0 ? -Math.PI / 2 : Math.PI / 2;
      this.group.add(face);

      // A slim red cap light above the panel.
      this.details.redDetail.push({ x: boardX, y: boardTop + 0.35, z: b.z, w: 0.45, h: 0.28, d: b.width + 0.6 });
    }
  }

  private addCranes(): void {
    const red = this.mats.backgroundMats.red;
    const makeCrane = (x: number, z: number, baseY: number, mastH: number, jibLen: number, yaw: number): void => {
      const crane = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.BoxGeometry(1.5, mastH, 1.5), red);
      mast.position.y = mastH / 2;
      crane.add(mast);

      // Simple lattice bracing on the mast.
      for (let i = 0; i < Math.floor(mastH / 6); i++) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.32, 2.0), red);
        band.position.y = i * 6 + 2;
        crane.add(band);
      }

      const jib = new THREE.Mesh(new THREE.BoxGeometry(jibLen, 1.0, 1.0), red);
      jib.position.set(jibLen / 2 - jibLen * 0.26, mastH + 0.8, 0);
      crane.add(jib);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(jibLen * 0.28, 0.8, 1.2), red);
      counter.position.set(-jibLen * 0.26 - jibLen * 0.08, mastH + 0.6, 0);
      crane.add(counter);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.4), red);
      cab.position.set(0, mastH - 0.4, 0);
      crane.add(cab);

      const apex = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8, 0.55), red);
      apex.position.set(0, mastH + 5, 0);
      crane.add(apex);

      // Cables to the jib tip and counterweight.
      const tipX = jibLen * 0.65;
      const cableLen = Math.hypot(tipX, 5.2);
      const cable = new THREE.Mesh(new THREE.BoxGeometry(0.14, cableLen, 0.14), red);
      cable.position.set(tipX / 2, mastH + 5.0 - 2.6, 0);
      cable.rotation.z = -Math.atan2(tipX, 5.2);
      crane.add(cable);

      const hookY = mastH - 12;
      const drop = new THREE.Mesh(new THREE.BoxGeometry(0.1, mastH - 1 - hookY, 0.1), red);
      drop.position.set(jibLen * 0.5, (mastH + hookY) / 2, 0);
      crane.add(drop);
      const load = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.2, 1.4), red);
      load.position.set(jibLen * 0.5, hookY, 0);
      crane.add(load);

      crane.position.set(x, baseY, z);
      crane.rotation.y = yaw;
      crane.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.castShadow = false;
          o.receiveShadow = false;
        }
      });
      this.group.add(crane);
    };

    makeCrane(-72, -310, 0, 92, 46, 0.35);
    makeCrane(84, -455, 0, 104, 52, -2.3);
  }

  private addGround(): void {
    const geo = new THREE.PlaneGeometry(1800, 1800);
    const mat = new THREE.MeshStandardMaterial({
      map: this.mats.textures.ground,
      color: 0xc9d6e2,
      roughness: 0.96,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -260);
    ground.receiveShadow = false;
    this.group.add(ground);
  }

  private flushInstances(): void {
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const addInstanced = (specs: BoxSpec[], material: THREE.Material, name: string): void => {
      if (specs.length === 0) return;
      const mesh = new THREE.InstancedMesh(unit, material, specs.length);
      mesh.name = name;
      for (let i = 0; i < specs.length; i++) {
        const s = specs[i];
        this.dummy.position.set(s.x, s.y, s.z);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(s.w, s.h, s.d);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    };

    const bm = this.mats.backgroundMats;
    addInstanced(this.bodies.glassBlue, bm.glassBlue, 'CityGlassBlue');
    addInstanced(this.bodies.glassDark, bm.glassDark, 'CityGlassDark');
    addInstanced(this.bodies.whiteOffice, bm.whiteOffice, 'CityWhiteOffice');
    addInstanced(this.details.roofCap, bm.roofCap, 'CityRoofCaps');
    addInstanced(this.details.mechWhite, bm.white, 'CityRoofUnits');
    addInstanced(this.details.mechMetal, bm.metal, 'CityRoofMetal');
    addInstanced(this.details.redDetail, bm.red, 'CityRedDetails');
    addInstanced(this.details.whiteDetail, bm.roofCap, 'CityCrowns');
  }
}

/** Kept for future sign experiments / debugging in devtools. */
export const CITY_FONT = DISPLAY_FONT;
