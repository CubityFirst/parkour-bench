import { BufferGeometry, Color, Float32BufferAttribute, Uint8BufferAttribute, Vector3 } from 'three';
import { PALETTE } from '../world/Palette';

/** Bone lengths in metres. The rig and the mesh are both built from these. */
export const LIMB = {
  thigh: 0.42,
  shin: 0.41,
  upperArm: 0.31,
  foreArm: 0.28,
  /** Ankle above the sole, heel behind it and ball of the foot in front. */
  ankleHeight: 0.095,
  heel: 0.065,
  toe: 0.165,
  /** Wrist to knuckles, and knuckles to the middle finger joint. */
  palm: 0.088,
  knuckle: 0.04,
};

/** Index of every bone. Paired bones list the left side first. */
export const BONE = {
  torso: 0,
  head: 1,
  handle: 2,
  thigh: [3, 4],
  shin: [5, 6],
  foot: [7, 8],
  upperArm: [9, 10],
  foreArm: [11, 12],
  hand: [13, 14],
  fingers: [15, 16],
  fingertips: [17, 18],
  thumb: [19, 20],
} as const;
export const BONE_COUNT = 21;

const COLOUR = {
  jacket: new Color(PALETTE.white),
  seam: new Color(PALETTE.concreteShade),
  trousers: new Color(PALETTE.concrete).lerp(new Color(PALETTE.concreteShade), 0.65),
  trouserPanel: new Color(PALETTE.metal),
  red: new Color(PALETTE.red),
  redDeep: new Color(PALETTE.redDeep),
  dark: new Color(PALETTE.dark),
  metal: new Color(PALETTE.metal),
  /** A shade off black, so the light still shows the shape of the hand. */
  glove: new Color(PALETTE.dark).lerp(new Color(PALETTE.metal), 0.12),
  skin: new Color(0xe6b498),
};

/** Which bones move a vertex: `second` takes `share` of it. */
interface Skin {
  first: number;
  second: number;
  share: number;
}

/** One cross-section of a tube that runs along Y. */
interface Ring {
  y: number;
  /** Half width (X) and half depth (Z). */
  rx: number;
  rz: number;
  x?: number;
  z?: number;
  /** Colour of the band from this ring to the next. */
  colour: Color;
}

type Point = [number, number, number];

/** Collects every part of the runner into one skinned, vertex-coloured mesh. */
class SurfaceBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colours: number[] = [];
  private readonly bones: number[] = [];
  private readonly weights: number[] = [];

  /**
   * Skins a grid of rows whose columns wrap around. Normals are smooth across
   * the grid while colours stay per face, so painted edges remain crisp.
   */
  loft(rows: Point[][], colour: (row: number, column: number) => Color, skin: (row: number) => Skin, mirror = false): void {
    const columns = rows[0].length;
    const points = rows.map((row) => row.map(([x, y, z]) => new Vector3(mirror ? -x : x, y, z)));
    const normals = points.map((row) => row.map(() => new Vector3()));
    const edgeA = new Vector3();
    const edgeB = new Vector3();
    const faces: [number, number][][] = [];

    for (let r = 0; r < rows.length - 1; r++) {
      for (let c = 0; c < columns; c++) {
        const next = (c + 1) % columns;
        // Mirroring turns a surface inside out, so the winding flips back.
        const quad: [number, number][] = mirror
          ? [[r, next], [r + 1, next], [r + 1, c], [r, c]]
          : [[r, c], [r + 1, c], [r + 1, next], [r, next]];
        faces.push(quad);
        const [p, q, s, t] = quad.map(([row, column]) => points[row][column]);
        const normal = edgeA.subVectors(s, p).cross(edgeB.subVectors(t, q));
        for (const [row, column] of quad) normals[row][column].add(normal);
      }
    }
    for (const row of normals) for (const normal of row) normal.normalize();

    for (const quad of faces) {
      const tint = colour(Math.min(quad[0][0], quad[1][0]), mirror ? quad[2][1] : quad[0][1]);
      for (const corner of [0, 1, 2, 0, 2, 3]) {
        const [row, column] = quad[corner];
        const { first, second, share } = skin(row);
        this.positions.push(...points[row][column].toArray());
        this.normals.push(...normals[row][column].toArray());
        this.colours.push(tint.r, tint.g, tint.b);
        this.bones.push(first, second, 0, 0);
        this.weights.push(1 - share, share, 0, 0);
      }
    }
  }

  /** A tube along Y, listed from top to bottom and closed at both ends. */
  tube(rings: Ring[], columns: number, skin: (y: number) => Skin, options: { mirror?: boolean; stripe?: Stripe } = {}): void {
    const top = rings[0];
    const bottom = rings[rings.length - 1];
    const closed = [{ ...top, rx: 0, rz: 0 }, ...rings, { ...bottom, rx: 0, rz: 0 }];
    const { stripe } = options;
    const angles = Array.from({ length: columns }, (_, c) => (c / columns) * Math.PI * 2);
    if (stripe) {
      angles[stripe.column] = stripe.angle - stripe.width / 2;
      angles[stripe.column + 1] = stripe.angle + stripe.width / 2;
    }
    const rows = closed.map((ring) => angles.map((angle): Point => {
      return [(ring.x ?? 0) + Math.sin(angle) * ring.rx, ring.y, (ring.z ?? 0) + Math.cos(angle) * ring.rz];
    }));
    this.loft(
      rows,
      (row, column) => {
        const { y } = closed[row];
        const painted = stripe && column === stripe.column && y <= stripe.top && y > stripe.bottom;
        return painted ? stripe.colour : closed[row].colour;
      },
      (row) => skin(closed[row].y),
      options.mirror,
    );
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colours, 3));
    geometry.setAttribute('skinIndex', new Uint8BufferAttribute(this.bones, 4));
    geometry.setAttribute('skinWeight', new Float32BufferAttribute(this.weights, 4));
    return geometry;
  }
}

