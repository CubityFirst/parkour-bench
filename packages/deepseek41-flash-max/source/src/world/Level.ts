import * as THREE from 'three';
import { Rng } from '../utils/random';
import { CollisionWorld } from './CollisionWorld';
import { City } from './CityGenerator';
import { createMaterials, type GameMaterials } from './Materials';
import { Props } from './Props';

export interface CheckpointDef {
  index: number;
  position: THREE.Vector3;
  yaw: number;
  label: string;
}

export interface TriggerZone {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  text: string;
  once: boolean;
}

export interface SectionDef {
  index: number;
  title: string;
  kicker: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoutePoint {
  x: number;
  y: number;
  z: number;
}

interface RoofSpec {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  top: number;
  style?: 'white' | 'glass' | 'grey';
  name: string;
}

const ROOFS: RoofSpec[] = [
  { minX: -15, maxX: 15, minZ: 40, maxZ: 72, top: 30.0, style: 'white', name: 'A-start' },
  { minX: -12, maxX: 12, minZ: 22, maxZ: 36.5, top: 29.4, style: 'white', name: 'B' },
  { minX: -10, maxX: 10, minZ: 4, maxZ: 18, top: 28.6, style: 'glass', name: 'C' },
  { minX: -8, maxX: 8, minZ: -14, maxZ: -2, top: 27.6, style: 'white', name: 'D' },
  { minX: -9, maxX: 9, minZ: -34, maxZ: -20, top: 27.0, style: 'white', name: 'E' },
  { minX: -11, maxX: 9, minZ: -56, maxZ: -38, top: 27.0, style: 'grey', name: 'F-slide' },
  { minX: -9, maxX: 9, minZ: -86, maxZ: -66.5, top: 27.0, style: 'white', name: 'G-wallrun-landing' },
  { minX: 14, maxX: 38, minZ: -88, maxZ: -68, top: 26.2, style: 'white', name: 'H-vault' },
  { minX: 43, maxX: 61, minZ: -88, maxZ: -60, top: 25.4, style: 'glass', name: 'I-slide' },
  { minX: 70, maxX: 94, minZ: -88, maxZ: -60, top: 25.4, style: 'white', name: 'J-wallrun-landing' },
  { minX: 72, maxX: 94, minZ: -108, maxZ: -94, top: 24.6, style: 'white', name: 'K-final-cp' },
  { minX: 70, maxX: 92, minZ: -124, maxZ: -114, top: 23.8, style: 'glass', name: 'L' },
  { minX: 72, maxX: 94, minZ: -140, maxZ: -130, top: 23.0, style: 'white', name: 'M' },
  { minX: 62, maxX: 104, minZ: -176, maxZ: -146, top: 22.2, style: 'white', name: 'N-finish' },
];

const materialsCache = new WeakMap<THREE.WebGLRenderer, GameMaterials>();

export class Level {
  readonly scene = new THREE.Scene();
  readonly world = new CollisionWorld();
  readonly props: Props;
  readonly city: City;
  readonly materials: GameMaterials;
  readonly checkpoints: CheckpointDef[] = [];
  readonly sections: SectionDef[] = [];
  readonly hints: TriggerZone[] = [];
  readonly route: RoutePoint[] = [];
  readonly finish = new THREE.Box3(
    new THREE.Vector3(64, 21.0, -164.0),
    new THREE.Vector3(102, 26.0, -160.8),
  );
  readonly finishAnchor = new THREE.Vector3(84, 25.4, -162);
  readonly spawn = new THREE.Vector3(0, 30.02, 68);

  private readonly checkpointPads: { x: number; z: number }[] = [];
  private readonly checkpointTriggers: ({
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  } | null)[] = [];

  constructor(renderer: THREE.WebGLRenderer) {
    this.materials = materialsCache.get(renderer) ?? createMaterials();
    materialsCache.set(renderer, this.materials);

    this.scene.fog = new THREE.Fog(0xd9ebf7, 150, 760);
    this.scene.background = new THREE.Color(0xc4e1f2);

    this.props = new Props(this.scene, this.world, this.materials);
    this.city = new City(this.scene, this.materials, {
      bounds: { minX: -20, maxX: 110, minZ: -195, maxZ: 80 },
    });

    this.buildRoofs();
    this.buildWallTowers();
    this.buildLaunchLedge();
    this.buildLowCity();
    this.buildRooftopDressing();
    this.buildRouteMarks();
    this.buildCheckpoints();
    this.buildSectionsAndHints();
    this.buildFinish();
    this.buildStartGate();
    this.props.finalize();

    this.route = [
      { x: 0, y: 30, z: 68 },
      { x: 0, y: 30, z: 54 },
      { x: 0, y: 30, z: 42 },
      { x: 0, y: 29.4, z: 34 },
      { x: 0, y: 29.4, z: 24 },
      { x: 0, y: 28.6, z: 16 },
      { x: 0, y: 28.6, z: 6 },
      { x: 0, y: 27.6, z: -4 },
      { x: 0, y: 27.6, z: -12 },
      { x: 0, y: 27.0, z: -22 },
      { x: 0, y: 27.0, z: -32 },
      { x: -1, y: 27.0, z: -40 },
      { x: -1, y: 27.0, z: -46 },
      { x: -1, y: 27.0, z: -52 },
      { x: 1, y: 27.0, z: -58 },
      { x: 3, y: 27.0, z: -64 },
      { x: 1, y: 27.0, z: -74 },
      { x: 0, y: 27.0, z: -80 },
      { x: 6, y: 26.2, z: -80 },
      { x: 16, y: 26.2, z: -80 },
      { x: 28, y: 26.2, z: -78 },
      { x: 38, y: 26.2, z: -78 },
      { x: 46, y: 25.4, z: -72 },
      { x: 54, y: 25.4, z: -66 },
      { x: 62, y: 25.4, z: -62 },
      { x: 72, y: 25.4, z: -64 },
      { x: 82, y: 25.4, z: -70 },
      { x: 84, y: 25.4, z: -82 },
      { x: 84, y: 24.6, z: -94 },
      { x: 84, y: 24.6, z: -104 },
      { x: 82, y: 23.8, z: -114 },
      { x: 83, y: 23.8, z: -122 },
      { x: 83, y: 23.0, z: -132 },
      { x: 83, y: 23.0, z: -138 },
      { x: 84, y: 22.2, z: -148 },
      { x: 84, y: 22.2, z: -160 },
    ];
  }

