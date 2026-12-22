import * as THREE from 'three';
import { BAY, FLOOR } from '../../render/facades';
import { type GeometryBatch, placed } from '../../render/GeometryBatch';
import type { Materials } from '../../render/Materials';
import { PALETTE } from '../../render/palette';
import { createRandom } from '../../util/math';
import type { FacadeStyle } from '../types';
import { drawCrane } from './crane';
import type { FlagSet } from './flags';
import { corners, overlaps, type Point, type Polyline, type Rect, toLocal, toWorld } from './geometry2d';
import type { Building } from './plan';
import { capGeometry, chamferRing, regularRing, rimGeometry, scaleRing, wallGeometry } from './prism';
import type { PropKind, PropSet } from './propLibrary';
import { PARAPET_WIDTH, Roof } from './roof';
import type { Signage } from './signage';

/** Everything a building can be drawn into. */
export interface CityCanvas {
  materials: Materials;
  props: PropSet;
  signs: Signage;
  flags: FlagSet;
  /** Shadows lying on roofs. */
  shade: GeometryBatch;
  shadeMaterial: THREE.Material;
  /** Plain boxes that stand in for near buildings in the shadow map. */
  casters: GeometryBatch;
  casterMaterial: THREE.Material;
  route: Polyline;
}

/** One box of a building. Taller volumes standing on or next to it shade its roof. */
interface Volume extends Rect {
  y0: number;
  y1: number;
  facade: FacadeStyle;
  tint: number;
}

const IDENTITY = new THREE.Matrix4();
const PARAPET_HEIGHT = 0.9;
const COPING = 0xf6f8f9;
const PLANT_TINT = 0xe2e9ee;
/** Near buildings beyond this distance to the route are left out of the shadow map. */
const CASTER_RANGE = 170;

/** Turns planned buildings into geometry: massing, relief, roofs and everything on top. */
export class BuildingArtist {
  private random: () => number = Math.random;
  private batch!: GeometryBatch;
  private building!: Building;

  constructor(private readonly out: CityCanvas) {}

  draw(building: Building, batch: GeometryBatch): void {
    this.random = createRandom(building.seed * 7919);
    this.batch = batch;
    this.building = building;
    switch (building.form) {
      case 'block':
        this.volumes(this.massBlock());
        break;
      case 'slab':
        this.volumes(this.massSlab());
        break;
      case 'stepped':
        this.volumes(this.massStepped());
        break;
      case 'twin':
        this.volumes(this.massTwin());
        break;
      case 'round':
        this.drawRound();
        break;
      case 'chamfered':
        this.drawChamfered();
        break;
      case 'tapered':
        this.drawTapered();
        break;
      case 'sloped':
        this.drawSloped();
        break;
      case 'site':
        this.drawSite();
        break;
    }
  }

  // ------------------------------------------------------------------ massing

  private volume(rect: Rect, y0: number, y1: number, overrides: Partial<Volume> = {}): Volume {
    const { facade, tint } = this.building;
    return { x: rect.x, z: rect.z, w: rect.w, d: rect.d, yaw: rect.yaw, y0, y1, facade, tint, ...overrides };
  }

  /** Cladding of machine floors. */
  private get plantFacade(): FacadeStyle {
    return this.building.detail === 0 ? 'ribbon' : 'louvre';
  }

  private floors(min: number, max: number): number {
    return FLOOR * Math.round(min + this.random() * (max - min));
  }

  /** Ordinary city block building: a few interlocking boxes with roofs at different heights. */
  private massBlock(): Volume[] {
    const b = this.building;
    const h = b.height;
    const roll = this.random();
    if (b.detail === 0) {
      if (roll < 0.45 || h < 21) return [this.volume(b, 0, h)];
      const [main, wing] = splitRect(b, 0.55 + this.random() * 0.15, this.random() < 0.5);
      return [this.volume(main, 0, h), this.volume(wing, 0, h - this.floors(2, 6))];
    }
    const accentTint = b.accent ?? b.tint;
    if (roll < 0.36 && Math.max(b.w, b.d) >= 21) {
      const [main, wing] = splitRect(b, 0.6, this.random() < 0.5);
      const wingTop = h - this.floors(2, 5);
      return [this.volume(main, 0, h), this.volume(wing, 0, wingTop, { tint: b.tint })];
    }
    if (roll < 0.64 && Math.min(b.w, b.d) >= 18) {
      // Set-back top floors behind a terrace.
      const crown = FLOOR * (this.random() < 0.5 ? 1 : 2);
      const inset: Rect = { ...b, w: b.w - 6, d: b.d - 6 };
      return [this.volume(b, 0, h - crown), this.volume(inset, h - crown, h, { tint: accentTint })];
    }
    if (roll < 0.82 && Math.min(b.w, b.d) >= 18) {
      // Lower block wrapped around a taller core.
      const core = { ...toWorld(b, 0, -b.d / 2 + 6), w: b.w - 6, d: 9, yaw: b.yaw };
      const body = h - this.floors(1, 3);
      return [this.volume(b, 0, body), this.volume(core, body, h, { tint: accentTint, facade: b.accent ? 'panel' : b.facade })];
    }
    return [this.volume(b, 0, h)];
  }

