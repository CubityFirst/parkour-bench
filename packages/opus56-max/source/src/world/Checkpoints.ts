import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  type Vector3,
} from 'three';
import { damp, saturate } from '../core/math.ts';
import { CHECKPOINT_POST, FINISH_GATE, type CheckpointSpec, type Level } from './Level.ts';
import type { Area } from './LevelKit.ts';

const contains = ([x0, x1, z0, z1]: Area, x: number, z: number): boolean =>
  x >= x0 && x <= x1 && z >= z0 && z <= z1;

/** Remembers how far the player has come and where to put them after a fall. */
export class Checkpoints {
  /** Index into `level.checkpoints`, or -1 at the start. */
  current = -1;
  private readonly level: Level;

  constructor(level: Level) {
    this.level = level;
  }

  get respawnPoint(): CheckpointSpec {
    return this.level.checkpoints[this.current] ?? this.level.spawn;
  }

  reset(): void {
    this.current = -1;
  }

  /**
   * Call every tick. Returns the checkpoint that was reached just now, if any.
   * Checkpoints further along also count, so skipping one never costs progress.
   */
  update(position: Vector3, grounded: boolean): CheckpointSpec | null {
    if (!grounded) return null;
    for (let i = this.level.checkpoints.length - 1; i > this.current; i--) {
      const checkpoint = this.level.checkpoints[i] as CheckpointSpec;
      if (Math.abs(position.y - checkpoint.floor) > 1.2) continue;
      if (!contains(checkpoint.area, position.x, position.z)) continue;
      this.current = i;
      return checkpoint;
    }
    return null;
  }

  /** True once the player is through the gate on the last roof. */
  isFinished(position: Vector3): boolean {
    const { area, floor } = this.level.finish;
    return position.y > floor - 1 && contains(area, position.x, position.z);
  }
}

interface Marker {
  lamps: MeshBasicMaterial;
  /** 0 waiting .. 1 reached. */
  reached: number;
  target: number;
}

const WAITING = new Color(3.2, 0.1, 0.05);
const REACHED = new Color(1.5, 1.6, 1.7);

/** Light posts, floor lines and the finish gate. Red until reached, then white. */
export class CheckpointMarkers {
  readonly group = new Group();
  private readonly markers: Marker[] = [];
  private readonly pulse: Mesh<PlaneGeometry, ShaderMaterial>;
  private pulseAge = Infinity;

  constructor(level: Level) {
    this.group.name = 'checkpoints';
    for (const geometry of [...level.checkpoints.map(lampGeometry), gateGeometry()]) {
      const lamps = new MeshBasicMaterial({ color: WAITING });
      this.group.add(new Mesh(geometry, lamps));
      this.markers.push({ lamps, reached: 0, target: 0 });
    }

    // A ring of light that runs outwards over the floor when one is reached.
    this.pulse = new Mesh(
      new PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new ShaderMaterial({
        uniforms: { age: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -8,
        vertexShader: /* glsl */ `
          varying vec2 vAt;
          void main() {
            vAt = position.xz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float age;
          varying vec2 vAt;
          void main() {
            float r = length(vAt);
            float front = 1.0 - pow(1.0 - age, 2.6);
            float band = smoothstep(front - 0.22, front, r) * (1.0 - smoothstep(front, front + 0.015, r));
            gl_FragColor = vec4(vec3(2.2, 0.08, 0.05), band * (1.0 - age) * 0.85);
          }
        `,
      }),
    );
    this.pulse.scale.set(9, 1, 9);
    this.pulse.renderOrder = 115;
    this.pulse.visible = false;
    this.group.add(this.pulse);
  }

  /** Lights up every marker up to and including `index`. The gate comes last. */
  setReached(index: number, celebrate: CheckpointSpec | null = null): void {
    this.markers.forEach((marker, i) => {
      marker.target = i <= index ? 1 : 0;
    });
    if (!celebrate) return;
    const [x0, z0, x1, z1] = celebrate.line;
    this.pulse.position.set((x0 + x1) / 2, celebrate.floor + 0.03, (z0 + z1) / 2);
    this.pulseAge = 0;
  }

  update(dt: number, time: number): void {
    const breathing = 0.82 + 0.18 * Math.sin(time * 3.2);
    for (const marker of this.markers) {
      marker.reached = damp(marker.reached, marker.target, 7, dt);
      marker.lamps.color.lerpColors(WAITING, REACHED, marker.reached);
      if (marker.reached < 0.5) marker.lamps.color.multiplyScalar(breathing);
    }
    this.pulseAge += dt / 0.9;
    this.pulse.visible = this.pulseAge < 1;
    if (this.pulse.visible) {
      (this.pulse.material.uniforms['age'] as { value: number }).value = saturate(this.pulseAge);
    }
  }
}

type Corner = readonly [x: number, y: number, z: number];
type Quad = readonly [Corner, Corner, Corner, Corner];

/** Rectangles that can be seen from both sides. */
function quadGeometry(quads: readonly Quad[]): BufferGeometry {
  const indices = quads.flatMap((_, i) => {
    const [a, b, c, d] = [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3] as const;
    return [a, b, c, a, c, d, a, c, b, a, d, c];
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(quads.flat(2)), 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

/** A line of light around the opening of the finish gate, on both faces. */
function gateGeometry(): BufferGeometry {
  const { x, z, floor, halfWidth, height, pillar, beam } = FINISH_GATE;
  const width = 0.1;
  const inner = halfWidth + 0.07;
  const low = floor + 0.25;
  const top = floor + height + 0.09;
  const quads: Quad[] = [];
  for (const face of [-1, 1]) {
    const post = x + face * (pillar / 2 + 0.005);
    const across = x + face * (beam / 2 + 0.005);
    for (const side of [-1, 1]) {
      const a = z + side * inner;
      const b = z + side * (inner + width);
      quads.push([[post, low, a], [post, low, b], [post, floor + height, b], [post, floor + height, a]]);
    }
    const reach = inner + width;
    quads.push([[across, top, z - reach], [across, top, z + reach], [across, top + width, z + reach], [across, top + width, z - reach]]);
  }
  return quadGeometry(quads);
}

/** The glowing parts of one checkpoint: a strip in each post, and the line. */
function lampGeometry({ line, floor }: CheckpointSpec): BufferGeometry {
  const [x0, z0, x1, z1] = line;
  const quads: Quad[] = [];
  const out = CHECKPOINT_POST.width / 2 + 0.004;
  const half = 0.035;
  const low = floor + 0.3;
  const high = floor + CHECKPOINT_POST.height - 0.16;
  for (const [x, z] of [
    [x0, z0],
    [x1, z1],
  ] as const) {
    for (const side of [-1, 1]) {
      const px = x + side * out;
      const pz = z + side * out;
      quads.push([[x - half, low, pz], [x + half, low, pz], [x + half, high, pz], [x - half, high, pz]]);
      quads.push([[px, low, z - half], [px, low, z + half], [px, high, z + half], [px, high, z - half]]);
    }
  }
  const length = Math.hypot(x1 - x0, z1 - z0);
  const ax = ((z1 - z0) / length) * 0.05;
  const az = (-(x1 - x0) / length) * 0.05;
  const y = floor + 0.022;
  quads.push([[x0 - ax, y, z0 - az], [x1 - ax, y, z1 - az], [x1 + ax, y, z1 + az], [x0 + ax, y, z0 + az]]);
  return quadGeometry(quads);
}
