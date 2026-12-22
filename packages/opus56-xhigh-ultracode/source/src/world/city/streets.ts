import * as THREE from 'three';
import { type GeometryBatch } from '../../render/GeometryBatch';
import type { Materials } from '../../render/Materials';
import { canvasTexture } from '../../render/textures';
import { createRandom, TAU } from '../../util/math';
import type { LevelDefinition } from '../types';
import { SHADOW_SHIFT } from './clearance';
import { clipToRect, convexHull, corners, type Point, Polyline, type Rect, toLocal, toWorld } from './geometry2d';
import { BOULEVARD, type CityPlan, QUAY } from './plan';
import { capGeometry, regularRing } from './prism';
import type { PropSet } from './propLibrary';

/**
 * Street level, 60 to 80 metres below the runner. Everything flat is one mesh of coloured polygons,
 * stacked in thin layers, with a baked light map on top: the sun does not move, so the shadows of the
 * whole city can be painted once instead of being rendered every frame.
 */
const LAYER = { street: 0, block: 0.2, walk: 0.35, road: 0.5, plaza: 0.7, island: 0.8, paint: 0.95 } as const;
const COLOR = {
  asphalt: 0x8b98a5,
  road: 0x7f8c9a,
  walk: 0xdde3e8,
  island: 0xe8ecef,
  paving: 0xf2f4f5,
  inlay: 0xb9c6d1,
  marking: 0xffffff,
  lawn: 0x8fbd97,
  quay: 0xe6eaed,
  quayWall: 0xaab6c1,
} as const;
/** Area of the light map in metres, and its resolution. */
const BAKE = { x: -430, z: -812, w: 860, d: 1146.7, pxW: 1536, pxH: 2048 };
export const WATER_LEVEL = -2.6;
/** Markings further from the route than this are lost in the haze. */
const MARKING_RANGE = 230;
const IDENTITY = new THREE.Matrix4();

export class StreetLevel {
  private readonly water: THREE.MeshStandardMaterial;
  private readonly ground: THREE.MeshStandardMaterial;
  private readonly trees: (Point & { size: number })[] = [];
  private readonly random = createRandom(311);

  constructor(
    private readonly plan: CityPlan,
    level: LevelDefinition,
    materials: Materials,
    private readonly batch: GeometryBatch,
    private readonly props: PropSet,
  ) {
    this.plantTrees();
    const light = materials.track(this.bakeLight(level));
    this.ground = materials.standard({ map: light, roughness: 0.92 });
    const ripples = materials.track(rippleTexture());
    this.water = materials.standard({
      map: light,
      color: 0x25a39c,
      roughness: 0.12,
      metalness: 0.3,
      normalMap: ripples,
      normalScale: new THREE.Vector2(0.55, 0.55),
    });
    this.drawTerrain();
    this.drawCanal();
    this.drawBoulevard();
    this.drawSquare(level);
    this.drawParks();
    this.drawMarkings();
  }

  update(time: number): void {
    this.water.normalMap?.offset.set(time * 0.012, time * 0.007);
  }

  // ------------------------------------------------------------------ flat layers

  private polygon(points: readonly Point[], y: number, color: number, material: THREE.Material = this.ground): void {
    const geometry = capGeometry(points, y);
    const uv = geometry.getAttribute('uv');
    // World position to light map metres; v runs up the canvas, i.e. towards -Z.
    points.forEach((p, i) => uv.setXY(i, p.x - BAKE.x, BAKE.z + BAKE.d - p.z));
    this.batch.add(material, geometry, IDENTITY, color);
  }

  private rect(r: Rect, y: number, color: number): void {
    this.polygon(corners(r), y, color);
  }

  private drawTerrain(): void {
    const { canal, blocks } = this.plan;
    const reach = 1700;
    for (const bank of [-1, 1]) {
      const land: Rect = { ...toWorld(canal.frame, 0, bank * (QUAY.water + reach / 2)), w: reach * 2, d: reach, yaw: canal.frame.yaw };
      this.rect(land, LAYER.street, COLOR.asphalt);
      for (const block of blocks) {
        const dry = clipToRect(corners(block), land);
        if (dry.length > 2) this.polygon(dry, LAYER.block, COLOR.walk);
      }
    }
  }

