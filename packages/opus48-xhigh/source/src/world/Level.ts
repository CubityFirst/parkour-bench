import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
  DoubleSide,
  AdditiveBlending,
  Scene,
} from 'three';
import { CollisionWorld } from './CollisionWorld';
import { Checkpoints } from './Checkpoints';
import {
  LEVEL,
  PlatformDef,
  SurfaceColor,
  RailEdge,
  FlagDef,
  ChevronDef,
  PipeDef,
  HintDef,
} from './LevelData';

const PLATFORM_THICKNESS = 7;

interface FlagAnim {
  cloth: Mesh;
  phase: number;
}
interface CpMarker {
  column: Mesh;
  ring: Mesh;
  activated: boolean;
}

/**
 * Level - turns LevelData into concrete Three.js meshes and physics colliders,
 * builds the runner-vision red accents, the checkpoint markers and the finish
 * gate, and handles finish-line detection plus small ambient animation.
 */
export class Level {
  readonly group = new Group();
  readonly checkpoints: Checkpoints;
  readonly hints: HintDef[] = LEVEL.hints;

  finished = false;
  onFinish: (() => void) | null = null;

  private readonly world: CollisionWorld;
  private time = 0;
  private flags: FlagAnim[] = [];
  private cpMarkers: CpMarker[] = [];
  private finishGlow: Mesh[] = [];

  // shared materials
  private mWhite = new MeshStandardMaterial({ color: 0xf5f8fc, roughness: 0.82, metalness: 0.0 });
  private mWhite2 = new MeshStandardMaterial({ color: 0xe9eef5, roughness: 0.88, metalness: 0.0 });
  private mGray = new MeshStandardMaterial({ color: 0xb4bac4, roughness: 0.88, metalness: 0.0 });
  private mDark = new MeshStandardMaterial({ color: 0x23272e, roughness: 0.55, metalness: 0.1 });
  private mRed = new MeshStandardMaterial({ color: 0xe5342b, roughness: 0.46, metalness: 0.0, emissive: 0x1a0402, emissiveIntensity: 1 });
  private mRedGlow = new MeshStandardMaterial({ color: 0xff3b30, roughness: 0.4, emissive: 0xe5342b, emissiveIntensity: 0.9 });
  private mGlass = new MeshStandardMaterial({ color: 0x9cc3e6, roughness: 0.12, metalness: 0.25 });
  private mPole = new MeshStandardMaterial({ color: 0x8a9099, roughness: 0.4, metalness: 0.6 });

  constructor(scene: Scene, world: CollisionWorld) {
    this.world = world;
    this.checkpoints = new Checkpoints(LEVEL.checkpoints);
    this.build();
    scene.add(this.group);
  }

  private matForColor(c: SurfaceColor): MeshStandardMaterial {
    switch (c) {
      case 'red':
        return this.mRed;
      case 'gray':
        return this.mGray;
      case 'dark':
        return this.mDark;
      case 'glass':
        return this.mGlass;
      default:
        return this.mWhite;
    }
  }