  private massSlab(): Volume[] {
    const b = this.building;
    const tower = capSize(b, 36, 30);
    const volumes: Volume[] = [];
    let base = 0;
    if (tower.w < b.w - 2 || tower.d < b.d - 2) {
      base = this.floors(3, 5);
      volumes.push(this.volume(podium(b), 0, base, { facade: 'ribbon', tint: 0xffffff }));
    }
    if (b.height < 90) return [...volumes, this.volume(tower, base, b.height)];
    const crown = FLOOR * 2;
    const cap = { ...tower, w: tower.w - 5, d: tower.d - 5 };
    volumes.push(this.volume(tower, base, b.height - crown), this.volume(cap, b.height - crown, b.height, { facade: this.plantFacade }));
    return volumes;
  }

  private massStepped(): Volume[] {
    const b = this.building;
    const plan = capSize(b, 42, 40);
    const steps = [[1, 0.44], [0.8, 0.7], [0.6, 0.88], [0.38, 1]];
    let y = 0;
    return steps.map(([scale, top]) => {
      const y1 = Math.round((b.height * top) / FLOOR) * FLOOR;
      const v = this.volume({ ...plan, w: plan.w * scale, d: plan.d * scale }, y, y1);
      y = y1;
      return v;
    });
  }

  private massTwin(): Volume[] {
    const b = this.building;
    const w = Math.round((b.w * 0.36) / BAY) * BAY;
    const at = (side: number): Rect => ({ ...toWorld(b, (side * (b.w - w)) / 2, 0), w, d: b.d, yaw: b.yaw });
    const skyLobby = Math.round((b.height * 0.62) / FLOOR) * FLOOR;
    const link: Rect = { ...b, w: b.w - 2 * w, d: b.d * 0.42 };
    const crowns = [-1, 1].map((side) => {
      const top = side > 0 ? b.height : b.height - FLOOR * 4;
      const r = at(side);
      return [
        this.volume(r, 0, top - FLOOR * 2),
        this.volume({ ...r, w: r.w - 5, d: r.d - 5 }, top - FLOOR * 2, top, { facade: this.plantFacade }),
      ];
    });
    return [
      ...crowns.flat(),
      this.volume(podium(b), 0, FLOOR * 3, { facade: 'ribbon', tint: 0xffffff }),
      this.volume(link, skyLobby, skyLobby + FLOOR * 2, { facade: 'curtainDark', tint: 0xffffff }),
    ];
  }

  // ------------------------------------------------------------------ box volumes

  private volumes(list: Volume[]): void {
    const b = this.building;
    list.forEach((v, i) => {
      const others = list.filter((o) => o !== v);
      this.walls(v, i === 0);
      this.cast(v, v.y0, v.y1);
      const covered = others.some((o) => o.y0 <= v.y1 && o.y1 > v.y1 && contains(o, v));
      if (covered) return;
      const roof = this.flatRoof(v, v.y1);
      for (const other of others) {
        if (other.y1 <= v.y1) continue;
        roof.shadow(corners(other), other.y1 - v.y1, Math.max(0, other.y0 - v.y1));
        if (other.y0 < v.y1 + 3 && overlaps(other, v, -0.1)) roof.occupy(other);
      }
      const highest = list.every((o) => o.y1 <= v.y1);
      this.furnish(roof, highest);
    });
    if (b.height > 100) this.spire(list.reduce((a, c) => (c.y1 > a.y1 ? c : a)));
    if (b.detail === 2) this.advertise(list);
  }

