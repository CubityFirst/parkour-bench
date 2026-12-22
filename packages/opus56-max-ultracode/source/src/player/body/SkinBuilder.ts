import * as THREE from 'three';

/** Which bones move a point, and by how much. The weights add up to 1; at most four. */
export type Weights = readonly (readonly [bone: number, weight: number])[];

/** One cross-section of a limb: an ellipse around a centre, lying level in the pose the body is modelled in. */
export interface Ring {
  x?: number;
  y: number;
  z?: number;
  /** Half its width and half its depth. */
  rx: number;
  rz: number;
  /** Colour from here on down. */
  color?: number;
  /** Darkens parts that sit in a fold or under cloth, 1 for not at all. */
  shade?: number;
  /** 2, the default, is an ellipse; higher numbers are boxier. */
  square?: number;
}

export interface LoftOptions {
  /** Corners around the limb. */
  sides: number;
  /** Closes the lower end. */
  cap?: boolean;
  /** Multiplies the radius, to put folds into cloth. */
  fold?: (angle: number, y: number) => number;
}

/** Collects the triangles of a skinned mesh. Everything can be modelled for the right side and mirrored. */
export class SkinBuilder {
  /** -1 mirrors what follows to the left side. */
  side: 1 | -1 = 1;

  private readonly positions: number[] = [];
  private readonly colors: number[] = [];
  private readonly bones: number[] = [];
  private readonly weights: number[] = [];
  private readonly indices: number[] = [];
  private readonly color = new THREE.Color();

  /** Adds a point and returns its index. */
  point(x: number, y: number, z: number, color: number, weights: Weights, shade = 1): number {
    this.positions.push(x * this.side, y, z);
    this.color.setHex(color).multiplyScalar(shade);
    this.colors.push(this.color.r, this.color.g, this.color.b);
    for (let i = 0; i < 4; i++) {
      this.bones.push(weights[i]?.[0] ?? 0);
      this.weights.push(weights[i]?.[1] ?? 0);
    }
    return this.positions.length / 3 - 1;
  }

  /** Corners go anticlockwise as seen from outside on the right side of the body. */
  triangle(a: number, b: number, c: number): void {
    if (this.side > 0) this.indices.push(a, b, c);
    else this.indices.push(a, c, b);
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.triangle(a, b, c);
    this.triangle(a, c, d);
  }

  /** A skin stretched over rings, given from the top down. */
  loft(rings: readonly Ring[], weightsAt: (y: number) => Weights, options: LoftOptions): void {
    const { sides, cap = false } = options;
    let color = 0xffffff;
    let above: number[] | null = null;
    for (const [index, ring] of rings.entries()) {
      const emit = () => {
        const corners: number[] = [];
        const weights = weightsAt(ring.y);
        for (let i = 0; i < sides; i++) {
          const [x, z] = rim(ring, (i / sides) * Math.PI * 2, options);
          corners.push(this.point(x, ring.y, z, color, weights, ring.shade));
        }
        return corners;
      };
      if (above) {
        const below = emit();
        for (let i = 0; i < sides; i++) {
          const next = (i + 1) % sides;
          this.quad(above[i]!, above[next]!, below[next]!, below[i]!);
        }
        above = below;
      }
      // A change of colour needs its own points, or the two would run into each other.
      if (!above || (ring.color !== undefined && ring.color !== color)) {
        color = ring.color ?? color;
        above = emit();
      }
      if (cap && index === rings.length - 1) {
        const tip = this.point(ring.x ?? 0, ring.y - Math.min(ring.rx, ring.rz) * 0.35, ring.z ?? 0, color, weightsAt(ring.y), ring.shade);
        for (let i = 0; i < sides; i++) this.triangle(above[i]!, above[(i + 1) % sides]!, tip);
      }
    }
  }

  /** A thin line laid over the skin that `loft` makes from the same rings, `half` radians either side of `angle`. */
  stripe(rings: readonly Ring[], weightsAt: (y: number) => Weights, options: LoftOptions, angle: number, half: number, color: number): void {
    let above: readonly [number, number] | null = null;
    for (const ring of rings) {
      const weights = weightsAt(ring.y);
      const edge = (at: number) => {
        const [x, z] = rim(ring, at, options, 0.003);
        return this.point(x, ring.y, z, color, weights, ring.shade);
      };
      const pair = [edge(angle - half), edge(angle + half)] as const;
      if (above) this.quad(above[0], above[1], pair[1], pair[0]);
      above = pair;
    }
  }

  /** A straight rod between two points, closed at both ends. */
  rod(from: THREE.Vector3, to: THREE.Vector3, radius: number, sides: number, color: number, weights: Weights): void {
    const along = to.clone().sub(from).normalize();
    const across = new THREE.Vector3(0, Math.abs(along.y) > 0.9 ? 0 : 1, Math.abs(along.y) > 0.9 ? 1 : 0).cross(along).normalize();
    const other = along.clone().cross(across);
    // The sides and the ends have points of their own, which keeps the edges crisp.
    const ring = (centre: THREE.Vector3) => Array.from({ length: sides }, (_, i) => {
      const angle = (i / sides) * Math.PI * 2;
      const corner = centre.clone().addScaledVector(across, Math.cos(angle) * radius).addScaledVector(other, Math.sin(angle) * radius);
      return this.point(corner.x, corner.y, corner.z, color, weights);
    });
    const [start, end, near, far] = [ring(from), ring(to), ring(from), ring(to)];
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      this.quad(start[i]!, start[next]!, end[next]!, end[i]!);
      if (i > 1) {
        this.triangle(near[0]!, near[i]!, near[i - 1]!);
        this.triangle(far[0]!, far[i - 1]!, far[i]!);
      }
    }
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.bones, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.weights, 4));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    return geometry;
  }
}

/** The point of a ring at an angle around it, `lift` metres clear of the skin. */
function rim(ring: Ring, angle: number, { fold }: LoftOptions, lift = 0): [x: number, z: number] {
  const swell = fold ? fold(angle, ring.y) : 1;
  const { square = 2 } = ring;
  return [
    (ring.x ?? 0) + rounded(Math.cos(angle), square) * (ring.rx * swell + lift),
    (ring.z ?? 0) + rounded(Math.sin(angle), square) * (ring.rz * swell + lift),
  ];
}

/** Pushes a point on the unit circle out towards the square around it. */
function rounded(value: number, square: number): number {
  return Math.sign(value) * Math.abs(value) ** (2 / square);
}