  private drawCanal(): void {
    const { canal } = this.plan;
    const { frame, length } = canal;
    this.polygon(corners({ ...frame, w: length, d: canal.width }), WATER_LEVEL, 0xffffff, this.water);
    const span = 1500;
    for (const bank of [-1, 1]) {
      const strip = (from: number, to: number, y: number, color: number): void =>
        this.rect({ ...toWorld(frame, 0, (bank * (from + to)) / 2), w: span, d: to - from, yaw: frame.yaw }, y, color);
      strip(QUAY.water, QUAY.front, LAYER.walk, COLOR.walk);
      strip(QUAY.curb, QUAY.front - 3, LAYER.road, COLOR.road);
      strip(QUAY.water, QUAY.curb - 0.6, LAYER.plaza, COLOR.quay);
      this.batch.box(this.ground, {
        ...toWorld(frame, 0, bank * (QUAY.water + 0.25)), yaw: frame.yaw, y: WATER_LEVEL - 1, w: span, h: 1 - WATER_LEVEL + 1.7, d: 0.5, color: COLOR.quayWall, uvScale: 1e6,
      });
    }
    // Bridges of the wide cross streets; the boulevard has its own pair.
    for (const at of [-170, 170]) {
      const c = toWorld(frame, at, 0);
      this.bridge({ ...c, w: 12, d: QUAY.curb * 2, yaw: frame.yaw });
    }
  }

  /** Flat arch bridge with white parapets. */
  private bridge(deck: Rect): void {
    this.rect(deck, 1.5, COLOR.road);
    for (const side of [-1, 1]) {
      const edge = toWorld(deck, side * (deck.w / 2 + 0.4), 0);
      this.batch.box(this.ground, { ...edge, yaw: deck.yaw, y: 0.1, w: 0.8, h: 2.4, d: deck.d, color: COLOR.paving, uvScale: 1e6 });
    }
  }

  private drawBoulevard(): void {
    const { boulevard, course, canal } = this.plan;
    const step = 8;
    const strip = (s0: number, s1: number, r0: number, r1: number, y: number, color: number): void => {
      this.polygon([boulevard.at(s0, r0), boulevard.at(s0, r1), boulevard.at(s1, r1), boulevard.at(s1, r0)], y, color);
    };
    // Mitre the joints by sampling both ends of a strip at shared arc lengths.
    for (let s = 0; s < boulevard.length; s += step) {
      const end = Math.min(boulevard.length, s + step);
      const middle = boulevard.at((s + end) / 2);
      const overWater = Math.abs(toLocal(canal.frame, middle).z) < QUAY.water + 4;
      const onCourse = end > course.from - 24 && s < course.to + 20;
      if (!overWater) strip(s, end, -BOULEVARD.front, BOULEVARD.front, LAYER.walk, COLOR.walk);
      const median = onCourse ? BOULEVARD.median : 4;
      for (const side of [-1, 1]) {
        const [a, b] = side > 0 ? [median, BOULEVARD.curb] : [-BOULEVARD.curb, -median];
        strip(s, end, a, b, LAYER.road, COLOR.road);
        if (!overWater) continue;
        for (const edge of [median, BOULEVARD.curb]) strip(s, end, side * edge - 0.5, side * edge + 0.5, 1.6, COLOR.paving);
      }
      if (!overWater) strip(s, end, -median, median, LAYER.island, onCourse ? COLOR.island : COLOR.lawn);
    }
  }

  private drawSquare(level: LevelDefinition): void {
    const { square } = this.plan;
    const { clockTower } = level;
    this.rect(square, LAYER.plaza, COLOR.paving);
    // Twelve paved rays around the tower: the square is the dial, the tower its hand.
    for (let hour = 0; hour < 12; hour++) {
      const yaw = clockTower.yaw + (hour / 12) * TAU;
      const inner = hour % 3 === 0 ? 19 : 25;
      const at = toWorld({ ...clockTower, yaw }, 0, (inner + 32) / 2);
      this.rect({ ...at, w: hour % 3 === 0 ? 2.6 : 1.3, d: 32 - inner, yaw }, LAYER.island, COLOR.inlay);
    }
    for (const [outer, inner] of [[34.5, 33.5], [17.6, 17]]) {
      this.polygon(regularRing(clockTower, outer, outer, 40), LAYER.plaza + 0.04, COLOR.inlay);
      this.polygon(regularRing(clockTower, inner, inner, 40), LAYER.plaza + 0.07, COLOR.paving);
    }
  }