  private walls(v: Volume, isBody: boolean): void {
    const { materials } = this.out;
    const { accent, detail } = this.building;
    const uvOffset = BAY * Math.floor(this.random() * 60);
    const wall = (y0: number, y1: number, facade: FacadeStyle, tint: number, ao = 0): void => {
      this.batch.box(materials.facade(facade), { ...v, y: y0, h: y1 - y0, color: tint, uvOffset, ao, skip: 'tb' });
    };
    const grounded = v.y0 === 0;
    const height = v.y1 - v.y0;
    // An accent storey or two just below the roof line.
    const banded = isBody && accent !== null && detail > 0 && height > FLOOR * 6 && v.tint !== accent;
    if (banded) {
      const storeys = this.random() < 0.6 ? 1 : 2;
      const top = v.y1 - FLOOR * (1 + Math.floor(this.random() * 2));
      const bottom = top - FLOOR * storeys;
      wall(v.y0, bottom, v.facade, v.tint, grounded ? 0.35 : 0);
      wall(bottom, top, this.random() < 0.5 ? 'grid' : 'panel', accent);
      wall(top, v.y1, v.facade, v.tint);
      if (this.random() < 0.6) this.awnings(v, top, accent);
    } else {
      wall(v.y0, v.y1, v.facade, v.tint, grounded ? 0.35 : 0);
    }
    if (detail === 2 && height > FLOOR * 3) this.relief(v);
  }

  /** Geometry in front of the walls next to the route: sun shades, piers, frames. */
  private relief(v: Volume): void {
    const paint = this.out.materials.paint;
    const floors = Math.round((v.y1 - v.y0) / FLOOR);
    // Below the haze nobody sees it.
    const first = v.y0 === 0 ? Math.floor(floors * 0.3) : 0;
    if (v.facade === 'ribbon' || v.facade === 'grid') {
      const [every, depth, h] = v.facade === 'ribbon' ? [1, 0.55, 0.2] : [3, 0.3, 0.34];
      for (let k = first; k < floors; k += every) {
        this.batch.box(paint, {
          x: v.x, z: v.z, yaw: v.yaw, y: v.y0 + k * FLOOR + 2.86, w: v.w + depth * 2, h, d: v.d + depth * 2, color: 0xf1f4f6,
        });
      }
      return;
    }
    if (v.facade === 'louvre') return;
    const y = v.y0 + first * FLOOR;
    const dark = v.facade === 'curtainDark';
    const pitch = v.facade === 'panel' ? BAY : BAY * 2;
    const color = dark ? 0xdde5ea : 0xf3f6f8;
    for (const [length, reach, turn] of [[v.w, v.d / 2, 0], [v.d, v.w / 2, Math.PI / 2]]) {
      const count = Math.round(length / pitch);
      for (let i = 0; i <= count; i++) {
        for (const side of [-1, 1]) {
          const along = (i / count - 0.5) * (length - 0.3);
          const at = toWorld({ ...v, yaw: v.yaw + turn }, along, side * (reach + 0.16));
          this.batch.box(paint, { ...at, yaw: v.yaw + turn, y, w: dark ? 0.2 : 0.28, h: v.y1 - y, d: 0.42, color, skip: side > 0 ? 'nb' : 'sb' });
        }
      }
    }
    if (!dark) return;
    // Broad white belts tie the black glass to the white city.
    for (let k = first + ((floors - first) % 5); k < floors; k += 5) {
      this.batch.box(paint, { x: v.x, z: v.z, yaw: v.yaw, y: v.y0 + k * FLOOR - 0.35, w: v.w + 1, h: 0.8, d: v.d + 1, color: 0xf4f7f9 });
    }
  }

  private awnings(v: Volume, y: number, color: number): void {
    for (const side of [-1, 1]) {
      const at = toWorld(v, 0, side * (v.d / 2 + 0.6));
      const matrix = placed(at.x, y - 0.3, at.z, v.yaw, [v.w - 1, 0.12, 1.5], side * 0.34);
      this.batch.add(this.out.materials.paint, UNIT_BOX, matrix, color);
    }
  }

