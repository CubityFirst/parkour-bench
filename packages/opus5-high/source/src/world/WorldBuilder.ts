/**
 * WorldBuilder — the kit of parts the level is assembled from.
 *
 * Every helper does two things: it adds a mesh (sharing geometry and material
 * instances) and, when the part is physical, registers an axis-aligned box in
 * the collision world. Keeping both in one call means the thing you see and
 * the thing you collide with can never drift apart.
 */

import * as THREE from 'three';
import { CollisionWorld, SOLID, WALLRUN, VAULT, NOMANTLE } from './CollisionWorld';
import { getMaterial, getRoutePaint, getArrowMaterial, MatKind } from './Materials';
import { makeRng } from '../core/Util';

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

export type Edge = 'n' | 's' | 'e' | 'w';
export type EdgeStyle = 'wall' | 'lip' | 'open';

export interface BuildingSpec {
  x0: number; x1: number;
  z0: number; z1: number;
  top: number;
  bottom?: number;
  skin?: 'facade' | 'glass' | 'white';
  /** Edge treatment; defaults to a full parapet on every side. */
  edges?: Partial<Record<Edge, EdgeStyle>>;
  /** Mark the vertical faces as wall-runnable. */
  wallrun?: boolean;
  /** Skip the concrete roof cap (for pure walls / towers). */
  noRoof?: boolean;
}

export class WorldBuilder {
  readonly group = new THREE.Group();
  private rng = makeRng(20261211);

  constructor(public collision: CollisionWorld) {
    this.group.name = 'level';
  }

  // ------------------------------------------------------------------ basics