  private drawParks(): void {
    for (const park of this.plan.parks) {
      this.rect(park, LAYER.plaza, COLOR.paving);
      const quarter = { w: park.w / 2 - 3, d: park.d / 2 - 3 };
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          this.rect({ ...toWorld(park, (sx * park.w) / 4, (sz * park.d) / 4), ...quarter, yaw: park.yaw }, LAYER.island, COLOR.lawn);
        }
      }
      this.polygon(regularRing(park, 9, 9, 24), LAYER.island + 0.1, COLOR.paving);
      this.polygon(regularRing(park, 5.5, 5.5, 24), LAYER.island + 0.2, 0x8fd0dc);
    }
  }

  private drawMarkings(): void {
    const { boulevard, streets, clearance, canal } = this.plan;
    const dash = (line: Polyline, s: number, side: number, length: number, width: number, y: number): void => {
      const at = line.at(s, side);
      this.rect({ ...at, w: width, d: length }, y, COLOR.marking);
    };
    for (let s = 420; s < boulevard.length - 260; s += 9) {
      for (const side of [-17, -20.5, 17, 20.5]) dash(boulevard, s, side, 3.6, 0.3, LAYER.paint);
    }
    for (const { line, width } of streets) {
      const avenue = width >= 20;
      for (let s = 0; s < line.length; s += 9) {
        const p = line.at(s);
        if (clearance.route.distanceTo(p) > MARKING_RANGE || boulevard.distanceTo(p) < BOULEVARD.front) continue;
        if (avenue) {
          for (const side of [-0.35, 0.35]) dash(line, s, side, 9, 0.22, LAYER.street + 0.12);
          for (const side of [-5.4, 5.4]) dash(line, s, side, 3.4, 0.28, LAYER.street + 0.12);
        } else dash(line, s, 0, 3.4, 0.26, LAYER.street + 0.12);
      }
      // Zebra crossings where the street meets the boulevard and the quay.
      const zebra = (s: number): void => {
        const bars = Math.floor((width - 3) / 1.3);
        for (let i = 0; i < bars; i++) dash(line, s, (i - (bars - 1) / 2) * 1.3, 4, 0.65, LAYER.street + 0.16);
      };
      for (let s = 4; s < line.length - 4; s += 4) {
        const d0 = boulevard.distanceTo(line.at(s - 4)) - BOULEVARD.front - 4;
        const d1 = boulevard.distanceTo(line.at(s)) - BOULEVARD.front - 4;
        if (d0 > 0 !== d1 > 0) zebra(s);
      }
      for (const s of [4, line.length - 4]) {
        const p = line.at(s);
        if (Math.abs(toLocal(canal.frame, p).z) < QUAY.front + 4 && clearance.route.distanceTo(p) < MARKING_RANGE) zebra(s < 9 ? s + 9 : s - 9);
      }
    }
  }

  // ------------------------------------------------------------------ trees

  private plantTrees(): void {
    const { boulevard, course, canal, square, parks } = this.plan;
    const { random } = this;
    const add = (p: Point, y: number, size = 0.8 + random() * 0.4): void => {
      this.trees.push({ x: p.x, z: p.z, size });
      const tone = [0xffffff, 0xe8f5ea, 0xd6ecdf, 0xf4ffe9][Math.floor(random() * 4)];
      this.props.add('tree', p.x, y, p.z, random() * TAU, size, tone);
    };
    const onLand = (p: Point): boolean => Math.abs(toLocal(canal.frame, p).z) > QUAY.front;
    const onSquare = (p: Point): boolean => {
      const l = toLocal(square, p);
      return Math.abs(l.x) < square.w / 2 && Math.abs(l.z) < square.d / 2;
    };
    for (let s = course.from - 190; s < course.to + 270; s += 11.5) {
      for (const side of [-1, 1]) {
        const p = boulevard.at(s, side * 25.2);
        if (onLand(p) && !onSquare(p)) add(p, LAYER.walk, 0.72 + random() * 0.2);
      }
      const planted = s < course.from - 30 || s > course.to + 70;
      if (planted) add(boulevard.at(s + 5), LAYER.island, 0.95 + random() * 0.3);
    }
    for (let x = -330; x <= 330; x += 10.5) {
      for (const bank of [-1, 1]) {
        const p = toWorld(canal.frame, x + random() * 2, bank * 14);
        if (boulevard.distanceTo(p) > BOULEVARD.curb + 2) add(p, LAYER.plaza);
      }
    }
    for (let x = -44; x <= 44; x += 8) {
      if (Math.abs(x) < 26) continue;
      for (const z of [-28, -20, 20, 28]) add(toWorld(square, x, z), LAYER.plaza, 0.8);
    }
    for (const park of parks) {
      for (let i = 0; i < 34; i++) {
        const at = toWorld(park, (random() - 0.5) * (park.w - 5), (random() - 0.5) * (park.d - 5));
        if (Math.hypot(at.x - park.x, at.z - park.z) > 12) add(at, LAYER.island, 0.9 + random() * 0.5);
      }
    }
  }

  // ------------------------------------------------------------------ light map

  /** Paints sunlight and shadow of all buildings, including those of the course, onto the ground. */
  private bakeLight(level: LevelDefinition): THREE.CanvasTexture {
    const { buildings } = this.plan;
    const texture = canvasTexture(BAKE.pxW, BAKE.pxH, { x: BAKE.w, y: BAKE.d }, 5, (ctx, { w, h }, random) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.scale(w / BAKE.w, h / BAKE.d);
      ctx.translate(-BAKE.x, -BAKE.z);
      // Wear and patches, so that roads are not perfectly even.
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = `rgba(70,90,112,${0.03 + random() * 0.05})`;
        ctx.fillRect(BAKE.x + random() * BAKE.w, BAKE.z + random() * BAKE.d, 4 + random() * 40, 3 + random() * 18);
      }
      const fill = (points: readonly Point[]): void => {
        ctx.beginPath();
        points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)));
        ctx.fill();
      };
      const solids: (Rect & { height: number })[] = [
        ...buildings,
        ...level.pieces.filter((p) => p.kind === 'building').map((p) => ({ ...p, height: p.h })),
        { ...level.clockTower, w: 18, d: 9, height: 160 },
      ];
      const inReach = solids.filter((s) => s.x > BAKE.x - 200 && s.x < BAKE.x + BAKE.w + 60 && s.z > BAKE.z - 60 && s.z < BAKE.z + BAKE.d + 160);
      ctx.fillStyle = SHADE;
      for (const solid of inReach) {
        const foot = corners(solid);
        fill(convexHull([...foot, ...foot.map((p) => shifted(p, solid.height))]));
      }
      for (const tree of this.trees) {
        ctx.beginPath();
        const at = shifted(tree, 4.4 * tree.size);
        ctx.ellipse(at.x, at.z, 3 * tree.size, 2.4 * tree.size, -0.54, 0, TAU);
        ctx.fill();
      }
      // Less sky reaches the foot of a wall.
      ctx.lineJoin = 'round';
      for (const [width, alpha] of [[13, 0.1], [7, 0.14], [3, 0.2]]) {
        ctx.strokeStyle = `rgba(28,52,86,${alpha})`;
        ctx.lineWidth = width;
        for (const solid of inReach) {
          ctx.beginPath();
          corners(solid).forEach((p, i) => (i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)));
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.filter = 'blur(0.9px)';
      ctx.drawImage(ctx.canvas, 0, 0);
      ctx.filter = 'none';
      // The rim is repeated outwards for the rest of the city.
      ctx.strokeStyle = '#a9bccd';
      ctx.lineWidth = 6;
      ctx.strokeRect(0, 0, w, h);
    });
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    return texture;
  }
}