/** A lengthwise line on a tube: one column of faces, narrowed and painted. */
interface Stripe {
  column: number;
  /** Where it sits around the tube and how wide it is, in radians. */
  angle: number;
  width: number;
  top: number;
  bottom: number;
  colour: Color;
}

const rigid = (bone: number) => (): Skin => ({ first: bone, second: bone, share: 0 });

/** Hands over from one bone to the next around a joint, so cloth bends. */
function bend(upper: number, lower: number, jointY: number, softness: number): (y: number) => Skin {
  return (y) => {
    const t = Math.min(1, Math.max(0, (jointY + softness - y) / (softness * 2)));
    return { first: upper, second: lower, share: t * t * (3 - 2 * t) };
  };
}

/** Interpolates sparse profile rings, with faint creases where cloth gathers. */
function clothProfile(keys: Ring[], step: number, crease: (y: number) => number): Ring[] {
  const rings: Ring[] = [];
  for (let k = 0; k < keys.length - 1; k++) {
    const a = keys[k];
    const b = keys[k + 1];
    const count = Math.max(1, Math.round((a.y - b.y) / step));
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const ease = t * t * (3 - 2 * t);
      const y = a.y + (b.y - a.y) * t;
      const fold = crease(y);
      rings.push({
        y,
        rx: a.rx + (b.rx - a.rx) * ease + fold,
        rz: a.rz + (b.rz - a.rz) * ease + fold,
        x: (a.x ?? 0) + ((b.x ?? 0) - (a.x ?? 0)) * ease,
        z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * ease,
        colour: a.colour,
      });
    }
  }
  rings.push(keys[keys.length - 1]);
  return rings;
}

function addTorso(builder: SurfaceBuilder): void {
  const { jacket, trousers, dark, red } = COLOUR;
  const rings = clothProfile([
    { y: 0.535, rx: 0.045, rz: 0.045, z: 0.01, colour: dark },
    { y: 0.505, rx: 0.075, rz: 0.066, z: 0.005, colour: jacket },
    { y: 0.455, rx: 0.165, rz: 0.092, colour: jacket },
    { y: 0.36, rx: 0.182, rz: 0.118, colour: jacket },
    { y: 0.16, rx: 0.15, rz: 0.108, colour: jacket },
    { y: 0.015, rx: 0.166, rz: 0.122, colour: red },
    { y: -0.005, rx: 0.164, rz: 0.12, colour: trousers },
    { y: -0.1, rx: 0.12, rz: 0.095, colour: trousers },
  ], 0.03, () => 0);
  // The zip: a fine red line down the front.
  builder.tube(rings, 20, rigid(BONE.torso), {
    stripe: { column: 10, angle: Math.PI, width: 0.075, top: 0.47, bottom: 0.02, colour: red },
  });
}