  /** Scaled unit box with a shared material. */
  mesh(
    kind: MatKind,
    cx: number, cy: number, cz: number,
    w: number, h: number, d: number,
    tile = 4,
  ): THREE.Mesh {
    const m = new THREE.Mesh(UNIT_BOX, getMaterial(kind, Math.max(w, d) / tile, Math.max(h, d) / tile));
    m.position.set(cx, cy, cz);
    m.scale.set(w, h, d);
    m.castShadow = true;
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  /** Visible + collidable box, sized from its centre. */
  solid(
    kind: MatKind,
    cx: number, cy: number, cz: number,
    w: number, h: number, d: number,
    flags = SOLID,
    tile = 4,
  ): THREE.Mesh {
    const m = this.mesh(kind, cx, cy, cz, w, h, d, tile);
    this.collision.add(cx, cy, cz, w, h, d, flags);
    return m;
  }

  /** Decorative only — no collision (pipes, paint, signs). */
  decor(
    kind: MatKind,
    cx: number, cy: number, cz: number,
    w: number, h: number, d: number,
    tile = 2,
  ): THREE.Mesh {
    return this.mesh(kind, cx, cy, cz, w, h, d, tile);
  }

  cylinder(kind: MatKind, cx: number, cy: number, cz: number, r: number, h: number): THREE.Mesh {
    const m = new THREE.Mesh(CYL, getMaterial(kind, 1, 1));
    m.position.set(cx, cy, cz);
    m.scale.set(r * 2, h, r * 2);
    m.castShadow = true;
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  // --------------------------------------------------------------- buildings

  building(spec: BuildingSpec): void {
    const { x0, x1, z0, z1, top } = spec;
    const bottom = spec.bottom ?? top - 90;
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const skin = spec.skin ?? 'facade';

    const roofThickness = spec.noRoof ? 0 : 0.5;
    const bodyTop = top - roofThickness;
    const bodyH = bodyTop - bottom;

    // facade
    const body = new THREE.Mesh(
      UNIT_BOX,
      getMaterial(skin === 'white' ? 'white' : skin, Math.max(w, d) / 11, bodyH / 11),
    );
    body.position.set(cx, (bottom + bodyTop) / 2, cz);
    body.scale.set(w, bodyH, d);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    // concrete roof cap
    if (!spec.noRoof) {
      const cap = this.mesh('roof', cx, top - roofThickness / 2, cz, w + 0.12, roofThickness, d + 0.12, 5);
      cap.receiveShadow = true;
    }

    const flags = SOLID | (spec.wallrun ? WALLRUN : 0);
    this.collision.addBounds(x0, bottom, z0, x1, top, z1, flags);

    // edges
    const edges = spec.edges ?? {};
    this.edge(x0, x1, z0, z1, top, 'n', edges.n ?? 'wall');
    this.edge(x0, x1, z0, z1, top, 's', edges.s ?? 'wall');
    this.edge(x0, x1, z0, z1, top, 'e', edges.e ?? 'wall');
    this.edge(x0, x1, z0, z1, top, 'w', edges.w ?? 'wall');
  }

  private edge(
    x0: number, x1: number, z0: number, z1: number, top: number,
    side: Edge, style: EdgeStyle,
  ): void {
    if (style === 'open') return;
    const h = style === 'wall' ? 0.98 : 0.3;
    const t = 0.34;
    const flags = SOLID | NOMANTLE;
    if (side === 'n' || side === 's') {
      const z = side === 'n' ? z1 - t / 2 : z0 + t / 2;
      this.solid('white', (x0 + x1) / 2, top + h / 2, z, x1 - x0, h, t, flags, 3);
      if (style === 'wall') {
        this.decor('metal', (x0 + x1) / 2, top + h + 0.03, z, x1 - x0, 0.08, t + 0.08, 3);
      }
    } else {
      const x = side === 'e' ? x1 - t / 2 : x0 + t / 2;
      this.solid('white', x, top + h / 2, (z0 + z1) / 2, t, h, z1 - z0, flags, 3);
      if (style === 'wall') {
        this.decor('metal', x, top + h + 0.03, (z0 + z1) / 2, t + 0.08, 0.08, z1 - z0, 3);
      }
    }
  }

  // ------------------------------------------------------------------- props

  /** Rooftop air-conditioning box — grey, chunky, solid. */
  acUnit(x: number, y: number, z: number, scale = 1): void {
    const w = 2.2 * scale;
    const h = 1.15 * scale;
    const d = 1.6 * scale;
    this.solid('metal', x, y + h / 2, z, w, h, d, SOLID, 2);
    this.decor('dark', x, y + h + 0.06, z, w * 0.75, 0.12, d * 0.75, 1);
    for (const s of [-1, 1]) {
      this.decor('dark', x + s * w * 0.3, y + h + 0.26, z, w * 0.3, 0.42, d * 0.55, 1);
    }
  }

  /** Low vent block: cross with it at speed and you vault it automatically. */
  vaultBlock(x: number, y: number, z: number, w: number, h: number, d: number, red = true): void {
    this.solid(red ? 'red' : 'metal', x, y + h / 2, z, w, h, d, SOLID | VAULT, 1.6);
    this.decor('dark', x, y + h + 0.045, z, w * 0.94, 0.07, d * 0.94, 1.5);
  }

  /**
   * Overhead duct you must slide under. Legs are placed outside the running
   * lane so the lane itself is completely clear.
   */
  slideGate(x: number, y: number, z: number, span: number, clearance = 1.16, red = true): void {
    const thickness = 0.72;
    const legW = 0.42;
    this.solid(red ? 'red' : 'metal', x, y + clearance + thickness / 2, z, 1.9, thickness, span, SOLID, 1.6);
    for (const s of [-1, 1]) {
      const lz = z + s * (span / 2 + legW / 2);
      this.solid('metal', x, y + (clearance + thickness) / 2, lz, 1.2, clearance + thickness, legW, SOLID, 1.5);
    }
    // ribs for readability
    for (let i = -1; i <= 1; i++) {
      this.decor('dark', x, y + clearance + thickness + 0.04, z + (i * span) / 3.2, 1.6, 0.08, 0.16, 1);
    }
  }

  /** Rooftop access hut with the signature red door. */
  hut(x: number, y: number, z: number, yaw = 0): void {
    const w = 3.4;
    const h = 2.6;
    const d = 2.6;
    this.solid('white', x, y + h / 2, z, w, h, d, SOLID, 3);
    this.decor('dark', x, y + h + 0.1, z, w + 0.3, 0.2, d + 0.3, 2);
    const dz = Math.cos(yaw) * (d / 2 + 0.03);
    const dx = Math.sin(yaw) * (w / 2 + 0.03);
    const door = this.decor('red', x + dx, y + 1.05, z + dz, Math.abs(Math.cos(yaw)) * 1.1 + 0.06, 2.1, Math.abs(Math.sin(yaw)) * 1.1 + 0.06, 1);
    door.castShadow = false;
  }

  /** Red pipe run along a roof — pure runner-vision decoration. */
  pipeRun(x0: number, z0: number, x1: number, z1: number, y: number, radius = 0.17): void {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const m = new THREE.Mesh(CYL, getMaterial('red', 1, 1));
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    m.scale.set(radius * 2, len, radius * 2);
    m.rotation.z = Math.PI / 2;
    m.rotation.y = -Math.atan2(dz, dx) + Math.PI / 2;
    // rotate the cylinder (Y-up) to lie along the run
    m.rotation.set(0, 0, 0);
    const dir = new THREE.Vector3(dx, 0, dz).normalize();
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    m.castShadow = true;
    this.group.add(m);
    for (const t of [0.12, 0.5, 0.88]) {
      this.decor('metal', x0 + dx * t, y - radius - 0.16, z0 + dz * t, 0.3, 0.32, 0.3, 1);
    }
  }

  /** Thin railing: readable edge marker you can still mantle back over. */
  railing(x0: number, z0: number, x1: number, z1: number, y: number, red = true, h = 0.95): void {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const horizontal = Math.abs(dx) > Math.abs(dz);
    const w = horizontal ? len : 0.1;
    const d = horizontal ? 0.1 : len;
    const kind: MatKind = red ? 'red' : 'metal';
    this.collision.add(cx, y + h / 2, cz, horizontal ? len : 0.22, h, horizontal ? 0.22 : len, SOLID | NOMANTLE);
    this.decor(kind, cx, y + h, cz, w, 0.1, d, 1);
    this.decor(kind, cx, y + h * 0.56, cz, w, 0.07, d, 1);
    const posts = Math.max(2, Math.round(len / 2.4));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      this.decor(kind, x0 + dx * t, y + h / 2, z0 + dz * t, 0.1, h, 0.1, 1);
    }
  }

  /** Red chevrons painted on the roof pointing the way. */
  arrow(x: number, y: number, z: number, yaw: number, size = 2.4): void {
    const m = new THREE.Mesh(UNIT_PLANE, getArrowMaterial());
    m.position.set(x, y + 0.03, z);
    m.rotation.set(-Math.PI / 2, 0, yaw);
    m.scale.set(size, size * 2, 1);
    m.receiveShadow = false;
    this.group.add(m);
  }

  /** Flat red paint on a wall face, marking a wall-run surface. */
  wallPaint(
    x: number, y: number, z: number,
    width: number, height: number,
    axis: 'x' | 'z', facing: 1 | -1,
  ): void {
    const m = new THREE.Mesh(UNIT_PLANE, getMaterial('red', width / 3, height / 3));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    if (axis === 'z') {
      m.rotation.y = facing > 0 ? 0 : Math.PI;
    } else {
      m.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    m.scale.set(width, height, 1);
    this.group.add(m);
  }

  /**
   * Red marker wedge (see the reference shot). It sits beside the running
   * lane as a landmark that says "the edge is here" — deliberately not in the
   * lane itself, where launching the player into the air a metre before a
   * jump would wreck their timing.
   */
  rampMarker(x: number, y: number, z: number, yaw: number, w = 3.2, len = 3.4, h = 0.45): void {
    const shape = new THREE.Shape();
    shape.moveTo(-len / 2, 0);
    shape.lineTo(len / 2, 0);
    shape.lineTo(len / 2, h);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.translate(0, 0, -w / 2);
    const m = new THREE.Mesh(geo, getMaterial('red', 1, 1));
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    m.castShadow = true;
    m.receiveShadow = true;
    this.group.add(m);
  }

  /** Antenna mast with guy wires — pure skyline dressing. */
  antenna(x: number, y: number, z: number, h = 7): void {
    this.cylinder('red', x, y + h / 2, z, 0.14, h);
    for (let i = 1; i <= 3; i++) {
      this.decor('red', x, y + (h * i) / 4, z, 0.9, 0.1, 0.9, 1);
    }
    this.decor('metal', x, y + 0.2, z, 1.3, 0.4, 1.3, 1);
  }

  /** Small red pennant on a pole — the reference shot is full of these. */
  flag(x: number, y: number, z: number, yaw = 0): void {
    this.decor('metal', x, y + 1.1, z, 0.08, 2.2, 0.08, 1);
    const m = new THREE.Mesh(UNIT_PLANE, getRoutePaint());
    m.position.set(x + Math.cos(yaw) * 0.52, y + 1.75, z + Math.sin(yaw) * 0.52);
    m.rotation.y = -yaw + Math.PI / 2;
    m.scale.set(1.0, 0.62, 1);
    this.group.add(m);
  }

  /** Dark steel walkway grating laid onto a roof (reference image detail). */
  grate(x: number, y: number, z: number, w: number, d: number): void {
    const m = new THREE.Mesh(UNIT_BOX, getMaterial('grating', w / 2, d / 2));
    m.position.set(x, y + 0.045, z);
    m.scale.set(w, 0.09, d);
    m.receiveShadow = true;
    m.castShadow = false;
    this.group.add(m);
    this.collision.add(x, y + 0.045, z, w, 0.09, d, SOLID | NOMANTLE);
  }

  /** Glass skylight panel. */
  skylight(x: number, y: number, z: number, w: number, d: number): void {
    this.solid('white', x, y + 0.18, z, w + 0.5, 0.36, d + 0.5, SOLID | NOMANTLE, 2);
    const m = new THREE.Mesh(UNIT_BOX, getMaterial('glass', 1, 1));
    m.position.set(x, y + 0.42, z);
    m.scale.set(w, 0.12, d);
    m.castShadow = false;
    m.receiveShadow = true;
    this.group.add(m);
    this.collision.add(x, y + 0.42, z, w, 0.14, d, SOLID | NOMANTLE);
  }

  /** Water tower silhouette for roof variety. */
  waterTower(x: number, y: number, z: number): void {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      this.decor('metal', x + sx * 0.9, y + 1.4, z + sz * 0.9, 0.16, 2.8, 0.16, 1);
    }
    this.cylinder('white', x, y + 4.1, z, 1.5, 2.8);
    this.cylinder('red', x, y + 5.7, z, 1.1, 0.5);
    this.collision.add(x, y + 4.1, z, 3, 2.8, 3, SOLID | NOMANTLE);
  }

  /** Scatter small clutter around a roof, avoiding the running lane. */
  dressRoof(
    x0: number, x1: number, z0: number, z1: number, y: number,
    laneZ0: number, laneZ1: number, count = 5,
  ): void {
    for (let i = 0; i < count; i++) {
      const x = x0 + 2.5 + this.rng() * Math.max(1, x1 - x0 - 5);
      const z = z0 + 2 + this.rng() * Math.max(1, z1 - z0 - 4);
      if (z > laneZ0 - 2.4 && z < laneZ1 + 2.4) continue;
      const r = this.rng();
      if (r < 0.42) this.acUnit(x, y, z, 0.85 + this.rng() * 0.5);
      else if (r < 0.6) this.grate(x, y, z, 2 + this.rng() * 2, 2 + this.rng() * 2);
      else if (r < 0.74) this.decor('metal', x, y + 0.45, z, 0.7, 0.9, 0.7, 1);
      else if (r < 0.86) this.flag(x, y, z, this.rng() * Math.PI * 2);
      else this.skylight(x, y, z, 2.4, 2.4);
    }
  }
}