  /** Create a box mesh + matching collider. */
  private box(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: MeshStandardMaterial,
    opts: { collide?: boolean; cast?: boolean; receive?: boolean; wallRun?: boolean; vault?: boolean; noMantle?: boolean } = {},
  ): Mesh {
    const mesh = new Mesh(new BoxGeometry(sx, sy, sz), mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = opts.cast ?? true;
    mesh.receiveShadow = opts.receive ?? true;
    this.group.add(mesh);
    if (opts.collide ?? true) {
      this.world.addBox(new Vector3(cx, cy, cz), new Vector3(sx, sy, sz), {
        wallRun: opts.wallRun,
        vault: opts.vault,
        noMantle: opts.noMantle,
      });
    }
    return mesh;
  }

  private build() {
    this.buildPlatforms();
    this.buildVaults();
    this.buildDucts();
    this.buildWalls();
    this.buildObstacles();
    this.buildPipes();
    this.buildFlags();
    this.buildChevrons();
    this.buildCheckpointMarkers();
    this.buildFinish();
  }

  private buildPlatforms() {
    for (const p of LEVEL.platforms) {
      const cy = p.top - PLATFORM_THICKNESS / 2;
      // alternate two subtle whites for depth; floors don't cast shadows (perf)
      const mat = Math.abs(p.z) % 2 < 1 ? this.mWhite : this.mWhite2;
      this.box(p.x, cy, p.z, p.sx, PLATFORM_THICKNESS, p.sz, mat, { cast: false, receive: true, noMantle: false });
      // a thin darker trim line at the roof edge for definition
      if (p.rails) for (const e of p.rails) this.buildRail(p, e);
    }
  }

  private buildRail(p: PlatformDef, edge: RailEdge) {
    const railH = 0.95;
    const t = 0.12;
    const inset = 0.15;
    const cy = p.top + railH / 2;
    let cx = p.x;
    let cz = p.z;
    let sx = p.sx - inset * 2;
    let sz = t;
    if (edge === 'e') {
      cx = p.x + p.sx / 2 - inset;
      sx = t;
      sz = p.sz - inset * 2;
    } else if (edge === 'w') {
      cx = p.x - p.sx / 2 + inset;
      sx = t;
      sz = p.sz - inset * 2;
    } else if (edge === 'n') {
      cz = p.z + p.sz / 2 - inset;
      sx = p.sx - inset * 2;
      sz = t;
    } else if (edge === 's') {
      cz = p.z - p.sz / 2 + inset;
      sx = p.sx - inset * 2;
      sz = t;
    }
    // white rail body
    this.box(cx, cy, cz, sx, railH, sz, this.mWhite, { cast: false });
    // red cap line on top (runner vision) - no collider
    this.box(cx, p.top + railH, cz, sx + 0.02, 0.06, sz + 0.02, this.mRed, { collide: false, cast: false });
  }

  private buildVaults() {
    for (const v of LEVEL.vaults) {
      const sy = v.top; // sits on the roof (top at v.top above the platform surface)
      // Assume platform surface is near y where it sits; build box from surface up to top.
      // v.top is height of the obstacle above the platform it rests on.
      const baseY = this.platformTopAt(v.x, v.z);
      const cy = baseY + v.top / 2;
      this.box(v.x, cy, v.z, v.sx, v.top, v.sz, this.mRed, { vault: true, cast: true });
      void sy;
    }
  }

  private buildDucts() {
    for (const d of LEVEL.ducts) {
      const cy = (d.bottom + d.top) / 2;
      const base = this.platformTopAt(d.x, d.z);
      // ducts are specified relative to world unless on a raised platform;
      // LevelData already encodes absolute bottom/top, so use directly.
      this.box(d.x, cy, d.z, d.sx, d.top - d.bottom, d.sz, this.mRed, { cast: true, noMantle: true });
      // support legs (thin, at the far edges, out of the slide lane)
      const legTop = d.bottom;
      const legH = Math.max(0.1, legTop - base);
      if (legH > 0.15) {
        const lx = d.sx / 2 - 0.3;
        this.box(d.x - lx, base + legH / 2, d.z, 0.16, legH, 0.16, this.mRedGlow, { collide: false, cast: false });
        this.box(d.x + lx, base + legH / 2, d.z, 0.16, legH, 0.16, this.mRedGlow, { collide: false, cast: false });
      }
    }
  }

  private buildWalls() {
    for (const w of LEVEL.walls) {
      const cy = w.base + w.height / 2;
      this.box(w.x, cy, w.z, w.sx, w.height, w.sz, this.mRed, { wallRun: true, cast: true });
      // a bright accent stripe down the running face
      const faceSign = w.x > 0 ? -1 : 1; // face toward the course centre
      this.box(
        w.x + (faceSign * w.sx) / 2 - faceSign * 0.04,
        cy,
        w.z,
        0.06,
        w.height * 0.9,
        0.5,
        this.mRedGlow,
        { collide: false, cast: false },
      );
    }
  }

  private buildObstacles() {
    for (const o of LEVEL.obstacles) {
      const base = this.platformTopAt(o.x, o.z);
      const cy = base + o.top / 2;
      this.box(o.x, cy, o.z, o.sx, o.top, o.sz, this.matForColor(o.color), { cast: true });
    }
  }

  private buildPipes() {
    for (const p of LEVEL.pipes as PipeDef[]) {
      const geo = new CylinderGeometry(p.radius, p.radius, p.len, 12);
      const mesh = new Mesh(geo, this.mRed);
      mesh.position.set(p.x, p.y, p.z);
      if (p.axis === 'x') mesh.rotation.z = Math.PI / 2;
      else if (p.axis === 'z') mesh.rotation.x = Math.PI / 2;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
  }

  private buildFlags() {
    for (const f of LEVEL.flags as FlagDef[]) {
      const g = new Group();
      const pole = new Mesh(new CylinderGeometry(0.04, 0.04, f.height, 8), this.mPole);
      pole.position.set(f.x, f.baseY + f.height / 2, f.z);
      pole.castShadow = true;
      g.add(pole);

      const cloth = new Mesh(new BoxGeometry(0.55, 0.36, 0.03), this.mRedGlow);
      // pivot the cloth at the pole: offset group so rotation waves it
      const pivot = new Group();
      pivot.position.set(f.x, f.baseY + f.height - 0.25, f.z);
      cloth.position.set(0.28, 0, 0);
      pivot.add(cloth);
      g.add(pivot);

      this.group.add(g);
      this.flags.push({ cloth: pivot as unknown as Mesh, phase: Math.random() * Math.PI * 2 });
    }
  }

  private buildChevrons() {
    for (const c of LEVEL.chevrons as ChevronDef[]) {
      const g = new Group();
      const armGeo = new BoxGeometry(1.5, 0.06, 0.34);
      const a = new Mesh(armGeo, this.mRedGlow);
      const b = new Mesh(armGeo, this.mRedGlow);
      a.position.set(-0.52, 0, 0.0);
      a.rotation.y = -0.6;
      b.position.set(0.52, 0, 0.0);
      b.rotation.y = 0.6;
      g.add(a, b);
      g.position.set(c.x, c.y, c.z);
      g.rotation.y = c.rot;
      this.group.add(g);
    }
  }

  private buildCheckpointMarkers() {
    // Skip index 0 (the start); mark the mid-level checkpoints.
    for (let i = 1; i < LEVEL.checkpoints.length; i++) {
      const cp = LEVEL.checkpoints[i];
      const ringGeo = new TorusGeometry(2.0, 0.09, 8, 36);
      const ringMat = new MeshStandardMaterial({ color: 0xff3b30, emissive: 0xe5342b, emissiveIntensity: 1.2, roughness: 0.5 });
      const ring = new Mesh(ringGeo, ringMat);
      ring.position.set(cp.x, cp.y + 0.06, cp.z);
      ring.rotation.x = -Math.PI / 2;
      this.group.add(ring);

      const colMat = new MeshStandardMaterial({
        color: 0xff4d42,
        emissive: 0xe5342b,
        emissiveIntensity: 1.0,
        transparent: true,
        opacity: 0.12,
        side: DoubleSide,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      const col = new Mesh(new CylinderGeometry(1.9, 1.9, 7, 20, 1, true), colMat);
      col.position.set(cp.x, cp.y + 3.5, cp.z);
      this.group.add(col);

      this.cpMarkers.push({ column: col, ring, activated: false });
    }
  }

  private buildFinish() {
    const f = LEVEL.finish;
    const base = this.platformTopAt(f.x, f.z);
    const postH = 5.2;
    const half = f.width / 2;

    // two solid red posts (collidable), opening in the middle
    for (const sx of [-1, 1]) {
      this.box(f.x + sx * half, base + postH / 2, f.z, 0.7, postH, 0.7, this.mRedGlow, { cast: true });
    }
    // top beam
    this.box(f.x, base + postH, f.z, f.width + 0.7, 0.7, 0.7, this.mRedGlow, { collide: false, cast: true });

    // glowing finish curtain (translucent red plane across the opening)
    const curtainMat = new MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xe5342b,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.22,
      side: DoubleSide,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const curtain = new Mesh(new BoxGeometry(f.width - 0.6, postH - 0.2, 0.08), curtainMat);
    curtain.position.set(f.x, base + postH / 2, f.z);
    this.group.add(curtain);
    this.finishGlow.push(curtain);

    // red finish stripe on the roof
    this.box(f.x, base + 0.03, f.z, f.width, 0.06, 1.4, this.mRedGlow, { collide: false, cast: false });

    // checkerboard-ish accent blocks on the stripe
    for (let i = -3; i <= 3; i++) {
      if (i % 2 === 0) continue;
      this.box(f.x + i * 2.2, base + 0.05, f.z, 1.1, 0.08, 1.4, this.mDark, { collide: false, cast: false });
    }
  }

  /** Find the top surface Y of the platform under (x,z); defaults to 0. */
  private platformTopAt(x: number, z: number): number {
    let top = 0;
    let found = false;
    for (const p of LEVEL.platforms) {
      if (x >= p.x - p.sx / 2 && x <= p.x + p.sx / 2 && z >= p.z - p.sz / 2 && z <= p.z + p.sz / 2) {
        if (!found || p.top > top) {
          top = p.top;
          found = true;
        }
      }
    }
    return top;
  }

  /** Returns the hint text for the zone the player is in, or null. */
  getActiveHint(pos: Vector3): string | null {
    for (const h of this.hints) {
      const dx = pos.x - h.x;
      const dz = pos.z - h.z;
      if (dx * dx + dz * dz < h.radius * h.radius) return h.text;
    }
    return null;
  }

  markCheckpointActivated(index: number) {
    const m = this.cpMarkers[index - 1];
    if (!m || m.activated) return;
    m.activated = true;
    // calm it down once passed
    (m.ring.material as MeshStandardMaterial).color.set(0xffffff);
    (m.ring.material as MeshStandardMaterial).emissive.set(0xffffff);
    (m.column.material as MeshStandardMaterial).opacity = 0.05;
  }

  update(dt: number, playerPos: Vector3) {
    this.time += dt;

    // waving flags
    for (const f of this.flags) {
      f.cloth.rotation.y = Math.sin(this.time * 4 + f.phase) * 0.35;
      f.cloth.rotation.z = Math.sin(this.time * 3 + f.phase) * 0.08;
    }

    // pulsing checkpoint columns
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.5);
    for (const m of this.cpMarkers) {
      if (m.activated) continue;
      (m.column.material as MeshStandardMaterial).opacity = 0.08 + pulse * 0.1;
    }

    // pulsing finish glow
    for (const g of this.finishGlow) {
      (g.material as MeshStandardMaterial).emissiveIntensity = 1.1 + pulse * 0.7;
    }

    // finish detection
    if (!this.finished) {
      const f = LEVEL.finish;
      const base = this.platformTopAt(f.x, f.z);
      if (
        playerPos.z <= f.z + 0.4 &&
        playerPos.z >= f.z - 2.5 &&
        Math.abs(playerPos.x - f.x) < f.width / 2 &&
        Math.abs(playerPos.y - base) < 3.5
      ) {
        this.finished = true;
        this.onFinish?.();
      }
    }
  }

  reset() {
    this.finished = false;
    this.checkpoints.reset();
    for (const m of this.cpMarkers) {
      m.activated = false;
      (m.ring.material as MeshStandardMaterial).color.set(0xff3b30);
      (m.ring.material as MeshStandardMaterial).emissive.set(0xe5342b);
    }
  }
}