/**
 * The camera sits inside the head, so it is never seen (its far faces are
 * culled), but it completes the runner's shadow on the roof.
 */
function addHead(builder: SurfaceBuilder): void {
  const rings: Ring[] = [];
  for (let i = 1; i < 8; i++) {
    const angle = (i / 8) * Math.PI;
    rings.push({ y: Math.cos(angle) * 0.15, rx: Math.sin(angle) * 0.095, rz: Math.sin(angle) * 0.13, z: 0.07, colour: COLOUR.dark });
  }
  builder.tube(rings, 12, rigid(BONE.head));
}

/**
 * Joins head and torso in the runner's shadow. It would show right below the
 * camera when looking down, so the rig draws it into the shadow map only.
 */
export function createNeckGeometry(): BufferGeometry {
  const builder = new SurfaceBuilder();
  const { dark } = COLOUR;
  // The upper half is measured from the eyes, the lower half from the hips.
  builder.tube([
    { y: -0.08, rx: 0.055, rz: 0.06, z: 0.07, colour: dark },
    { y: 0.49, rx: 0.065, rz: 0.06, z: 0.005, colour: dark },
  ], 10, (y) => ({ first: y < 0 ? BONE.head : BONE.torso, second: BONE.torso, share: 0 }));
  return builder.build();
}

function addLeg(builder: SurfaceBuilder, side: 0 | 1): void {
  const { trousers, trouserPanel, dark } = COLOUR;
  const knee = -LIMB.thigh;
  const ankle = knee - LIMB.shin;
  const crease = (y: number): number => {
    const nearKnee = Math.exp(-(((y - knee) / 0.07) ** 2));
    const nearAnkle = Math.exp(-(((y - ankle - 0.09) / 0.07) ** 2));
    return Math.sin(y * 190) * (0.0022 * nearKnee + 0.004 * nearAnkle);
  };
  const rings = clothProfile([
    { y: 0.075, rx: 0.045, rz: 0.05, colour: trousers },
    { y: 0.03, rx: 0.083, rz: 0.09, colour: trousers },
    { y: -0.08, rx: 0.091, rz: 0.099, colour: trousers },
    { y: knee + 0.1, rx: 0.07, rz: 0.076, colour: trouserPanel },
    { y: knee + 0.088, rx: 0.069, rz: 0.075, colour: trousers },
    { y: knee, rx: 0.064, rz: 0.07, colour: trousers },
    { y: knee - 0.13, rx: 0.064, rz: 0.069, z: 0.008, colour: trousers },
    { y: ankle + 0.1, rx: 0.054, rz: 0.057, colour: trousers },
    { y: ankle + 0.045, rx: 0.052, rz: 0.056, colour: trouserPanel },
    { y: ankle + 0.012, rx: 0.043, rz: 0.049, colour: dark },
  ], 0.018, crease);
  builder.tube(rings, 16, bend(BONE.thigh[side], BONE.shin[side], knee, 0.085), {
    mirror: side === 0,
    stripe: { column: 4, angle: Math.PI / 2, width: 0.13, top: 0, bottom: ankle + 0.05, colour: trouserPanel },
  });
}