  private flatRoof(rect: Rect, y: number): Roof {
    const { materials, shade, shadeMaterial, props } = this.out;
    const { batch, building } = this;
    batch.box(materials.roof, { ...rect, y: y - 0.02, h: 0.02, skip: 'nsewb', uvOffset: Math.floor(this.random() * 8) * 3 });
    const roof = new Roof(rect, y, shade, shadeMaterial, props, this.random);
    if (building.detail === 0) return roof;
    const t = PARAPET_WIDTH;
    for (const side of [-1, 1]) {
      const alongX = { ...toWorld(rect, 0, (side * (rect.d - t)) / 2), w: rect.w, d: t, yaw: rect.yaw };
      const alongZ = { ...toWorld(rect, (side * (rect.w - t)) / 2, 0), w: t, d: rect.d - t * 2, yaw: rect.yaw };
      batch.box(materials.paint, { ...alongX, y, h: PARAPET_HEIGHT, color: COPING, skip: 'b' });
      batch.box(materials.paint, { ...alongZ, y, h: PARAPET_HEIGHT, color: COPING, skip: 'bns' });
      roof.shadow(corners(alongX), PARAPET_HEIGHT);
      roof.shadow(corners(alongZ), PARAPET_HEIGHT);
    }
    return roof;
  }

  private get castsShadow(): boolean {
    return this.building.detail > 0 && this.out.route.distanceTo(this.building) < CASTER_RANGE;
  }

  private cast(rect: Rect, y0: number, y1: number): void {
    if (!this.castsShadow) return;
    this.out.casters.box(this.out.casterMaterial, { ...rect, y: y0, h: y1 - y0, skip: 'b' });
  }

  // ------------------------------------------------------------------ roofscape

  private furnish(roof: Roof, isTop: boolean): void {
    const { detail, feature, accent } = this.building;
    const { random } = this;
    if (roof.size < 40) return;
    if (detail === 0) {
      if (isTop && random() < 0.7) this.plantRoom(roof, 9, 6, 3.6);
      return;
    }
    if (isTop) {
      // One eye-catcher per building at most.
      const lot = detail === 2 && feature === undefined ? random() : 1;
      if (feature === 'billboard' || lot < 0.2) this.roofBillboard(roof);
      else if (feature === 'flags' || lot < 0.36) this.flagRow(roof);
    }

    if (roof.size > 190) this.plantRoom(roof, 6 + Math.floor(random() * 3) * 1.5, 4.5, 2.8 + random() * 0.6);
    const theme = feature === 'garden' ? 0 : random();
    const awning = accent ?? (random() < 0.5 ? PALETTE.orange : PALETTE.yellow);
    if (theme < 0.24) {
      // Roof terrace.
      for (let i = 0; i < 4; i++) roof.row('shrubs', 2, { gap: 1.2, edge: true });
      roof.row('parasol', 3, { gap: 0.9, tint: awning });
      roof.row('skylight', 1);
    } else if (theme < 0.4) {
      roof.row('solar', 2, { rows: 3, gap: 0.3 });
      roof.row('solar', 1, { rows: 2, gap: 0.3 });
      roof.row('vents', 1);
    } else if (theme < 0.72) {
      roof.row('chiller', 1);
      roof.row('condenser', 3);
      roof.row('coolingTower', random() < 0.5 ? 2 : 1, { gap: 0.4 });
      roof.row('vents', 1);
    } else {
      roof.row('tank', 1);
      roof.row('condenser', 2);
      roof.row('skylight', 2, { gap: 0.8 });
      roof.row('dish', 1);
    }
    if (detail === 1) return;
    const extras: PropKind[] = ['condenser', 'vents', 'mast', 'condenser', 'vents', 'dish'];
    const count = 2 + Math.floor(roof.size / 160);
    for (let i = 0; i < count; i++) roof.row(extras[Math.floor(random() * extras.length)], 1);
    this.ductRun(roof);
  }

  /** Mechanical penthouse with louvred walls. */
  private plantRoom(roof: Roof, w: number, d: number, h: number): void {
    const { materials } = this.out;
    const spot = roof.find(w, d, 1);
    if (!spot) return;
    this.batch.box(materials.facade(this.plantFacade), { ...spot, y: roof.y, h, color: PLANT_TINT, skip: 'tb' });
    this.batch.box(materials.paint, { ...spot, w: w + 0.3, d: d + 0.3, y: roof.y + h, h: 0.25, color: COPING, skip: 'b' });
    roof.shadow(corners(spot), h + 0.2);
    this.cast(spot, roof.y, roof.y + h);
    if (this.building.detail === 2 && this.random() < 0.5) {
      this.out.props.add('mast', spot.x, roof.y + h + 0.2, spot.z, spot.yaw, 0.7);
    }
  }

