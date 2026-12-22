import type * as THREE from 'three';
import type { GeometryBatch } from '../../render/GeometryBatch';
import type { Materials } from '../../render/Materials';
import type { LevelDefinition, Piece, PieceKind } from '../types';

/** What a builder gets to work with. */
export interface ArtContext {
  /** Static geometry, merged per course section and material. */
  batch: GeometryBatch;
  materials: Materials;
  level: LevelDefinition;
  /** For the few objects that move or need their own mesh (flags, fan blades, text). */
  group: THREE.Group;
  /** Registers a per-frame callback. `time` in seconds. */
  onUpdate(callback: (time: number) => void): void;
}

/** Draws one piece. The visible shape has to match the piece's box: that is what the runner collides with. */
export type PieceBuilder = (piece: Piece, context: ArtContext) => void;

export type PieceBuilders = Partial<Record<PieceKind, PieceBuilder>>;