  /* ---------------------------------------------------------------- */
  /*  Architecture                                                     */
  /* ---------------------------------------------------------------- */

  private buildRoofs(): void {
    const unit = new THREE.BoxGeometry(1, 1, 1);
    for (const spec of ROOFS) {
      const width = spec.maxX - spec.minX;
      const depth = spec.maxZ - spec.minZ;
      const cx = (spec.minX + spec.maxX) / 2;
      const cz = (spec.minZ + spec.maxZ) / 2;

      const bodyMaterial =
        spec.style === 'glass'
          ? this.materials.whiteSoft
          : spec.style === 'grey'
            ? this.materials.concrete
            : this.materials.white;

      const body = new THREE.Mesh(unit, bodyMaterial);
      body.position.set(cx, spec.top / 2, cz);
      body.scale.set(width, spec.top, depth);
      body.castShadow = true;
      body.receiveShadow = true;
      this.scene.add(body);
      this.world.addBox(cx, 0, cz, width, spec.top, depth, `roof-${spec.name}`, true);

      this.addRoofSurface(spec);
      this.addFacadeDetail(spec);

      // Parapet lip on non-route edges for a finished architectural read.
      if (spec.name === 'A-start') {
        this.roofLips(spec, ['left', 'back', 'right']);
      } else if (spec.name === 'B' || spec.name === 'D' || spec.name === 'E' || spec.name === 'K') {
        this.roofLips(spec, ['left', 'right']);
      }
    }
  }

  /**
   * The two tall neighbouring volumes that provide the level's wall-run
   * surfaces. They are deliberately plain on the route side so the red band
   * and the architecture do all of the signalling.
   */
  private buildWallTowers(): void {
    const towers = [
      { minX: 9, maxX: 34, minZ: -76, maxZ: -56, top: 36, face: 'west' as const },
      { minX: 58, maxX: 86, minZ: -60, maxZ: -38, top: 35, face: 'south' as const },
    ];

    for (const tower of towers) {
      const width = tower.maxX - tower.minX;
      const depth = tower.maxZ - tower.minZ;
      const cx = (tower.minX + tower.maxX) / 2;
      const cz = (tower.minZ + tower.maxZ) / 2;

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(width, tower.top, depth),
        this.materials.glassTower,
      );
      body.position.set(cx, tower.top / 2, cz);
      body.castShadow = true;
      body.receiveShadow = true;
      this.scene.add(body);
      this.world.addBox(cx, 0, cz, width, tower.top, depth, 'wall-tower', true);

      // White vertical fins break up the curtain wall and make the height read.
      if (tower.face === 'west') {
        for (let i = 0; i < 5; i++) {
          const fin = new THREE.Mesh(
            new THREE.BoxGeometry(0.34, tower.top - 5, 0.45),
            this.materials.white,
          );
          fin.position.set(tower.minX - 0.14, (tower.top - 5) / 2 + 1, tower.minZ + 3 + i * 4);
          fin.castShadow = true;
          this.scene.add(fin);
        }
      } else {
        for (let i = 0; i < 5; i++) {
          const fin = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, tower.top - 5, 0.34),
            this.materials.white,
          );
          fin.position.set(tower.minX + 3 + i * 4.5, (tower.top - 5) / 2 + 1, tower.minZ - 0.14);
          fin.castShadow = true;
          this.scene.add(fin);
        }
      }