  /** Low rectangular duct between the machines. */
  private ductRun(roof: Roof): void {
    const length = Math.min(roof.rect.w, roof.rect.d) * 0.55;
    const spot = roof.find(length, 0.9, 0.3);
    if (!spot) return;
    this.batch.box(this.out.materials.paint, { ...spot, d: 0.7, y: roof.y + 0.35, h: 0.6, color: 0xc4ced6 });
    roof.shadow(corners({ ...spot, d: 0.7 }), 0.95, 0.35);
  }

  /** The side of a rectangle that looks at the route: outward yaw and the width of that side. */
  private routeSide(rect: Rect): { yaw: number; width: number; reach: number } {
    const target = toLocal(rect, this.out.route.at(this.out.route.project(rect)));
    if (Math.abs(target.x) / rect.w > Math.abs(target.z) / rect.d) {
      return { yaw: rect.yaw + (Math.sign(target.x) * Math.PI) / 2, width: rect.d, reach: rect.w / 2 };
    }
    return { yaw: rect.yaw + (target.z > 0 ? 0 : Math.PI), width: rect.w, reach: rect.d / 2 };
  }

  private roofBillboard(roof: Roof): void {
    const { materials, signs } = this.out;
    const side = this.routeSide(roof.rect);
    const w = Math.min(14, side.width - 3);
    const h = w / 2;
    const at = toWorld({ ...roof.rect, yaw: side.yaw }, 0, side.reach - 1.4);
    const board: Rect = { ...at, w, d: 0.5, yaw: side.yaw };
    const y = roof.y + 1.6;
    this.batch.box(materials.paint, { ...board, w: w + 0.4, y: y - 0.2, h: h + 0.4, color: 0xf1f4f6 });
    const face = toWorld(board, 0, 0.27);
    signs.poster(this.building.poster ?? this.building.seed, face.x, y + h / 2, face.z, w, h, side.yaw);
    for (const s of [-0.38, 0, 0.38]) {
      const post = toWorld(board, s * w, -0.1);
      this.batch.box(materials.paint, { ...post, yaw: side.yaw, y: roof.y, w: 0.3, h: 1.6, d: 0.3, color: PALETTE.darkGray });
    }
    roof.shadow(corners(board), 1.6 + h, 1.4);
    roof.occupy({ ...board, d: 3.4 });
  }

  private flagRow(roof: Roof): void {
    const side = this.routeSide(roof.rect);
    const color = this.building.accent ?? PALETTE.orange;
    for (let i = -1; i <= 1; i++) {
      const at = toWorld({ ...roof.rect, yaw: side.yaw }, i * 3.2 + side.width * 0.18, side.reach - 0.7);
      roof.put('flagpole', at, side.yaw);
      this.out.flags.add(at.x, roof.y + 7.2, at.z, color);
    }
  }

  /** Some street fronts carry a blade sign or a poster, on the wall of the main volume. */
  private advertise(list: readonly Volume[]): void {
    const { seed } = this.building;
    const isBlade = seed % 4 === 0;
    const isPoster = !isBlade && seed % 5 === 1;
    if (!isBlade && !isPoster) return;
    const main = list.filter((v) => v.y0 === 0).reduce((a, c) => (c.y1 > a.y1 ? c : a));
    const side = this.routeSide(main);
    const w = isBlade ? 2.4 : Math.min(18, side.width - 5);
    const h = isBlade ? w * 4 : w / 2;
    const y = main.y1 - FLOOR - h;
    const front = { x: main.x, z: main.z, yaw: side.yaw };
    // A lower wing may stand in front of this wall.
    const outside = toWorld(front, 0, side.reach + 1);
    if (list.some((v) => v !== main && v.y1 > y && contains(v, { ...outside, w: 0, d: 0, yaw: 0 }))) return;
    if (isBlade) this.bladeSign(front, side.width * 0.34, side.reach, y, w, h);
    else this.wallPoster(front, side.reach, y, w, h);
  }

  /** Tall sign at a right angle to the wall, seen edge-on from across the street. */
  private bladeSign(front: Point & { yaw: number }, along: number, reach: number, y: number, w: number, h: number): void {
    const { materials, signs } = this.out;
    const { yaw } = front;
    const at = toWorld(front, along, reach + 0.3 + w / 2);
    this.batch.box(materials.paint, { ...at, yaw, y: y - 0.15, w: 0.4, h: h + 0.3, d: w + 0.3, color: 0xeef2f4 });
    for (const s of [-1, 1]) {
      const face = toWorld({ ...at, yaw }, s * 0.22, 0);
      signs.blade(this.building.seed, face.x, y + h / 2, face.z, w, h, yaw + (s * Math.PI) / 2);
    }
  }

