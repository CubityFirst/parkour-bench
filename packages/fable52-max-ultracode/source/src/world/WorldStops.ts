/**
 * The parts of the course that change during a run: the ring on the deck at every stop, the cap
 * of its totem, and the rings in front of the Terminus.
 *
 * Both states of every item are built once. Stops are reached in order, so the pieces of all
 * stops are laid out in one mesh per material in stop order, and showing "everything up to stop
 * N" is a draw range: no geometry is rebuilt and nothing is uploaded when a stop is reached.
 */
import * as THREE from 'three';
import type { AABB } from '../core/math';
import type { Label, Materials } from './Materials';
import { readableWithin, type ShadowRole } from './WorldBatches';
import { BoundsProbe, faceFrame, MeshWriter, type Frame } from './WorldGeometry';

/** How far lettering stands off the face it is on. */
const LETTERING_LIFT = 0.004;

/** Which stops a layer shows: those already reached, or those still ahead. */
type Shows = 'reached' | 'ahead';

/** One mesh holding a piece per stop in stop order, of which the reached or the remaining part is drawn. */
class StopLayer {
  private readonly pieces = new Map<number, MeshWriter>();
  private mesh: THREE.Mesh | null = null;
  private stops: number[] = [];
  /** Number of indices up to and including each stop's piece. */
  private ends: number[] = [];

  constructor(
    private readonly material: THREE.Material,
    private readonly role: ShadowRole,
    private readonly shows: Shows,
    private readonly probe: BoundsProbe | null,
  ) {}

  piece(stop: number): MeshWriter {
    let writer = this.pieces.get(stop);
    if (!writer) {
      writer = new MeshWriter(this.probe);
      this.pieces.set(stop, writer);
    }
    return writer;
  }

  build(parent: THREE.Object3D): void {
    if (this.pieces.size === 0) return;
    const all = new MeshWriter();
    this.stops = [...this.pieces.keys()].sort((a, b) => a - b);
    this.ends = this.stops.map((stop) => {
      all.append(this.pieces.get(stop)!);
      return all.indexCount;
    });
    this.pieces.clear();
    this.mesh = new THREE.Mesh(all.toGeometry(), this.material);
    this.mesh.castShadow = this.role === 'cast';
    this.mesh.receiveShadow = true;
    this.mesh.matrixAutoUpdate = false;
    parent.add(this.mesh);
  }

  /** Draws the pieces of the stops up to `active` (a 'reached' layer) or of those after it. */
  show(active: number): void {
    if (!this.mesh) return;
    let reached = 0;
    while (reached < this.stops.length && this.stops[reached]! <= active) reached++;
    const split = reached > 0 ? this.ends[reached - 1]! : 0;
    const total = this.ends[this.ends.length - 1]!;
    const start = this.shows === 'reached' ? 0 : split;
    const count = this.shows === 'reached' ? split : total - split;
    this.mesh.geometry.setDrawRange(start, count);
    this.mesh.visible = count > 0;
  }

  dispose(): void {
    if (!this.mesh) return;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh = null;
  }
}

/** The numerals of one totem cap in both colourways; every text has a material of its own. */
interface Numerals {
  stop: number;
  ahead: THREE.Mesh;
  reached: THREE.Mesh;
}

/**
 * Writes `label` centred on a face, as large as fits `maxWidth` by `maxCapHeight` (the height of
 * its capitals). The frame's `u` is the reading direction.
 */
export function writeLettering(writer: MeshWriter, frame: Frame, label: Label, maxWidth: number, maxCapHeight: number, lift = LETTERING_LIFT): void {
  const capHeight = Math.min(maxCapHeight, maxWidth / label.width);
  if (!(capHeight > 0)) return;
  const halfWidth = (label.width * capHeight) / 2;
  const halfHeight = (label.height * capHeight) / 2;
  writer.letteringRect(frame, -halfWidth, -halfHeight, halfWidth, halfHeight, lift);
}

/** Writes the text of a totem on the four sides of its cap. */
export function writeCapNumerals(writer: MeshWriter, cap: AABB, label: Label): void {
  for (const side of ['north', 'south', 'east', 'west'] as const) {
    const frame = faceFrame(cap, side);
    writeLettering(writer, frame, label, frame.width * 0.8, frame.width * 0.47);
  }
}

/** Geometry of the two states of a ring painted on a deck or a wall. */
export interface RingShape {
  frame: Frame;
  radius: number;
  stroke: number;
  /** How far the paint stands off its surface. */
  lift: number;
}

/** Route White marks stand this far off the enamel or paint they lie on. */
const MARK_PROUD = 0.01;

