/**
 * The Beacon: a tall red and white lattice mast, the delivery address. It keeps only part of the fog
 * so it reads from the very first rooftop, and carries a blinking lamp.
 */
import * as THREE from 'three';
import { PALETTE } from '../../render/materials.ts';
import type { Prop } from '../types.ts';
import { GeometryBatch } from './batch.ts';
import type { BuildContext } from './context.ts';
import { addBeam, addCylinder, v3 } from './shapes.ts';

type Beacon = Extract<Prop, { type: 'beacon' }>;

const BLINK = 2.4;

export class Landmark {
  readonly group = new THREE.Group();
  private readonly glow: THREE.Sprite;
  private readonly lamp: THREE.Mesh;
  private readonly lampColor = new THREE.Color('#ff4a2a');
  private readonly ctx: BuildContext;
  private readonly geometries: THREE.BufferGeometry[] = [];

  constructor(ctx: BuildContext, prop: Beacon) {
    this.ctx = ctx;
    const { x, y: base, z } = prop.pos;
    const height = prop.height;
    const batch = new GeometryBatch();
    const red = PALETTE.vermilion;
    const white = PALETTE.cap;
    const latticeTop = base + height * 0.8;
    const sections = 9;
    const halfAt = (y: number): number => THREE.MathUtils.lerp(10.5, 2, (y - base) / (latticeTop - base));
    const rod = (a: THREE.Vector3, b: THREE.Vector3, radius: number, color: THREE.Color): void =>
      addCylinder(batch, a, b, radius, color, { segments: 5, open: true });

    for (let i = 0; i < sections; i++) {
      const y0 = base + ((latticeTop - base) * i) / sections;
      const y1 = base + ((latticeTop - base) * (i + 1)) / sections;
      const h0 = halfAt(y0);
      const h1 = halfAt(y1);
      const color = i % 2 === 0 ? red : white;
      const corner = (k: number, y: number, h: number): THREE.Vector3 => {
        const sx = k === 1 || k === 2 ? 1 : -1;
        const sz = k >= 2 ? 1 : -1;
        return v3(x + sx * h, y, z + sz * h);
      };
      const thick = THREE.MathUtils.lerp(0.9, 0.5, i / sections);
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4;
        rod(corner(k, y0, h0), corner(k, y1, h1), thick, color);
        rod(corner(k, y0, h0), corner(next, y0, h0), thick * 0.5, color);
        rod(corner(k, y0, h0), corner(next, y1, h1), thick * 0.34, color);
        rod(corner(next, y0, h0), corner(k, y1, h1), thick * 0.34, color);
      }
      // A solid core keeps the silhouette readable at a distance.
      addCylinder(batch, v3(x, y0, z), v3(x, y1, z), THREE.MathUtils.lerp(2.1, 1.2, i / sections), color, { segments: 10, open: true });
    }

    // Upper mast in alternating bands.
    const top = base + height;
    const bands = 7;
    for (let i = 0; i < bands; i++) {
      const a = latticeTop + ((top - latticeTop) * i) / bands;
      const b = latticeTop + ((top - latticeTop) * (i + 1)) / bands;
      const r = THREE.MathUtils.lerp(1.25, 0.35, i / bands);
      addCylinder(batch, v3(x, a, z), v3(x, b, z), r, i % 2 === 0 ? white : red, {
        segments: 10,
        taper: 0.9,
      });
    }

    // Two equipment decks with dishes and whip antennae.
    const deck = (y: number, radius: number): void => {
      addCylinder(batch, v3(x, y, z), v3(x, y + 1, z), radius, white, { segments: 20 });
      addCylinder(batch, v3(x, y + 1, z), v3(x, y + 1.55, z), radius * 0.92, red, { segments: 20, open: true });
      addCylinder(batch, v3(x, y - 2.6, z), v3(x, y, z), radius * 0.35, red, { segments: 10, taper: 2.4, open: true });
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + 0.4;
        const px = x + Math.cos(angle) * radius * 1.04;
        const pz = z + Math.sin(angle) * radius * 1.04;
        addCylinder(batch, v3(px, y + 0.4, pz), v3(px + Math.cos(angle) * 0.6, y + 0.4, pz + Math.sin(angle) * 0.6), radius * 0.2, white, {
          segments: 10,
          taper: 0.7,
        });
        rod(v3(px, y + 1, pz), v3(px, y + 4.2 + (i % 2) * 1.6, pz), 0.14, i % 2 ? red : white);
      }
    };
    deck(base + height * 0.52, 8.4);
    deck(latticeTop - 0.5, 5.4);
    rod(v3(x, top, z), v3(x, top + 5, z), 0.22, red);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      addBeam(batch, v3(x, top - 3, z), v3(x + dx * 2.6, top - 3, z + dz * 2.6), 0.28, white);
    }

    const geometry = batch.build();
    if (geometry) {
      this.geometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, ctx.materials.beacon);
      mesh.name = 'beacon';
      this.group.add(mesh);
    }

    const sphere = new THREE.SphereGeometry(1.25, 16, 12);
    this.geometries.push(sphere);
    this.lamp = new THREE.Mesh(sphere, ctx.materials.beaconLamp);
    this.lamp.position.set(x, top + 0.6, z);
    this.group.add(this.lamp);

    this.glow = new THREE.Sprite(ctx.materials.beaconGlow);
    this.glow.position.copy(this.lamp.position);
    this.glow.scale.setScalar(18);
    this.group.add(this.glow);

    // Starts at the lamp and opens upward, like a light, rather than sitting over it as a cone.
    const beam = new THREE.CylinderGeometry(2.6, 0.7, 66, 16, 1, true);
    this.geometries.push(beam);
    const shaft = new THREE.Mesh(beam, ctx.materials.beaconBeam);
    shaft.position.set(x, top + 34, z);
    this.group.add(shaft);
  }

  update(time: number): void {
    const phase = (time % BLINK) / BLINK;
    // Two quick flashes, then a slow ember glow.
    const flash = phase < 0.1 || (phase > 0.18 && phase < 0.28) ? 1 : 0;
    this.ctx.materials.beaconLamp.color.copy(this.lampColor).multiplyScalar(0.55 + flash * 1.6);
    this.ctx.materials.beaconGlow.opacity = 0.38 + flash * 0.62;
    this.glow.scale.setScalar(12 + flash * 16);
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose();
  }
}
