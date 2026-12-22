import * as THREE from 'three';
import { disposeGeometries, GeometryBatch } from '../render/GeometryBatch';
import type { Materials } from '../render/Materials';
import { PALETTE } from '../render/palette';
import { architectureBuilders } from './art/architecture';
import { buildCables } from './art/cables';
import { propBuilders } from './art/props';
import type { ArtContext, PieceBuilder, PieceBuilders } from './art/types';
import type { LevelDefinition } from './types';

/** Fallback so a piece without a dedicated builder is still visible exactly where it collides. */
const plainBox: PieceBuilder = (p, { batch, materials }) => {
  batch.box(p.route ? materials.red : materials.paint, { ...p, color: p.route ? 0xffffff : PALETTE.offWhite });
};

/** Turns the pieces of the course into meshes, one merged batch per section so sections can be culled. */
export class LevelArt {
  readonly group = new THREE.Group();
  private readonly updates: ((time: number) => void)[] = [];

  constructor(level: LevelDefinition, materials: Materials) {
    const builders: PieceBuilders = { ...architectureBuilders, ...propBuilders };
    const batches = new Map<number, GeometryBatch>();
    const context = (section: number): ArtContext => {
      let batch = batches.get(section);
      if (!batch) batches.set(section, (batch = new GeometryBatch()));
      return { batch, materials, level, group: this.group, onUpdate: (callback) => this.updates.push(callback) };
    };
    for (const piece of level.pieces) (builders[piece.kind] ?? plainBox)(piece, context(piece.section));
    buildCables(context(6));
    for (const batch of batches.values()) batch.build(this.group);
  }

  update(time: number): void {
    for (const callback of this.updates) callback(time);
  }

  dispose(): void {
    disposeGeometries(this.group);
  }
}