      // The red wall-run band. It sits 0.4m above the route roof so it reads
      // exactly at eye level as the player launches.
      const bandY = tower.face === 'west' ? 28.3 : 26.5;
      const bandLength = tower.face === 'west' ? 18 : 24;
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(
          tower.face === 'west' ? 0.12 : bandLength,
          1.45,
          tower.face === 'west' ? bandLength : 0.12,
        ),
        this.materials.red,
      );
      if (tower.face === 'west') {
        band.position.set(tower.minX - 0.07, bandY, tower.maxZ - bandLength / 2 - 1);
      } else {
        band.position.set(tower.minX + bandLength / 2 + 2, bandY, tower.minZ - 0.07);
      }
      band.castShadow = false;
      band.receiveShadow = true;
      this.scene.add(band);

      // Repeated white marks inside the band help read speed along the wall.
      for (let i = 0; i < 7; i++) {
        const tick = new THREE.Mesh(
          new THREE.BoxGeometry(
            tower.face === 'west' ? 0.16 : 0.7,
            0.1,
            tower.face === 'west' ? 0.7 : 0.16,
          ),
          this.materials.white,
        );
        if (tower.face === 'west') {
          tick.position.set(tower.minX - 0.14, bandY, tower.maxZ - 2 - i * 2.4);
        } else {
          tick.position.set(tower.minX + 4 + i * 3, bandY, tower.minZ - 0.14);
        }
        this.scene.add(tick);
      }

      // Roof cap and a modest antenna to vary the silhouette.
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.3, 0.45, depth + 0.3),
        this.materials.concreteDark,
      );
      cap.position.set(cx, tower.top - 0.2, cz);
      this.scene.add(cap);
      this.props.antenna(cx + width * 0.25, tower.top, cz, 5.5);
    }
  }

  /**
   * A red cantilevered launch pad off the east side of the wall-run landing.
   * It turns the sharp east turn into a short, readable hop and gives the
   * player a place to redirect momentum after the long wall run.
   */
  private buildLaunchLedge(): void {
    const minX = 9;
    const maxX = 11.6;
    const minZ = -81.2;
    const maxZ = -77.2;
    const top = 27.0;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(maxX - minX, top - 0.3, maxZ - minZ),
      this.materials.concrete,
    );
    pier.position.set(cx, (top - 0.3) / 2, cz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    this.scene.add(pier);

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(maxX - minX + 0.2, 0.3, maxZ - minZ + 0.2),
      this.materials.red,
    );
    deck.position.set(cx, top - 0.15, cz);
    deck.castShadow = true;
    deck.receiveShadow = true;
    this.scene.add(deck);

    this.world.addBox(cx, 0, cz, maxX - minX, top, maxZ - minZ, 'launch-ledge', true);

    // A white kick plate and red edge make the jump direction unmistakable.
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.32, maxZ - minZ),
      this.materials.white,
    );
    lip.position.set(maxX + 0.02, top - 0.1, cz);
    this.scene.add(lip);

    for (let i = 0; i < 2; i++) {
      this.props.chevrons(10.4, top, -79.2 + i * 1.6, 1, 0);
    }
    this.props.redEdge(minX + 0.3, minZ + 0.1, minX + 0.3, maxZ - 0.1, top, 0.18);

    // Support struts tie the pad back to the building.
    for (const z of [minZ + 0.4, maxZ - 0.4]) {
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 3.2),
        this.materials.redDark,
      );
      strut.position.set(8.7, top - 1.4, z);
      strut.rotation.z = 0.65;
      strut.castShadow = true;
      this.scene.add(strut);
    }
  }

  /**
   * A dense layer of low-rise blocks in the streets below the parkour route.
   * They are purely visual (the fall reset triggers above them), but they give
   * every gap and rooftop edge a believable city far below instead of a bare
   * ground plane.
   */
  private buildLowCity(): void {
    const exclusions: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
    for (const roof of ROOFS) {
      exclusions.push({
        minX: roof.minX - 2,
        maxX: roof.maxX + 2,
        minZ: roof.minZ - 2,
        maxZ: roof.maxZ + 2,
      });
    }
    exclusions.push(
      { minX: 7, maxX: 36, minZ: -78, maxZ: -54 },
      { minX: 56, maxX: 88, minZ: -62, maxZ: -36 },
      { minX: 7, maxX: 14, minZ: -83, maxZ: -75 },
    );

    const rng = new Rng(0x10c17c17);
    const items: { x: number; z: number; w: number; d: number; h: number }[] = [];

    for (let gx = -45; gx <= 135; gx += 17) {
      for (let gz = -220; gz <= 100; gz += 17) {
        if (rng.chance(0.22)) continue;
        const x = gx + rng.range(-4, 4);
        const z = gz + rng.range(-4, 4);
        const w = rng.range(8.5, 15);
        const d = rng.range(8.5, 15);
        if (
          exclusions.some(
            (e) =>
              x + w / 2 > e.minX &&
              x - w / 2 < e.maxX &&
              z + d / 2 > e.minZ &&
              z - d / 2 < e.maxZ,
          )
        ) {
          continue;
        }
        items.push({ x, z, w, d, h: rng.range(4.5, 10.5) });
      }
    }

    const group = new THREE.Group();
    group.name = 'street-level-blocks';
    const materials = [this.materials.towerWhite, this.materials.towerGrey, this.materials.towerGlass];
    for (let m = 0; m < materials.length; m++) {
      const subset = items.filter((_, index) => index % materials.length === m);
      if (!subset.length) continue;
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), materials[m]!, subset.length);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      const matrix = new THREE.Matrix4();
      subset.forEach((item, index) => {
        matrix.compose(
          new THREE.Vector3(item.x, item.h / 2, item.z),
          new THREE.Quaternion(),
          new THREE.Vector3(item.w, item.h, item.d),
        );
        mesh.setMatrixAt(index, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      group.add(mesh);
    }

    // Sparing red rooftops tie the streets back into the Runner Vision palette.
    const redCaps = items.filter((_, index) => index % 9 === 0);
    if (redCaps.length) {
      const mesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        this.materials.red,
        redCaps.length,
      );
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      const matrix = new THREE.Matrix4();
      redCaps.forEach((item, index) => {
        matrix.compose(
          new THREE.Vector3(item.x, item.h + 0.35, item.z),
          new THREE.Quaternion(),
          new THREE.Vector3(item.w * 0.35, 0.7, item.d * 0.35),
        );
        mesh.setMatrixAt(index, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      group.add(mesh);
    }

    // Light roof slabs keep the street blocks readable when looking down.
    const roofs = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      this.materials.concrete,
      items.length,
    );
    roofs.castShadow = false;
    roofs.receiveShadow = false;
    roofs.frustumCulled = false;
    const roofMatrix = new THREE.Matrix4();
    items.forEach((item, index) => {
      roofMatrix.compose(
        new THREE.Vector3(item.x, item.h + 0.09, item.z),
        new THREE.Quaternion(),
        new THREE.Vector3(item.w + 0.5, 0.18, item.d + 0.5),
      );
      roofs.setMatrixAt(index, roofMatrix);
    });
    roofs.instanceMatrix.needsUpdate = true;
    group.add(roofs);

    this.scene.add(group);
  }

  private addRoofSurface(spec: RoofSpec): void {    const width = spec.maxX - spec.minX;
    const depth = spec.maxZ - spec.minZ;
    const cx = (spec.minX + spec.maxX) / 2;
    const cz = (spec.minZ + spec.maxZ) / 2;

    const geometry = new THREE.PlaneGeometry(width, depth);
    const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * (width / 8), uv.getY(i) * (depth / 8));
    }
    uv.needsUpdate = true;

    const roof = new THREE.Mesh(geometry, this.materials.roof);
    roof.rotation.x = -Math.PI / 2;
    roof.position.set(cx, spec.top + 0.002, cz);
    roof.receiveShadow = true;
    this.scene.add(roof);

    // Thin trim band just below the roof line.
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.18, 0.5, depth + 0.18),
      this.materials.concreteDark,
    );
    band.position.set(cx, spec.top - 0.45, cz);
    band.castShadow = false;
    band.receiveShadow = false;
    this.scene.add(band);
  }

  private roofLips(spec: RoofSpec, edges: ('left' | 'right' | 'front' | 'back')[]): void {
    for (const edge of edges) {
      if (edge === 'left' || edge === 'right') {
        const x = edge === 'left' ? spec.minX + 0.14 : spec.maxX - 0.14;
        const lip = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.22, spec.maxZ - spec.minZ),
          this.materials.concrete,
        );
        lip.position.set(x, spec.top + 0.11, (spec.minZ + spec.maxZ) / 2);
        lip.castShadow = false;
        lip.receiveShadow = true;
        this.scene.add(lip);
      } else {
        const z = edge === 'back' ? spec.maxZ - 0.14 : spec.minZ + 0.14;
        const lip = new THREE.Mesh(
          new THREE.BoxGeometry(spec.maxX - spec.minX, 0.22, 0.28),
          this.materials.concrete,
        );
        lip.position.set((spec.minX + spec.maxX) / 2, spec.top + 0.11, z);
        lip.castShadow = false;
        lip.receiveShadow = true;
        this.scene.add(lip);
      }
    }
  }

  private addFacadeDetail(spec: RoofSpec): void {
    const width = spec.maxX - spec.minX;
    const depth = spec.maxZ - spec.minZ;
    const cx = (spec.minX + spec.maxX) / 2;
    const minY = Math.max(2, spec.top - 8.5);
    const maxY = spec.top - 1.1;
    const glassHeight = maxY - minY;
    if (glassHeight < 1) return;

    // Glass curtain strips on two faces, set slightly proud of the concrete.
    const longFace = width >= depth;
    if (longFace) {
      const w = width * 0.58;
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(w, glassHeight, 0.08),
        spec.style === 'glass' ? this.materials.glass : this.materials.glassDark,
      );
      back.position.set(cx - width * 0.08, (minY + maxY) / 2, spec.minZ - 0.05);
      back.receiveShadow = true;
      this.scene.add(back);

      const front = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.8, glassHeight * 0.9, 0.08),
        this.materials.glass,
      );
      front.position.set(cx + width * 0.1, (minY + maxY) / 2 - 0.4, spec.maxZ + 0.05);
      front.receiveShadow = true;
      this.scene.add(front);
    } else {
      const d = depth * 0.58;
      const left = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, glassHeight, d),
        this.materials.glass,
      );
      left.position.set(spec.minX - 0.05, (minY + maxY) / 2, (spec.minZ + spec.maxZ) / 2);
      left.receiveShadow = true;
      this.scene.add(left);

      const right = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, glassHeight, d * 0.7),
        this.materials.glassDark,
      );
      right.position.set(spec.maxX + 0.05, (minY + maxY) / 2 - 0.6, (spec.minZ + spec.maxZ) / 2);
      right.receiveShadow = true;
      this.scene.add(right);
    }

    // Vertical fins for scale and shadow breaks.
    const finCount = 4;
    for (let i = 0; i < finCount; i++) {
      const t = (i + 0.75) / (finCount + 0.5);
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, Math.min(6, spec.top - 3), 0.5),
        this.materials.white,
      );
      fin.position.set(spec.maxX + 0.12, Math.min(6, spec.top - 3) / 2 + 2.5, spec.minZ + depth * t);
      fin.castShadow = false;
      fin.receiveShadow = false;
      this.scene.add(fin);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Dressing                                                         */
  /* ---------------------------------------------------------------- */

  private buildRooftopDressing(): void {
    const p = this.props;

    /* ---------------- A · first steps ---------------- */
    p.rooftopDoor(-11.2, 30, 49.5, Math.PI * 0.5);
    p.acUnit(8.6, 30, 67.5, -Math.PI * 0.5, 1);
    p.acUnit(-8.5, 30, 68.5, Math.PI * 0.5, 0.9);
    p.acUnit(10.4, 30, 42.5, 0, 0.8);
    p.roofVent(7.6, 30, 49.5, 0.42, 1.3);
    p.pipeRun(13.4, 69.5, 13.4, 51, 31.0, 0.14);
    p.antenna(-13.2, 30, 44.2, 5.2);
    p.flag(-12.8, 30, 66.2, 2.8, 0.2);
    p.flag(-9.2, 30, 36.2, 2.4, 0.1);
    p.flag(13.4, 30, 33.8, 2.6, -0.3);
    p.skylight(-6.5, 30, 59.5, 3.4, 2.2);

    // Zipline pylon and cable, a nod to the reference imagery.
    p.pylon(11.4, 30, 55.2, 8.4);
    p.cable(new THREE.Vector3(11.4, 38.2, 55.2), new THREE.Vector3(9.2, 35.7, -63), 5.5, 0.06);

    // Teaching obstacles: a vault duct, then a low slide duct.
    p.vaultBarrier(0, 54.2, 30, 7.2, 1.0, 'x');
    p.slideGate(0, 45.6, 30, 12.5, 'x', 1.1, 0.9);

    p.chevrons(-4, 30, 59.2, 0, -1);
    p.chevrons(4, 30, 51.2, 0, -1);
    p.chevrons(-4, 30, 48.8, 0, -1);
    p.chevrons(0, 30, 42.7, 0, -1);
    p.redEdge(-4.2, 40.1, 4.2, 40.1, 30, 0.3);

    /* ---------------- B · landing + checkpoint ---------------- */
    p.acUnit(-8.6, 29.4, 34.2, 0.25, 1);
    p.acUnit(9.0, 29.4, 25.2, -0.2, 0.85);
    p.roofVent(7.2, 29.4, 33.4, 0.4, 1.3);
    p.pipeRun(-11.2, 35.4, -11.2, 23, 30.1, 0.12);
    p.flag(4.8, 29.4, 23.4, 2.4, 0.4);
    p.chevrons(-3.6, 29.4, 28.2, 0, -1);
    p.chevrons(3.6, 29.4, 25.2, 0, -1);
    p.redEdge(-4.2, 22.1, 4.2, 22.1, 29.4, 0.3);

    /* ---------------- C · first long gap ---------------- */
    p.skylight(-6.2, 28.6, 13.6, 3.2, 2.0);
    p.acUnit(7.4, 28.6, 13.0, Math.PI, 0.8);
    p.roofVent(6.6, 28.6, 7.0, 0.38, 1.6);
    p.antenna(-8.2, 28.6, 6.3, 4.4);
    p.flag(8.3, 28.6, 6.2, 2.4, 0.3);
    p.chevrons(0, 28.6, 14.2, 0, -1);
    p.chevrons(0, 28.6, 8.2, 0, -1);
    p.redEdge(-4.4, 4.1, 4.4, 4.1, 28.6, 0.3);

    /* ---------------- D · precise landing ---------------- */
    p.duct({ x: -7.2, z: -3.2 }, { x: -7.2, z: -12.2 }, 27.6, 0.7, 0.9, true);
    p.acUnit(5.9, 27.6, -11.4, -0.2, 0.8);
    p.roofVent(5.2, 27.6, -4.4, 0.36, 1.2);
    p.flag(-6.8, 27.6, -13.3, 2.6, Math.PI * 0.2);
    p.chevrons(0, 27.6, -6.4, 0, -1);
    p.chevrons(0, 27.6, -11.8, 0, -1);
    p.redEdge(-4.0, -13.9, 4.0, -13.9, 27.6, 0.3);

    /* ---------------- E · checkpoint 3 ---------------- */
    p.rooftopDoor(7.1, 27, -31.2, Math.PI);
    p.acUnit(-7.4, 27, -28.2, 0.3, 0.9);
    p.roofVent(-6.2, 27, -21.6, 0.45, 1.4);
    p.flag(-2.8, 27, -33.0, 2.2, 0.1);
    p.chevrons(-3.2, 27, -27.4, 0, -1);
    p.chevrons(3.2, 27, -30.2, 0, -1);
    p.redEdge(-4.6, -33.9, 4.6, -33.9, 27, 0.3);
    p.sign('ROOFTOP FLOW', 'STAY LIGHT · STAY FAST', -8.8, 31.2, -22.5, Math.PI * 0.55, 6, 2.2);

    /* ---------------- F · slide challenge ---------------- */
    p.slideGate(-1, -44.5, 27, 16, 'x', 1.1, 0.9);
    p.slideGate(-1, -50.5, 27, 12, 'x', 1.08, 0.86);
    p.acUnit(7.6, 27, -47.2, 0.2, 0.8);
    p.roofVent(-8.8, 27, -54.2, 0.46, 1.6);
    p.acUnit(-8.2, 27, -39.8, 0, 0.85);
    p.pipeRun(-10.2, -55.6, 8.2, -55.6, 30.2, 0.18);
    p.chevrons(-1, 27, -40.2, 0, -1);
    p.chevrons(-5.2, 27, -46.4, 0, -1);
    p.chevrons(4.8, 27, -46.2, 0, -1);
    p.chevrons(7.2, 27, -53.2, 0, -1);
    p.redEdge(-6, -55.9, -2, -55.9, 27, 0.3);

    p.sign('SLIDE', 'TWO LOW DUCTS · KEEP YOUR LINE', -10.8, 29.0, -45.5, Math.PI / 2, 5.6, 2.0);
    p.sign('WALL RUN', 'JUMP ALONG THE RED BAND', 8.56, 29.3, -59.5, -Math.PI / 2, 5.8, 2.0);

    /* ---------------- G · landing + checkpoint 4 ---------------- */
    p.acUnit(-6.6, 27, -70.8, 0.1, 0.9);
    p.roofVent(5.8, 27, -84.2, 0.45, 1.5);
    p.flag(-7.6, 27, -84.3, 2.6, Math.PI * 0.1);
    p.rooftopDoor(-6.4, 27, -82.2, Math.PI * 0.5);
    p.chevrons(7.2, 27, -74.4, 0, -1);
    p.chevrons(8.3, 27, -77.0, 0, -1);
    p.redEdge(8.86, -84.2, 8.86, -75.8, 27, 0.3);
    p.sign('TURN LEFT', 'FOLLOW THE RED LINE', -8.8, 30.6, -76.6, Math.PI * 0.5, 5.4, 2.0);

    /* ---------------- H · vault + turn ---------------- */
    p.vaultBarrier(27.5, -78, 26.2, 12, 1.0, 'z');
    p.acUnit(33.4, 26.2, -83.6, Math.PI, 0.85);
    p.roofVent(17.2, 26.2, -85.2, 0.4, 1.3);
    p.roofVent(34.4, 26.2, -71.2, 0.36, 1.1);
    p.flag(20.2, 26.2, -71.5, 2.4, 0.3);
    p.chevrons(18.4, 26.2, -78, 1, 0);
    p.chevrons(23.4, 26.2, -80, 1, 0);
    p.chevrons(32.6, 26.2, -78, 1, 0);
    p.redEdge(37.9, -82.2, 37.9, -73.8, 26.2, 0.3);

    /* ---------------- I · slide + wall run ---------------- */
    p.slideGate(50.5, -70, 25.4, 18, 'z', 1.08, 0.88);
    p.skylight(46.8, 25.4, -83.2, 3.2, 2.2);
    p.acUnit(58.6, 25.4, -82.6, 0, 0.8);
    p.roofVent(48.2, 25.4, -62.6, 0.4, 1.3);
    p.chevrons(45.2, 25.4, -71, 1, 0);
    p.chevrons(48.4, 25.4, -64, 1, 0);
    p.chevrons(57.2, 25.4, -61.4, 1, 0);    p.redEdge(60.9, -68, 60.9, -60.6, 25.4, 0.3);
    p.sign('WALL RUN', 'STAY CLOSE · JUMP OFF', 66, 27.9, -60.04, Math.PI, 6.2, 2.1);

    /* ---------------- J · landing + right turn ---------------- */
    p.rooftopDoor(89.6, 25.4, -82.8, Math.PI);
    p.acUnit(75.2, 25.4, -84.2, 0, 0.85);
    p.roofVent(74.4, 25.4, -63.4, 0.42, 1.3);
    p.flag(89.2, 25.4, -62.0, 2.4, 0.2);
    p.chevrons(82.6, 25.4, -68.2, 0, -1);
    p.chevrons(80.6, 25.4, -76.6, 0, -1);
    p.redEdge(76.2, -87.9, 90.2, -87.9, 25.4, 0.3);
    p.sign('FINAL STRETCH', 'TURN RIGHT · HOLD SHIFT', 78.6, 22.4, -59.2, Math.PI, 5.8, 2.0);

    /* ---------------- K · final checkpoint ---------------- */
    p.acUnit(76.2, 24.6, -105.2, 0.2, 0.8);
    p.roofVent(90.2, 24.6, -96.8, 0.4, 1.4);
    p.flag(90.8, 24.6, -106.2, 2.6, Math.PI * 0.3);
    p.chevrons(83, 24.6, -98.4, 0, -1);
    p.redEdge(74, -107.9, 92, -107.9, 24.6, 0.3);
    p.sign('ENDGAME', 'THE GATE IS AHEAD', 71.8, 28.2, -101.5, Math.PI * 0.5, 5.6, 2.0);

    /* ---------------- L · quick hops ---------------- */
    p.roofVent(71.8, 23.8, -116.6, 0.38, 1.2);
    p.acUnit(88.2, 23.8, -121.2, Math.PI, 0.8);
    p.chevrons(81, 23.8, -118.2, 0, -1);
    p.redEdge(72.4, -123.9, 89.6, -123.9, 23.8, 0.3);

    /* ---------------- M · last roof before finish ---------------- */
    p.acUnit(90.2, 23.0, -136.2, Math.PI, 0.75);
    p.flag(73.8, 23.0, -132.2, 2.2, 0.4);
    p.roofVent(76.4, 23.0, -138.4, 0.36, 1.2);
    p.chevrons(82, 23.0, -134.2, 0, -1);
    p.redEdge(74, -139.9, 92, -139.9, 23.0, 0.3);
    p.chevrons(84, 22.2, -148.2, 0, -1);
    p.chevrons(84, 22.2, -153.2, 0, -1);

    /* ---------------- N · finish roof ---------------- */
    p.flag(68.2, 22.2, -149.0, 2.8, Math.PI * 0.2);
    p.flag(99.4, 22.2, -149.2, 2.8, -Math.PI * 0.2);
    p.acUnit(67.4, 22.2, -170.2, 0, 0.9);
    p.roofVent(97.2, 22.2, -171.2, 0.42, 1.3);
    p.pipeRun(64.2, -168.2, 64.2, -152.2, 23.0, 0.16);
    p.antenna(101.2, 22.2, -174.2, 6.5);
  }

  private buildRouteMarks(): void {
    const p = this.props;
    p.redEdge(-4.2, 39.9, 4.2, 39.9, 30, 0.34);
    p.redEdge(-4.4, 21.9, 4.4, 21.9, 29.4, 0.3);
    p.redEdge(-4, 4.0, 4, 4.0, 28.6, 0.3);
    p.redEdge(-4, -13.9, 4, -13.9, 27.6, 0.3);
    p.redEdge(-4.6, -33.9, 4.6, -33.9, 27, 0.3);

    p.chevrons(0, 30, 57.6, 0, -1);
    p.chevrons(0, 30, 51.8, 0, -1);
    p.chevrons(0, 30, 43.4, 0, -1);
    p.chevrons(0, 29.4, 35.2, 0, -1);
    p.chevrons(0, 29.4, 27.2, 0, -1);
    p.chevrons(0, 28.6, 17.1, 0, -1);
    p.chevrons(0, 28.6, 9.2, 0, -1);
    p.chevrons(0, 27.6, -1.8, 0, -1);
    p.chevrons(0, 27.6, -10.2, 0, -1);
    p.chevrons(0, 27, -21.2, 0, -1);
    p.chevrons(0, 27, -29.2, 0, -1);
    p.chevrons(0, 27, -36.2, 0, -1);
  }

  private buildCheckpoints(): void {
    this.checkpoints.push({
      index: 0,
      position: new THREE.Vector3(0, 30.02, 68),
      yaw: 0,
      label: 'START LINE',
    });
    this.addCheckpoint(1, 0, 29.4, 29.4, 0, 'FIRST CHECKPOINT');
    this.addCheckpoint(2, 0, 27.0, -25.2, 0, 'THE LONG GAPS');
    this.addCheckpoint(3, 7, 27.0, -79.2, -Math.PI / 2, 'AFTER THE WALL');
    this.addCheckpoint(4, 83, 24.6, -101.4, 0, 'FINAL CHECKPOINT');

    // Checkpoints are section-wide across their rooftop. Landing anywhere on
    // the right roof earns the checkpoint, so an off-centre line cannot skip one.
    this.checkpointTriggers[1] = { minX: -11, maxX: 11, minZ: 23, maxZ: 35 };
    this.checkpointTriggers[2] = { minX: -8, maxX: 8, minZ: -33, maxZ: -21 };
    this.checkpointTriggers[3] = { minX: -8, maxX: 9, minZ: -85, maxZ: -70 };
    this.checkpointTriggers[4] = { minX: 73, maxX: 93, minZ: -107, maxZ: -95 };
    this.props.setCheckpointActive(-1);
  }

  private addCheckpoint(
    index: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    label: string,
  ): void {
    this.checkpoints.push({
      index,
      position: new THREE.Vector3(x, y + 0.02, z),
      yaw,
      label,
    });
    this.checkpointPads.push({ x, z });
    this.props.checkpoint(x, y, z, index + 1);
  }

  private buildSectionsAndHints(): void {
    this.sections.push(
      {
        index: 1,
        title: 'FIRST STEPS',
        kicker: 'FIND YOUR FEET',
        minX: -15,
        maxX: 15,
        minZ: 40,
        maxZ: 72,
      },
      {
        index: 2,
        title: 'ROOFTOP JUMPS',
        kicker: 'KEEP THE FLOW',
        minX: -12,
        maxX: 12,
        minZ: 22,
        maxZ: 36.5,
      },
      {
        index: 3,
        title: 'DUCK & FLOW',
        kicker: 'SLIDE THE VENTS',
        minX: -11,
        maxX: 9,
        minZ: -56,
        maxZ: -38,
      },
      {
        index: 4,
        title: 'WALL RUN',
        kicker: 'DEFY GRAVITY',
        minX: -9,
        maxX: 9,
        minZ: -56,
        maxZ: -49,
      },
      {
        index: 5,
        title: 'THE COMBINATION',
        kicker: 'VAULT · SLIDE · RUN',
        minX: -9,
        maxX: 9,
        minZ: -86,
        maxZ: -66,
      },
      {
        index: 6,
        title: 'FINAL SPRINT',
        kicker: 'EYES ON THE GATE',
        minX: 72,
        maxX: 94,
        minZ: -108,
        maxZ: -94,
      },
    );

    this.hints.push(
      {
        id: 'start-run',
        minX: -6,
        maxX: 6,
        minZ: 55,
        maxZ: 72,
        text: 'HOLD <span class="accent">SHIFT</span> TO SPRINT · <span class="accent">SPACE</span> TO JUMP',
        once: true,
      },
      {
        id: 'start-vault',
        minX: -6,
        maxX: 6,
        minZ: 50,
        maxZ: 56.5,
        text: '<span class="accent">E</span> — VAULT THE RED VENT',
        once: true,
      },
      {
        id: 'start-slide',
        minX: -8,
        maxX: 8,
        minZ: 42,
        maxZ: 48.6,
        text: '<span class="accent">CTRL</span> — SLIDE UNDER THE LOW DUCT',
        once: true,
      },
      {
        id: 'jumps',
        minX: -12,
        maxX: 12,
        minZ: 20,
        maxZ: 37,
        text: 'SPRINT THE GAPS — SPEED IS DISTANCE',
        once: true,
      },
      {
        id: 'slide-f',
        minX: -11,
        maxX: 9,
        minZ: -45,
        maxZ: -38,
        text: 'STAY LOW — TWO SLIDES IN A ROW',
        once: true,
      },
      {
        id: 'wall-f',
        minX: -9,
        maxX: 9,
        minZ: -56,
        maxZ: -49,
        text: 'STAY RIGHT — WALL RUN THE RED BAND',
        once: true,
      },
      {
        id: 'turn-g',
        minX: -9,
        maxX: 9,
        minZ: -86,
        maxZ: -66,
        text: 'TURN LEFT — FOLLOW THE RED LINE',
        once: true,
      },
      {
        id: 'vault-h',
        minX: 20,
        maxX: 32,
        minZ: -88,
        maxZ: -68,
        text: '<span class="accent">E</span> — VAULT THE RED VENT',
        once: true,
      },
      {
        id: 'slide-i',
        minX: 47,
        maxX: 58,
        minZ: -88,
        maxZ: -60,
        text: 'SLIDE UNDER — THEN HIT THE WALL',
        once: true,
      },
      {
        id: 'wall-i',
        minX: 56,
        maxX: 61,
        minZ: -70,
        maxZ: -60,
        text: 'WALL RUN — STAY CLOSE TO THE BAND, JUMP OFF',
        once: true,
      },
      {
        id: 'turn-j',
        minX: 70,
        maxX: 94,
        minZ: -88,
        maxZ: -60,
        text: 'TURN RIGHT — FINAL STRETCH',
        once: true,
      },
      {
        id: 'final',
        minX: 72,
        maxX: 94,
        minZ: -108,
        maxZ: -94,
        text: 'ALL OUT — THE GATE IS 60M AHEAD',
        once: true,
      },
    );
  }

  private buildStartGate(): void {
    const p = this.props;
    const z = 59.2;
    const y = 30;
    p.flag(-7.4, y, z + 2.4, 2.8, 0.3);
    p.flag(7.4, y, z + 2.4, 2.7, -0.3);

    // Two red columns and a beam carrying the start banner.
    for (const x of [-5.6, 5.6]) {
      this.world.addBox(x, y, z, 0.45, 4.5, 0.45, 'start-gate', false);
      const column = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 4.5, 0.45),
        this.materials.red,
      );
      column.position.set(x, y + 2.25, z);
      column.castShadow = true;
      column.receiveShadow = true;
      this.scene.add(column);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.45, 0.55), this.materials.redDark);
    beam.position.set(0, y + 4.5, z);
    beam.castShadow = true;
    this.scene.add(beam);

    p.banner('ROOFTOP FLOW', 'RUN 01 · FIND YOUR LINE', 0, y + 3.9, z + 0.01, 0, 9.6, 1.35);

    // Backwards-facing shadow layer gives the banner physical depth.
    const backing = new THREE.Mesh(new THREE.BoxGeometry(9.9, 1.55, 0.16), this.materials.concreteDark);
    backing.position.set(0, y + 3.9, z - 0.1);
    backing.castShadow = true;
    this.scene.add(backing);

    p.startMark(0, y, 62.2);
  }

  private buildFinish(): void {
    const p = this.props;
    const z = -162;
    const y = 22.2;
    p.finishMark(84, y, -159.4);

    for (const x of [70.4, 97.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(1.0, 7.4, 1.0), this.materials.red);
      post.position.set(x, y + 3.7, z);
      post.castShadow = true;
      post.receiveShadow = true;
      this.scene.add(post);
      this.world.addBox(x, y, z, 1.0, 7.4, 1.0, 'finish-post', true);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.3, 2.0), this.materials.concreteDark);
      foot.position.set(x, y + 0.15, z);
      foot.receiveShadow = true;
      this.scene.add(foot);
    }

    const beam = new THREE.Mesh(new THREE.BoxGeometry(28.2, 1.0, 1.2), this.materials.red);
    beam.position.set(84, y + 7.2, z);
    beam.castShadow = true;
    this.scene.add(beam);

    p.banner('FINISH', 'CROSS THE LINE · STOP THE CLOCK', 84, y + 6.0, z + 0.02, 0, 16.5, 2.1);
    p.banner('ROOFTOP FLOW', 'YOU FOUND YOUR LINE', 84, y + 6.0, z - 0.14, Math.PI, 16.5, 2.1);

    p.redEdge(66, z, 102, z, y, 0.7);

    // Final beacon columns make the finish visible from the previous roofs.
    for (const x of [66.2, 101.8]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.2, 0.7), this.materials.redGlass);
      tower.position.set(x, y + 1.6, z - 1.6);
      this.scene.add(tower);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Runtime                                                          */
  /* ---------------------------------------------------------------- */

  update(dt: number, time: number): void {
    this.props.update(time, dt);
    this.city.update(dt);
  }

  activateCheckpoint(index: number): void {
    this.props.setCheckpointActive(index - 1);
  }

  resetCheckpoints(): void {
    this.props.setCheckpointActive(-1);
  }

  isInFinish(position: THREE.Vector3): boolean {
    return (
      position.x > this.finish.min.x &&
      position.x < this.finish.max.x &&
      position.z > this.finish.min.z &&
      position.z < this.finish.max.z &&
      position.y > this.finish.min.y - 0.5 &&
      position.y < this.finish.max.y
    );
  }

  isInCheckpoint(index: number, position: THREE.Vector3): boolean {
    const cp = this.checkpoints[index];
    if (!cp) return false;
    const trigger = this.checkpointTriggers[index];
    if (trigger) {
      return (
        position.x > trigger.minX &&
        position.x < trigger.maxX &&
        position.z > trigger.minZ &&
        position.z < trigger.maxZ &&
        Math.abs(position.y - cp.position.y) < 2.4
      );
    }
    const pad = this.checkpointPads[index - 1];
    if (!pad) return false;
    return (
      Math.abs(position.x - pad.x) < 3.0 &&
      Math.abs(position.z - pad.z) < 3.0 &&
      Math.abs(position.y - cp.position.y) < 2.4
    );
  }

  checkpointAt(position: THREE.Vector3): number {
    for (let i = 1; i < this.checkpoints.length; i++) {
      if (this.isInCheckpoint(i, position)) return i;
    }
    return -1;
  }

  sectionAt(position: THREE.Vector3): SectionDef | null {
    for (const section of this.sections) {
      if (
        position.x > section.minX &&
        position.x < section.maxX &&
        position.z > section.minZ &&
        position.z < section.maxZ
      ) {
        return section;
      }
    }
    return null;
  }

  hintAt(position: THREE.Vector3): TriggerZone | null {
    for (const hint of this.hints) {
      if (
        position.x > hint.minX &&
        position.x < hint.maxX &&
        position.z > hint.minZ &&
        position.z < hint.maxZ
      ) {
        return hint;
      }
    }
    return null;
  }
}