  private wallPoster(front: Point & { yaw: number }, reach: number, y: number, w: number, h: number): void {
    const { yaw } = front;
    const panel = toWorld(front, 0, reach + 0.62);
    this.batch.box(this.out.materials.paint, { ...panel, yaw, y: y - 0.3, w: w + 0.6, h: h + 0.6, d: 0.5, color: 0xf4f6f8 });
    const face = toWorld(front, 0, reach + 0.9);
    this.out.signs.poster(this.building.seed + 1, face.x, y + h / 2, face.z, w, h, yaw);
  }

  // ------------------------------------------------------------------ towers with other plans

  private spire(top: Rect & { y1: number }): void {
    const height = this.building.height * 0.13 + 6;
    this.needle(top, top.y1, height);
  }

  private needle(at: Point, y: number, height: number): void {
    const paint = this.out.materials.paint;
    this.batch.add(paint, NEEDLE, placed(at.x, y, at.z, 0, [1.5, height, 1.5]), 0xeef2f5);
    this.batch.box(paint, { ...at, y: y + height * 0.42, w: 2.6, h: 0.3, d: 0.3, color: 0xe3e9ee });
  }

  /** Walls over a ring with parapet and a flat roof. */
  private shaft(ring: readonly Point[], y0: number, y1: number, facade: FacadeStyle, options: { top?: readonly Point[]; smooth?: boolean } = {}): void {
    const { materials } = this.out;
    const { tint, detail } = this.building;
    const top = options.top ?? ring;
    const walls = wallGeometry(ring, y0, y1, { ...options, ao: y0 === 0 ? 0.35 : 0 });
    const lid = capGeometry(top, y1);
    this.batch.add(materials.facade(facade), walls, IDENTITY, tint);
    this.batch.add(materials.roof, lid, IDENTITY);
    if (this.castsShadow) {
      const { casters, casterMaterial } = this.out;
      casters.add(casterMaterial, walls, IDENTITY).add(casterMaterial, lid, IDENTITY);
    }
    if (detail === 0) return;
    const inner = scaleRing(top, this.building, 0.965);
    const y = y1 + PARAPET_HEIGHT;
    this.batch.add(materials.paint, wallGeometry(top, y1, y, { smooth: options.smooth }), IDENTITY, COPING);
    this.batch.add(materials.paint, wallGeometry([...inner].reverse(), y1, y, { smooth: options.smooth }), IDENTITY, COPING);
    this.batch.add(materials.paint, rimGeometry(top, inner, y), IDENTITY, COPING);
  }

  private belt(ring: readonly Point[], y: number, h: number, smooth = false): void {
    const { paint } = this.out.materials;
    this.batch.add(paint, wallGeometry(ring, y, y + h, { smooth }), IDENTITY, COPING);
    this.batch.add(paint, capGeometry(ring, y + h), IDENTITY, COPING);
  }

  private drawRound(): void {
    const b = this.building;
    const radius = Math.min(b.w, b.d, 38) / 2;
    const sides = b.detail > 0 ? 32 : 18;
    const ring = regularRing(b, radius, radius, sides);
    const shoulder = b.height - FLOOR * 3;
    this.shaft(ring, 0, shoulder, b.facade, { smooth: true });
    this.shaft(scaleRing(ring, b, 0.8), shoulder, b.height, this.plantFacade, { smooth: true });
    for (let y = FLOOR * 10; y < shoulder - FLOOR * 4; y += FLOOR * 10) this.belt(scaleRing(ring, b, 1.035), y - 0.6, 1.2, true);
    this.belt(scaleRing(ring, b, 1.05), shoulder + PARAPET_HEIGHT, 0.5, true);
    if (b.detail > 0) this.helipad(b, b.height + 1.2, radius * 0.62);
  }