/** Shaded ground relative to sunlit ground: only blue skylight is left. */
export const SHADE = '#6f8db0';

function shifted(p: Point, height: number): Point {
  return { x: p.x + SHADOW_SHIFT.x * height, z: p.z + SHADOW_SHIFT.z * height };
}

/** Small tiling normal map of crossing waves. */
function rippleTexture(): THREE.CanvasTexture {
  const size = 128;
  return canvasTexture(size, size, { x: 26, y: 26 }, 9, (ctx, _size, random) => {
    const waves = Array.from({ length: 14 }, () => {
      const kx = Math.round((random() - 0.5) * 14);
      const kz = Math.round((random() - 0.5) * 14);
      return { kx, kz, phase: random() * TAU, amplitude: 0.5 / (1 + Math.hypot(kx, kz) * 0.25) };
    });
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let nx = 0;
        let ny = 0;
        for (const { kx, kz, phase, amplitude } of waves) {
          const slope = Math.cos(((x * kx + y * kz) / size) * TAU + phase) * amplitude;
          nx += slope * Math.sign(kx) * 0.3;
          ny += slope * Math.sign(kz) * 0.3;
        }
        image.data.set([128 + nx * 90, 128 + ny * 90, 255, 255], (y * size + x) * 4);
      }
    }
    ctx.putImageData(image, 0, 0);
  }, false);
}