/** Running shoe: flat white sole, red upper, white laces and heel tab. */
function addShoe(builder: SurfaceBuilder, side: 0 | 1): void {
  const { jacket, red, redDeep, dark, seam } = COLOUR;
  const columns = 22;
  // From heel to toe: position, half width, height of the upper, toe spring.
  const sections = [
    [0.085, 0.004, 0.05, 0.02], [0.081, 0.024, 0.075, 0.006], [0.066, 0.034, 0.1, 0], [0.036, 0.037, 0.112, 0],
    [0.004, 0.037, 0.112, 0], [-0.03, 0.037, 0.104, 0], [-0.062, 0.04, 0.09, 0], [-0.095, 0.044, 0.076, 0],
    [-0.125, 0.046, 0.066, 0.001], [-0.155, 0.045, 0.058, 0.004], [-0.18, 0.037, 0.051, 0.009],
    [-0.197, 0.023, 0.043, 0.015], [-0.203, 0.004, 0.034, 0.02],
  ];
  const shape = (value: number, power: number): number => Math.sign(value) * Math.abs(value) ** power;
  const rows = sections.map(([z, halfWidth, height, lift]) => Array.from({ length: columns }, (_, c): Point => {
    const angle = ((c + 0.5) / columns) * Math.PI * 2;
    const up = 0.5 + 0.5 * shape(Math.cos(angle), 0.62);
    // The sole flares a little past the upper.
    const flare = up < 0.35 ? 1.09 : 1;
    const inward = Math.sin(((z - 0.08) / 0.28) * Math.PI) * 0.007;
    return [
      -shape(Math.sin(angle), 0.75) * halfWidth * flare - inward,
      -LIMB.ankleHeight + lift + up * (height - lift),
      z,
    ];
  }));
  const paint = (row: number, column: number): Color => {
    const fromTop = Math.min(column + 1, columns - column - 1);
    if (fromTop >= 10) return dark; // Outsole.
    if (fromTop >= 7) return jacket; // Midsole.
    if (row <= 1) return jacket; // Heel tab.
    if (fromTop <= 1 && row >= 5 && row <= 8) return row % 2 === 0 ? jacket : seam; // Laces.
    if (row >= 10) return redDeep; // Toe cap.
    if (row >= 5 && row <= 6 && fromTop >= 3 && fromTop <= 5) return jacket; // Side flash.
    return red;
  };
  builder.loft(rows, paint, rigid(BONE.foot[side]), side === 0);
  // Sock, disappearing into the trouser cuff.
  builder.tube([
    { y: 0.05, rx: 0.036, rz: 0.04, colour: dark },
    { y: -0.02, rx: 0.036, rz: 0.043, colour: dark },
  ], 12, rigid(BONE.foot[side]));
}

function addSleeve(builder: SurfaceBuilder, side: 0 | 1): void {
  const { jacket, red, seam, dark } = COLOUR;
  const elbow = -LIMB.upperArm;
  const wrist = elbow - LIMB.foreArm;
  const crease = (y: number): number => Math.sin(y * 210) * 0.0022 * Math.exp(-(((y - elbow) / 0.08) ** 2));
  const rings = clothProfile([
    { y: 0.06, rx: 0.03, rz: 0.035, colour: jacket },
    { y: 0.03, rx: 0.05, rz: 0.054, colour: jacket },
    { y: -0.05, rx: 0.056, rz: 0.06, colour: jacket },
    { y: elbow, rx: 0.047, rz: 0.05, colour: jacket },
    { y: elbow - 0.09, rx: 0.046, rz: 0.049, colour: jacket },
    { y: wrist + 0.085, rx: 0.038, rz: 0.039, colour: red },
    { y: wrist + 0.05, rx: 0.036, rz: 0.037, colour: jacket },
    { y: wrist + 0.036, rx: 0.036, rz: 0.037, colour: seam },
    { y: wrist + 0.008, rx: 0.034, rz: 0.035, colour: dark },
  ], 0.018, crease);
  builder.tube(rings, 14, bend(BONE.upperArm[side], BONE.foreArm[side], elbow, 0.07), { mirror: side === 0 });
}

/**
 * Fingerless glove. In the hand's own frame the fingers point to -Y, the palm
 * faces -Z and the right thumb is at +X; the left hand is its mirror image.
 */