  private helipad(at: Point, y: number, radius: number): void {
    const { paint } = this.out.materials;
    const ring = regularRing(at, radius, radius, 20);
    this.belt(ring, y, 0.5, true);
    this.batch.add(paint, capGeometry(scaleRing(ring, at, 0.92), y + 0.62), IDENTITY, PALETTE.teal);
    this.batch.add(paint, capGeometry(scaleRing(ring, at, 0.8), y + 0.74), IDENTITY, 0x6f7f8d);
    for (const [x, w, d] of [[-0.24, 0.12, 0.8], [0.24, 0.12, 0.8], [0, 0.48, 0.12]]) {
      this.batch.box(paint, { x: at.x + x * radius, z: at.z, y: y + 0.74, w: w * radius, h: 0.12, d: d * radius, color: 0xffffff, skip: 'b' });
    }
  }

  private drawChamfered(): void {
    const b = this.building;
    const plan = capSize(b, 38, 34);
    const ring = chamferRing(corners(plan), Math.min(plan.w, plan.d) * 0.24);
    const crown = b.height - FLOOR * 3;
    this.shaft(ring, 0, crown, b.facade);
    this.shaft(scaleRing(ring, b, 0.72), crown, b.height, this.plantFacade);
    // White blades run up the cut corners and stand a little proud of the roof.
    const paint = this.out.materials.paint;
    for (let i = 0; i < ring.length; i += 2) {
      const p = ring[i];
      const q = ring[i + 1];
      const yaw = Math.atan2(-(q.z - p.z), q.x - p.x);
      for (const c of [p, q]) this.batch.box(paint, { ...c, yaw, y: 0, w: 0.8, h: crown + 4, d: 0.8, color: COPING, skip: 'b' });
    }
    this.needle(b, b.height, b.height * 0.1);
  }

  private drawTapered(): void {
    const b = this.building;
    const plan = capSize(b, 42, 42);
    const ring = chamferRing(corners(plan), 4);
    const waist = Math.round((b.height * 0.12) / FLOOR) * FLOOR;
    const top = scaleRing(ring, b, 0.56);
    this.shaft(ring, 0, waist, b.facade);
    this.shaft(scaleRing(ring, b, 0.94), waist, b.height, b.facade, { top });
    // Glazed lantern under the mast.
    this.shaft(scaleRing(top, b, 0.72), b.height, b.height + FLOOR * 3, 'curtainBlue', { top: scaleRing(top, b, 0.5) });
    this.needle(b, b.height + FLOOR * 3, b.height * 0.2);
  }