export class WorldStops {
  private readonly ringAhead: StopLayer;
  private readonly ringReached: StopLayer;
  private readonly ringMark: StopLayer;
  private readonly capAhead: StopLayer;
  private readonly capReached: StopLayer;
  /** The Terminus rings are one "stop" that is reached when the run is finished. */
  private readonly finishOpen: StopLayer;
  private readonly finishFilled: StopLayer;
  private readonly finishMark: StopLayer;
  private readonly layers: StopLayer[];
  private readonly numerals: Numerals[] = [];
  private readonly numeralGeometries: THREE.BufferGeometry[] = [];
  private readonly group = new THREE.Group();

  constructor(private readonly materials: Materials, private readonly probe: BoundsProbe | null = null) {
    const m = materials;
    const layer = (material: THREE.Material, role: ShadowRole, shows: Shows): StopLayer => new StopLayer(material, role, shows, probe);
    this.ringAhead = layer(m.signalPaint, 'receive', 'ahead');
    this.ringReached = layer(m.signalPaint, 'receive', 'reached');
    this.ringMark = layer(m.routeWhitePaint, 'receive', 'reached');
    this.capAhead = layer(m.routeWhite, 'cast', 'ahead');
    this.capReached = layer(m.signal, 'cast', 'reached');
    this.finishOpen = layer(m.signalPaint, 'receive', 'ahead');
    this.finishFilled = layer(m.signalPaint, 'receive', 'reached');
    this.finishMark = layer(m.routeWhitePaint, 'receive', 'reached');
    this.layers = [this.ringAhead, this.ringReached, this.ringMark, this.capAhead, this.capReached, this.finishOpen, this.finishFilled, this.finishMark];
  }

  /** The deck ring of a stop: open until the stop is reached, then a disc with a white ring in it. */
  addStopRing(stop: number, ring: RingShape): void {
    this.writeRing(ring, this.ringAhead.piece(stop), this.ringReached.piece(stop), this.ringMark.piece(stop));
  }

  /** A ring in front of the Terminus: fills in when the run is finished. */
  addFinishRing(ring: RingShape): void {
    this.writeRing(ring, this.finishOpen.piece(0), this.finishFilled.piece(0), this.finishMark.piece(0));
  }

  /**
   * The cap of a stop's totem: Route White with the number in the signal colour while the stop is
   * ahead, the signal colour with a white number once it has been reached.
   */
  addTotemCap(stop: number, cap: AABB, faces: number, text: string | undefined): void {
    this.capAhead.piece(stop).box(cap, faces);
    this.capReached.piece(stop).box(cap, faces);
    if (!text) return;
    let readingDistance = 0;
    const mesh = (label: Label): THREE.Mesh => {
      const writer = new MeshWriter(this.probe);
      writeCapNumerals(writer, cap, label);
      readingDistance = Math.max(readingDistance, writer.readingDistance);
      const geometry = writer.toGeometry();
      this.numeralGeometries.push(geometry);
      const numerals = new THREE.Mesh(geometry, label.material);
      numerals.receiveShadow = true;
      numerals.matrixAutoUpdate = false;
      return numerals;
    };
    const ahead = mesh(this.materials.label(text, { tone: 'signal' }));
    const reached = mesh(this.materials.label(text, { tone: 'routeWhite' }));
    this.numerals.push({ stop, ahead, reached });
    // Numerals this small cannot be read from far along the line, and each costs a draw call.
    this.group.add(readableWithin([ahead, reached], readingDistance));
  }

  build(parent: THREE.Object3D): void {
    for (const layer of this.layers) layer.build(this.group);
    parent.add(this.group);
  }

  setProgress(activeCheckpoint: number, finished: boolean): void {
    for (const layer of [this.ringAhead, this.ringReached, this.ringMark, this.capAhead, this.capReached]) layer.show(activeCheckpoint);
    for (const layer of [this.finishOpen, this.finishFilled, this.finishMark]) layer.show(finished ? 0 : -1);
    for (const numerals of this.numerals) {
      const reached = numerals.stop <= activeCheckpoint;
      numerals.ahead.visible = !reached;
      numerals.reached.visible = reached;
    }
  }

  dispose(): void {
    for (const layer of this.layers) layer.dispose();
    for (const geometry of this.numeralGeometries) geometry.dispose();
    this.numeralGeometries.length = 0;
    this.numerals.length = 0;
    this.group.clear();
    this.group.removeFromParent();
  }

  /**
   * Open: the ring as painted. Filled: a disc of the same size, and on it a white ring just
   * inside where the stroke was, so a reached stop reads as a target that has been hit.
   */
  private writeRing(ring: RingShape, open: MeshWriter, filled: MeshWriter, mark: MeshWriter): void {
    const { frame, radius, stroke, lift } = ring;
    open.ring(frame, 0, 0, Math.max(0, radius - stroke), radius, lift);
    filled.ring(frame, 0, 0, 0, radius, lift);
    const inner = radius - 2 * stroke;
    if (inner > 0.05) mark.ring(frame, 0, 0, inner, radius - stroke, lift + MARK_PROUD);
  }
}