function addHand(builder: SurfaceBuilder, side: 0 | 1): void {
  const { glove, dark, skin, red } = COLOUR;
  const mirror = side === 0;
  builder.tube([
    { y: 0.025, rx: 0.026, rz: 0.021, colour: dark },
    { y: 0.002, rx: 0.028, rz: 0.021, colour: red },
    { y: -0.008, rx: 0.029, rz: 0.02, colour: glove },
    { y: -0.03, rx: 0.036, rz: 0.02, colour: glove },
    { y: -0.055, rx: 0.041, rz: 0.019, colour: glove },
    { y: -0.078, rx: 0.042, rz: 0.017, colour: glove },
    { y: -0.092, rx: 0.042, rz: 0.013, colour: glove },
    { y: -0.099, rx: 0.037, rz: 0.007, colour: glove },
  ], 16, rigid(BONE.hand[side]), { mirror });

  const lengths = [0.94, 1.06, 1, 0.82]; // Index to little finger.
  lengths.forEach((length, i) => {
    const x = 0.0305 - i * 0.0202;
    const girth = i === 3 ? 0.88 : 1;
    const base = LIMB.knuckle * length;
    const tip = 0.036 * length;
    const ring = (y: number, radius: number, colour: Color): Ring => ({ y, rx: radius * girth, rz: radius * girth, x, colour });
    // Both segments are authored from their own joint. Rounded ends overlap
    // there, so a bent finger keeps a full knuckle.
    builder.tube([
      ring(0.0105, 0.006, glove),
      ring(0.004, 0.0112, glove),
      ring(-base * 0.45, 0.0108, glove),
      ring(-base * 0.78, 0.0112, dark),
      ring(-base * 0.8, 0.0096, skin),
      ring(-base, 0.0098, skin),
      ring(-base - 0.0075, 0.0055, skin),
    ], 10, rigid(BONE.fingers[side]), { mirror });
    const start = LIMB.knuckle - base;
    builder.tube([
      ring(start + 0.0075, 0.0055, skin),
      ring(start, 0.0098, skin),
      ring(start - tip * 0.45, 0.009, skin),
      ring(start - tip * 0.8, 0.0082, skin),
      ring(start - tip, 0.0045, skin),
    ], 10, rigid(BONE.fingertips[side]), { mirror });
  });

  // The thumb hangs from its own joint and curves towards the fingers.
  builder.tube([
    { y: 0.012, rx: 0.008, rz: 0.008, colour: glove },
    { y: 0, rx: 0.0145, rz: 0.0145, colour: glove },
    { y: -0.026, rx: 0.0128, rz: 0.0128, colour: dark },
    { y: -0.028, rx: 0.0112, rz: 0.0112, colour: skin },
    { y: -0.042, rx: 0.0112, rz: 0.0112, z: -0.001, colour: skin },
    { y: -0.058, rx: 0.0102, rz: 0.0098, z: -0.004, colour: skin },
    { y: -0.069, rx: 0.0055, rz: 0.0052, z: -0.008, colour: skin },
  ], 10, rigid(BONE.thumb[side]), { mirror });
}

/** Height of the cable above the grip bar of the trolley. */
export const HANDLE_DROP = 0.21;

/** Trolley for the cable ride: origin at the grip bar, which runs along X. */
function addHandle(builder: SurfaceBuilder): void {
  const { dark, red, metal } = COLOUR;
  const skin = rigid(BONE.handle);
  const halfLength = 0.24;
  const bar = [[halfLength, 0], [halfLength, 0.014], [-halfLength, 0.014], [-halfLength, 0]].map(([x, radius]) =>
    Array.from({ length: 10 }, (_, c): Point => {
      const angle = (c / 10) * Math.PI * 2;
      return [x, Math.cos(angle) * radius, Math.sin(angle) * radius];
    }));
  builder.loft(bar, () => dark, skin);
  builder.tube([
    { y: HANDLE_DROP + 0.05, rx: 0.022, rz: 0.05, colour: red },
    { y: HANDLE_DROP - 0.03, rx: 0.026, rz: 0.062, colour: metal },
    { y: HANDLE_DROP - 0.045, rx: 0.012, rz: 0.03, colour: red },
    { y: 0.03, rx: 0.012, rz: 0.018, colour: red },
    { y: -0.018, rx: 0.02, rz: 0.018, colour: red },
  ], 8, skin);
}

export function createBodyGeometry(): BufferGeometry {
  const builder = new SurfaceBuilder();
  addTorso(builder);
  addHead(builder);
  addHandle(builder);
  for (const side of [0, 1] as const) {
    addLeg(builder, side);
    addShoe(builder, side);
    addSleeve(builder, side);
    addHand(builder, side);
  }
  return builder.build();
}