  private drawSloped(): void {
    const b = this.building;
    const { materials } = this.out;
    const plan = capSize(b, 42, 33);
    const ring = corners(plan);
    const rise = Math.min(26, b.height * 0.16);
    const topAt = (p: Point): number => b.height - rise * (0.5 + toLocal(plan, p).z / plan.d);
    this.batch.add(materials.facade(b.facade), wallGeometry(ring, 0, b.height, { topAt, ao: 0.35 }), IDENTITY, b.tint);
    this.batch.add(materials.facade('curtainDark'), capGeometry(ring, topAt), IDENTITY, 0xffffff);
    // White edges run up the four corners and along both sides of the glass roof.
    const edge = (rect: Rect, lift: number): void => {
      const outline = corners(rect);
      const edgeTop = (p: Point): number => topAt(p) + lift;
      this.batch.add(materials.paint, wallGeometry(outline, 0, b.height, { topAt: edgeTop, ao: 0.2 }), IDENTITY, COPING);
      this.batch.add(materials.paint, capGeometry(outline, edgeTop), IDENTITY, COPING);
    };
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) edge({ ...toWorld(plan, (sx * plan.w) / 2, sz * (plan.d / 2 - 0.4)), w: 1, d: 2, yaw: plan.yaw }, 2);
      const rim = corners({ ...toWorld(plan, (sx * plan.w) / 2, 0), w: 1, d: plan.d, yaw: plan.yaw });
      this.batch.add(materials.paint, capGeometry(rim, (p) => topAt(p) + 2), IDENTITY, COPING);
      this.batch.add(materials.paint, sideStrip(rim, topAt, 2), IDENTITY, COPING);
    }
    this.cast(plan, 0, b.height - rise);
  }

  // ------------------------------------------------------------------ construction site

  /** Concrete frame that is still being poured, with a tower crane next to it. */
  private drawSite(): void {
    const b = this.building;
    const { materials } = this.out;
    const floors = Math.round(b.height / FLOOR);
    const concrete = 0xd9dfe4;
    for (let k = 1; k <= floors; k++) {
      const shrink = k > floors - 2 ? b.w * 0.3 : 0;
      const slab = { ...toWorld(b, -shrink / 2, 0), w: b.w - shrink, d: b.d, yaw: b.yaw };
      this.batch.box(materials.paint, { ...slab, y: k * FLOOR - 0.32, h: 0.32, color: concrete });
    }
    const top = (floors - 2) * FLOOR;
    const columnsX = Math.round(b.w / 7);
    const columnsZ = Math.round(b.d / 7);
    for (let i = 0; i <= columnsX; i++) {
      for (let k = 0; k <= columnsZ; k++) {
        const at = toWorld(b, (i / columnsX - 0.5) * (b.w - 1.4), (k / columnsZ - 0.5) * (b.d - 1.4));
        const h = i > columnsX * 0.7 ? top + 1.6 : b.height + 1.6;
        this.batch.box(materials.paint, { ...at, yaw: b.yaw, y: 0, w: 0.6, h, d: 0.6, color: 0xc9d1d8, skip: 'b' });
      }
    }
    const core = { ...toWorld(b, -b.w * 0.12, 0), w: 8, d: 8, yaw: b.yaw };
    this.batch.box(materials.paint, { ...core, y: 0, h: b.height + 4.5, color: 0xe6eaed, skip: 'b' });
    // Safety nets, a facade that has just been started, and stacked material.
    for (const [k, color] of [[floors - 3, PALETTE.orange], [floors - 7, PALETTE.blue]]) {
      this.batch.box(materials.paint, { x: b.x, z: b.z, yaw: b.yaw, y: k * FLOOR, w: b.w + 0.8, h: 1.5, d: b.d + 0.8, color, skip: 'tb' });
    }
    this.batch.box(materials.facade('grid'), { x: b.x, z: b.z, yaw: b.yaw, y: 0, w: b.w + 0.3, h: FLOOR * Math.floor(floors * 0.55), d: b.d + 0.3, ao: 0.35, skip: 'tb' });
    this.cast(b, 0, b.height);
    const foot = toWorld(b, b.w / 2 + 3.2, b.d * 0.2);
    drawCrane(this.batch, materials.paint, { ...foot, height: b.height + 30, reach: 38, yaw: this.random() * 2 - 2.4 });
  }
}

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
/** Slim mast of height 1, standing on the origin. */
const NEEDLE = new THREE.CylinderGeometry(0.08, 0.5, 1, 6, 1, true).translate(0, 0.5, 0);

/** Cuts a rectangle in two along its longer side; the first part gets `share`, snapped to whole bays. */
function splitRect(r: Rect, share: number, flip: boolean): [Rect, Rect] {
  const alongX = r.w >= r.d;
  const length = alongX ? r.w : r.d;
  const first = Math.max(BAY * 2, Math.round((length * share) / BAY) * BAY);
  const second = length - first;
  const sign = flip ? -1 : 1;
  const piece = (size: number, center: number): Rect => ({
    ...toWorld(r, alongX ? sign * center : 0, alongX ? 0 : sign * center),
    w: alongX ? size : r.w,
    d: alongX ? r.d : size,
    yaw: r.yaw,
  });
  return [piece(first, -second / 2), piece(second, first / 2)];
}

/** The lower floors stand half a metre proud: flush with the tower, both facades would flicker. */
function podium(r: Rect): Rect {
  return { ...r, w: r.w + 1, d: r.d + 1 };
}

function capSize(r: Rect, maxW: number, maxD: number): Rect {
  const snap = (v: number): number => Math.floor(v / BAY) * BAY;
  return { x: r.x, z: r.z, w: snap(Math.min(r.w, maxW)), d: snap(Math.min(r.d, maxD)), yaw: r.yaw };
}

/** Vertical band of height `lift` around a ring that follows a sloped roof. */
function sideStrip(ring: readonly Point[], topAt: (p: Point) => number, lift: number): THREE.BufferGeometry {
  const geometry = wallGeometry(ring, 0, 1);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const base = topAt({ x: position.getX(i), z: position.getZ(i) });
    position.setY(i, base + (position.getY(i) > 0.5 ? lift : -0.2));
  }
  return geometry;
}

/** Whether `outer` covers all of `inner` in plan. */
function contains(outer: Rect, inner: Rect): boolean {
  return corners(inner).every((p) => {
    const l = toLocal(outer, p);
    return Math.abs(l.x) <= outer.w / 2 + 0.01 && Math.abs(l.z) <= outer.d / 2 + 0.01;
  });
}
