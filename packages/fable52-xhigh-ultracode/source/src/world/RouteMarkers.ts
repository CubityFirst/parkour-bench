/**
 * Animated wayfinding visuals that are not part of the static level mesh: checkpoint
 * gates (dim before / lit after activation) and the finish beacon.
 *
 * Everything here is light without lights: slim steel pylons (static, merged by
 * `LevelMeshBuilder`) carry self-lit Wayline strips (one unlit mesh), and all soft glow -
 * pylon halos, the finish curtain and the tall finish beam - is a single blended mesh.
 * That is three to four draw calls for the whole route.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  type Vector3,
} from 'three';
import { buildMergedMeshes, disposeGroup } from './LevelMeshBuilder';
import { PALETTE } from './Palette';
import type { AABB, LevelBlueprint, MaterialLibrary, Part, SpawnPoint } from './types';

// --- gate proportions (metres) ----------------------------------------------------------------

const CHECKPOINT_PYLON_HEIGHT = 2.7;
const FINISH_PYLON_HEIGHT = 3.8;
const PYLON_WIDTH = 0.13;
const FOOT_WIDTH = 0.36;
const FOOT_HEIGHT = 0.05;
/** The light strips stand this far proud of the pylon faces, so the two never share a plane. */
const STRIP_PROUD = 0.012;
const STRIP_WIDTH = 0.045;
const STRIP_BOTTOM = 0.3;
const STRIP_TOP_INSET = 0.12;
/** Flat light line on the floor between the pylons. */
const THRESHOLD_DEPTH = 0.07;
const THRESHOLD_HEIGHT = 0.02;
const HALO_HALF_WIDTH = 0.34;

/** Pylons are kept this far inside the trigger box, and gates are never narrower / wider than this. */
const GATE_EDGE_INSET = 0.2;
const GATE_MIN_HALF_WIDTH = 1.1;
const CHECKPOINT_MAX_HALF_WIDTH = 4.5;
const FINISH_MAX_HALF_WIDTH = 6.5;

/** A pylon needs floor under it: tops this far below / above the expected floor still count. */
const FLOOR_SEARCH_DOWN = 1.2;
const FLOOR_SEARCH_UP = 0.45;
const PYLON_SLIDE_STEP = 0.25;
/** A trigger box may start below its floor (so it catches a landing) or this far above it. */
const TRIGGER_ABOVE_FLOOR = 1;
/**
 * Pavers, decking and paint are thin visual-only slabs laid on the floor. Anything up to this
 * tall counts as such a covering: the gate stands on top of it instead of being buried in it.
 */
const COVERING_MAX_HEIGHT = 0.1;
const COVERING_SEAT_TOLERANCE = 0.02;

// --- finish beacon ----------------------------------------------------------------------------

/** Height above the floor and brightness of the beam's vertex rows: it fades out with height. */
const BEAM_PROFILE = [
  [0, 1],
  [6, 0.95],
  [30, 0.8],
  [70, 0.55],
  [120, 0.25],
  [170, 0],
] as const;
const BEAM_CORE_HALF_WIDTH = 0.7;
const BEAM_HALO_HALF_WIDTH = 3.4;
/** The beam widens by this fraction per metre of distance, so it never thins out below a few pixels. */
const BEAM_WIDEN_PER_METRE = 0.006;
/**
 * From close by the beam is never wider than this angle to either side of its axis (as a
 * tangent: 4 degrees). Without the limit its halo spans a fifth of the view from the last roofs
 * and tints whatever stands behind it: a tower beyond the finish then reads as a teal building.
 */
const BEAM_MAX_SPREAD = 0.07;
/** Close to the finish the beam fades down so it does not wash out the last few steps. */
const BEAM_NEAR_METRES = 5;
const BEAM_FULL_METRES = 32;
const BEAM_NEAR_PRESENCE = 0.3;

/** Light curtain between the finish pylons: height above the floor and brightness of its rows. */
const CURTAIN_PROFILE = [
  [0, 1],
  [0.5, 0.56],
  [1.5, 0.24],
  [3.4, 0],
] as const;

/**
 * Strength of each kind of glow, and how quickly strength turns into cover (see the fragment
 * shader): cover = 1 - exp(-strength * GLOW_DENSITY), so 0.2 covers a third and 0.6 two thirds.
 */
const GLOW_DENSITY = 2;
const BEAM_CORE_STRENGTH = 1.7;
const BEAM_HALO_STRENGTH = 0.24;
const CURTAIN_STRENGTH = 0.42;
/** Halo around the light strips of a pylon: checkpoint gates before / after activation, and the finish. */
const HALO_DIM = 0.03;
const HALO_LIT = 0.24;
const HALO_FINISH = 0.5;

// --- animation --------------------------------------------------------------------------------

const ACTIVATION_SECONDS = 0.55;
/** Extra brightness at the middle of the activation fade: the gate flares as it is crossed. */
const ACTIVATION_FLASH = 0.9;
const BREATH_RADIANS_PER_SECOND = 2.3;
const SHIMMER_RADIANS_PER_SECOND = 1.5;

const GLOW_VERTEX_SHADER = /* glsl */ `
attribute float aStrength;
// x: sideways offset in metres (camera-facing strips; 0 on fixed planes),
// y: position across the strip (-1 .. 1), z: shimmer weight, w: 1 on the finish beam.
attribute vec4 aShape;

uniform float uBeamWiden;
uniform float uBeamSpread;
uniform float uBeamPresence;

varying float vStrength;
varying vec3 vShape;
varying float vHeight;

#include <common>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>

void main() {
	vec4 world = modelMatrix * vec4( position, 1.0 );

	// Upright camera-facing strips: move the vertex sideways, at right angles to both the
	// vertical axis and the view direction.
	vec2 toCamera = cameraPosition.xz - world.xz;
	float range = length( toCamera );
	vec2 sideways = vec2( toCamera.y, - toCamera.x ) / max( range, 0.0001 );
	float reach = aShape.x * ( 1.0 + aShape.w * uBeamWiden * range );
	// The beam (only the beam) keeps to a largest angle, whatever its width in metres.
	reach = mix( reach, clamp( reach, - uBeamSpread * range, uBeamSpread * range ), aShape.w );
	world.xz += sideways * reach;

	vec4 mvPosition = viewMatrix * world;
	gl_Position = projectionMatrix * mvPosition;

	vStrength = aStrength * mix( 1.0, uBeamPresence, aShape.w );
	vShape = aShape.yzw;
	vHeight = world.y;

	#include <logdepthbuf_vertex>
	#include <fog_vertex>
}
`;

const GLOW_FRAGMENT_SHADER = /* glsl */ `
uniform float uShimmerPhase;
uniform float uDensity;
uniform vec3 uGlowColor;
uniform vec3 uCoreColor;

varying float vStrength;
varying vec3 vShape;
varying float vHeight;

#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>

void main() {
	#include <logdepthbuf_fragment>

	float across = 1.0 - abs( vShape.x );
	float falloff = across * across * ( 3.0 - 2.0 * across );
	// Slow bands of brightness travelling upward (finish beacon only).
	float shimmer = 1.0 + vShape.y * sin( vHeight * 0.75 - uShimmerPhase );
	float strength = vStrength * falloff * shimmer;

	#ifdef USE_FOG
		#ifdef FOG_EXP2
			float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
		#else
			float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
		#endif
		// Haze swallows light instead of tinting it. The finish beam keeps a share of its
		// strength at any distance: it is the one landmark that must never disappear.
		strength *= 1.0 - fogFactor * mix( 1.0, 0.5, vShape.z );
	#endif

	// This world is bright: sunlit plaster and the peach horizon are close to white, and light
	// added on top of them burns out to white as well. So the glow is not added. It is laid over
	// what is behind it as a film of the pure signal colour, denser where the light is stronger,
	// which keeps the Wayline exactly its own hue against any background.
	float cover = 1.0 - exp( - strength * uDensity );
	// Thin light is the deep signal colour; where it gathers it brightens, so that the core of
	// the beam is lighter than the sky behind it and still reads as light.
	vec3 tint = mix( uGlowColor, uCoreColor, smoothstep( 0.2, 0.7, cover ) );
	// Not tone mapped: the film shows the palette colour itself. Encoded before the premultiply,
	// so the blend happens between display colours, as the "over" operator expects.
	gl_FragColor = vec4( linearToOutputTexel( vec4( tint, 1.0 ) ).rgb * cover, cover );
}
`;

/**
 * The six quads of a box whose corners are numbered by three bits (1: +across, 2: +along, 4: top).
 * The light strips are self-lit and drawn double-sided, so the winding does not matter.
 */
const BOX_QUADS = [0, 1, 3, 2, 4, 5, 7, 6, 0, 1, 5, 4, 2, 3, 7, 6, 0, 2, 6, 4, 1, 3, 7, 5];

/** Unlit geometry with per-vertex colour, collected in plain arrays (built once at start-up). */
class SolidBuilder {
  readonly positions: number[] = [];
  readonly indices: number[] = [];

  get vertexCount(): number {
    return this.positions.length / 3;
  }

  /**
   * Upright box centred on (x, z), spanning `bottom`..`top`. `across` and `along` are its half
   * sizes along the gate's right vector (rightX, rightZ) and along the direction of travel.
   */
  box(x: number, z: number, bottom: number, top: number, across: number, along: number, rightX: number, rightZ: number): void {
    const first = this.vertexCount;
    for (let corner = 0; corner < 8; corner++) {
      const a = corner & 1 ? across : -across;
      const b = corner & 2 ? along : -along;
      // The horizontal forward vector is the right vector turned 90 degrees: (rightZ, -rightX).
      this.positions.push(x + rightX * a + rightZ * b, corner & 4 ? top : bottom, z + rightZ * a - rightX * b);
    }
    for (let quad = 0; quad < BOX_QUADS.length; quad += 4) {
      const a = first + BOX_QUADS[quad];
      const b = first + BOX_QUADS[quad + 1];
      const c = first + BOX_QUADS[quad + 2];
      const d = first + BOX_QUADS[quad + 3];
      this.indices.push(a, b, c, a, c, d);
    }
  }
}

/** Blended glow geometry: vertical strips that turn to face the camera, and fixed planes. */
class GlowBuilder {
  readonly positions: number[] = [];
  readonly shapes: number[] = [];
  /** Brightness factor of each vertex (its place in the element's vertical fade). */
  readonly profile: number[] = [];
  /** Strength of the light at each vertex for the elements that never change (the finish beacon). */
  readonly strength: number[] = [];
  readonly indices: number[] = [];

  get vertexCount(): number {
    return this.profile.length;
  }

  /**
   * A ladder of vertex rows from (leftX, leftZ) to (rightX, rightZ); `rows` gives height and
   * brightness of each rung. `offset` is the sideways camera-facing push of the two rails.
   */
  private ladder(
    leftX: number,
    leftZ: number,
    rightX: number,
    rightZ: number,
    floorY: number,
    rows: ReadonlyArray<readonly [number, number]>,
    offset: number,
    shimmer: number,
    beam: number,
    brightness: number,
  ): void {
    const first = this.vertexCount;
    for (const [height, factor] of rows) {
      for (let side = -1; side <= 1; side += 2) {
        this.positions.push(side < 0 ? leftX : rightX, floorY + height, side < 0 ? leftZ : rightZ);
        // Fixed planes (no offset) are evenly bright across; strips fade toward their rails.
        this.shapes.push(side * offset, offset > 0 ? side : 0, shimmer, beam);
        this.profile.push(factor);
        this.strength.push(factor * brightness);
      }
    }
    for (let row = 0; row < rows.length - 1; row++) {
      const left = first + row * 2;
      this.indices.push(left, left + 1, left + 3, left, left + 3, left + 2);
    }
  }

  /** Camera-facing vertical strip around the axis at (x, z). */
  strip(
    x: number,
    z: number,
    floorY: number,
    rows: ReadonlyArray<readonly [number, number]>,
    halfWidth: number,
    shimmer: number,
    beam: number,
    brightness: number,
  ): void {
    this.ladder(x, z, x, z, floorY, rows, halfWidth, shimmer, beam, brightness);
  }

  /** Fixed vertical plane between two points. */
  curtain(
    leftX: number,
    leftZ: number,
    rightX: number,
    rightZ: number,
    floorY: number,
    rows: ReadonlyArray<readonly [number, number]>,
    shimmer: number,
    brightness: number,
  ): void {
    this.ladder(leftX, leftZ, rightX, rightZ, floorY, rows, 0, shimmer, 0, brightness);
  }
}

/** Where one pylon stands: its signed distance from the gate centre along the right vector, and the floor under it. */
interface PylonSeat {
  offset: number;
  floorY: number;
}

/** Where a gate stands, resolved from a trigger box. */
interface GateLayout {
  x: number;
  z: number;
  floorY: number;
  yaw: number;
  /** Unit vector along the gate (the player's right when running through it). */
  rightX: number;
  rightZ: number;
  /** Half the width the gate has when nothing is in its way. */
  halfWidth: number;
  /** The left and right pylon, or null when there is no floor here to stand a gate on. */
  pylons: readonly [PylonSeat, PylonSeat] | null;
}

/** Vertex ranges of one checkpoint gate in the strip and glow meshes, and its animation state. */
interface Gate {
  stripStart: number;
  stripEnd: number;
  glowStart: number;
  glowEnd: number;
  /** 0 = not reached yet, 1 = reached; eased over `ACTIVATION_SECONDS`. */
  level: number;
}

function partBounds(part: Part): AABB {
  return {
    minX: part.x - part.sx / 2,
    maxX: part.x + part.sx / 2,
    minY: part.y - part.sy / 2,
    maxY: part.y + part.sy / 2,
    minZ: part.z - part.sz / 2,
    maxZ: part.z + part.sz / 2,
  };
}

/** Every box the player can stand on: used to seat the pylons on real floor. */
function collectSolids(blueprint: LevelBlueprint): AABB[] {
  const solids: AABB[] = [...blueprint.colliders];
  for (const part of blueprint.parts) {
    if (part.collide && part.shape === 'box') solids.push(partBounds(part));
  }
  return solids;
}

/** Thin visual-only slabs that may lie on the floor under a gate (see `COVERING_MAX_HEIGHT`). */
function collectCoverings(blueprint: LevelBlueprint): AABB[] {
  const coverings: AABB[] = [];
  for (const part of blueprint.parts) {
    if (part.collide || part.shape !== 'box' || part.sy > COVERING_MAX_HEIGHT) continue;
    if (part.rotX || part.rotY || part.rotZ) continue;
    coverings.push(partBounds(part));
  }
  return coverings;
}

/** The coverings that lie on a floor of height `floorY`. */
function coveringsOn(coverings: readonly AABB[], floorY: number): AABB[] {
  return coverings.filter(
    (box) => box.minY <= floorY + COVERING_SEAT_TOLERANCE && box.maxY > floorY && box.maxY <= floorY + COVERING_MAX_HEIGHT,
  );
}

/** Height of the surface one sees at (x, z): the top of the covering there, or the bare floor. */
function surfaceHeightAt(onFloor: readonly AABB[], x: number, z: number, floorY: number): number {
  let surfaceY = floorY;
  for (const box of onFloor) {
    if (x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ && box.maxY > surfaceY) surfaceY = box.maxY;
  }
  return surfaceY;
}

/**
 * Height of the floor at (x, z) close to `expectedY`, or null when the spot hangs over a drop
 * or is taken up by something a pylon of `clearance` metres cannot stand in (a wall, a machine).
 */
function floorHeightAt(solids: readonly AABB[], x: number, z: number, expectedY: number, clearance: number): number | null {
  let floorY: number | null = null;
  for (const box of solids) {
    if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) continue;
    if (box.maxY > expectedY + FLOOR_SEARCH_UP) {
      if (box.minY < expectedY + clearance) return null;
      continue;
    }
    if (box.maxY >= expectedY - FLOOR_SEARCH_DOWN && (floorY === null || box.maxY > floorY)) floorY = box.maxY;
  }
  return floorY;
}

/**
 * The floor a trigger box belongs to when no respawn point tells: the solid top near the bottom
 * of the box that covers the largest share of its footprint.
 */
function dominantFloorY(solids: readonly AABB[], trigger: AABB): number {
  let floorY = trigger.minY;
  let largestArea = 0;
  for (const box of solids) {
    if (box.maxY < trigger.minY - FLOOR_SEARCH_DOWN || box.maxY > trigger.minY + TRIGGER_ABOVE_FLOOR) continue;
    const overlapX = Math.min(box.maxX, trigger.maxX) - Math.max(box.minX, trigger.minX);
    const overlapZ = Math.min(box.maxZ, trigger.maxZ) - Math.max(box.minZ, trigger.minZ);
    if (overlapX <= 0 || overlapZ <= 0 || overlapX * overlapZ <= largestArea) continue;
    largestArea = overlapX * overlapZ;
    floorY = box.maxY;
  }
  return floorY;
}

/**
 * Lays a gate across `trigger`, facing `yaw`: centred on the box, as wide as the box is across
 * the direction of travel, with each pylon slid inward until it stands on solid floor. A pylon
 * is never left hanging in the air: without floor for both of them there is no gate.
 */
function layoutGate(
  solids: readonly AABB[],
  trigger: AABB,
  yaw: number,
  floorHintY: number | null,
  maxHalfWidth: number,
  pylonHeight: number,
): GateLayout {
  const x = (trigger.minX + trigger.maxX) / 2;
  const z = (trigger.minZ + trigger.maxZ) / 2;
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  // The respawn point stands on the checkpoint's floor, which makes it the best height hint.
  // Without one, take the floor that fills most of the trigger's footprint.
  const expectedY =
    floorHintY !== null && floorHintY >= trigger.minY - 1 && floorHintY <= trigger.maxY
      ? floorHintY
      : dominantFloorY(solids, trigger);
  const centreFloorY = floorHeightAt(solids, x, z, expectedY, pylonHeight);
  const searchY = centreFloorY ?? expectedY;

  // Half extent of the box projected onto the gate's own axis (exact for axis-aligned gates).
  const projected = (Math.abs(rightX) * (trigger.maxX - trigger.minX) + Math.abs(rightZ) * (trigger.maxZ - trigger.minZ)) / 2;
  const halfWidth = Math.min(maxHalfWidth, Math.max(GATE_MIN_HALF_WIDTH, projected - GATE_EDGE_INSET));

  const seat = (side: number): PylonSeat | null => {
    // Slide inward from the edge of the trigger - past its middle if need be, because a trigger
    // that overhangs the roof edge has its middle close to that edge - but stop where the other
    // pylon could no longer keep a doorway's distance.
    const innermost = 2 * GATE_MIN_HALF_WIDTH - halfWidth;
    for (let distance = halfWidth; distance >= innermost - 1e-6; distance -= PYLON_SLIDE_STEP) {
      const offset = distance * side;
      const found = floorHeightAt(solids, x + rightX * offset, z + rightZ * offset, searchY, pylonHeight);
      if (found !== null) return { offset, floorY: found };
    }
    return null;
  };
  const left = seat(-1);
  const right = seat(1);
  const pylons =
    left && right && right.offset - left.offset >= 2 * GATE_MIN_HALF_WIDTH - 1e-6 ? ([left, right] as const) : null;
  return { x, z, floorY: centreFloorY ?? pylons?.[0].floorY ?? expectedY, yaw, rightX, rightZ, halfWidth, pylons };
}

/** The finish box has no facing of its own: the gate is set square to the run-up from the last checkpoint. */
function finishYaw(finish: AABB, from: SpawnPoint): number {
  const deltaX = (finish.minX + finish.maxX) / 2 - from.x;
  const deltaZ = (finish.minZ + finish.maxZ) / 2 - from.z;
  if (Math.abs(deltaX) > Math.abs(deltaZ)) return deltaX < 0 ? Math.PI / 2 : -Math.PI / 2;
  return deltaZ <= 0 ? 0 : Math.PI;
}

function scaled(hex: number, brightness: number): Color {
  return new Color(hex).multiplyScalar(brightness);
}

export class RouteMarkers {
  readonly group = new Group();

  private readonly posts: Group;
  private readonly stripMesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly glowMesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly stripColors: BufferAttribute;
  private readonly glowStrength: BufferAttribute;
  private readonly glowProfile: Float32Array;
  private readonly gates: Gate[] = [];
  private readonly finishX: number;
  private readonly finishZ: number;
  private reachedIndex = -1;

  // Linear-light colours of the light strips, before and after activation.
  private readonly stripDim = scaled(PALETTE.accentDeep, 0.42);
  private readonly stripLit = scaled(PALETTE.accentBright, 0.9);

  constructor(blueprint: LevelBlueprint, materials: MaterialLibrary) {
    this.group.name = 'route-markers';
    const solids = collectSolids(blueprint);
    const coverings = collectCoverings(blueprint);
    const postParts: Part[] = [];
    const strips = new SolidBuilder();
    const glow = new GlowBuilder();

    /** Adds the two pylons of a gate (the caller records the vertex ranges they take up). */
    const addPylons = (layout: GateLayout, height: number, haloBrightness: number): void => {
      const halfPost = PYLON_WIDTH / 2;
      for (const seat of layout.pylons ?? []) {
        const x = layout.x + layout.rightX * seat.offset;
        const z = layout.z + layout.rightZ * seat.offset;
        const floorY = surfaceHeightAt(coveringsOn(coverings, seat.floorY), x, z, seat.floorY);
        postParts.push(
          { shape: 'box', x, y: floorY + height / 2, z, sx: PYLON_WIDTH, sy: height, sz: PYLON_WIDTH, rotY: layout.yaw, mat: 'metalDark' },
          { shape: 'box', x, y: floorY + FOOT_HEIGHT / 2, z, sx: FOOT_WIDTH, sy: FOOT_HEIGHT, sz: FOOT_WIDTH, rotY: layout.yaw, mat: 'metalDark' },
        );
        // Two crossed slats put a light line on each of the pylon's four faces.
        const bottom = floorY + STRIP_BOTTOM;
        const top = floorY + height - STRIP_TOP_INSET;
        const proud = halfPost + STRIP_PROUD;
        strips.box(x, z, bottom, top, proud, STRIP_WIDTH / 2, layout.rightX, layout.rightZ);
        strips.box(x, z, bottom, top, STRIP_WIDTH / 2, proud, layout.rightX, layout.rightZ);
        const haloRows = [
          [STRIP_BOTTOM - 0.35, 0],
          [STRIP_BOTTOM + 0.2, 1],
          [height - STRIP_TOP_INSET - 0.2, 1],
          [height - STRIP_TOP_INSET + 0.35, 0],
        ] as const;
        glow.strip(x, z, floorY, haloRows, HALO_HALF_WIDTH, 0, 0, haloBrightness);
      }
    };

    /** Adds the light line on the floor between the pylons, where one level floor joins them. */
    const addThreshold = (layout: GateLayout): void => {
      if (!layout.pylons) return;
      const [left, right] = layout.pylons;
      const floorY = left.floorY;
      const middle = (left.offset + right.offset) / 2;
      // Pylons on two roofs of equal height would otherwise get a line across the gap between them.
      const middleFloorY = floorHeightAt(solids, layout.x + layout.rightX * middle, layout.z + layout.rightZ * middle, floorY, 0);
      if (middleFloorY === null || Math.abs(middleFloorY - floorY) > 0.01 || Math.abs(right.floorY - floorY) > 0.01) return;

      // The line steps up onto pavers and decking instead of running underneath them: cut it
      // wherever it crosses the outline of a floor covering and lay each piece on what is there.
      const onFloor = coveringsOn(coverings, floorY);
      const from = left.offset + FOOT_WIDTH / 2;
      const to = right.offset - FOOT_WIDTH / 2;
      const cuts = [from, to];
      for (const box of onFloor) {
        if (Math.abs(layout.rightX) > 1e-6) cuts.push((box.minX - layout.x) / layout.rightX, (box.maxX - layout.x) / layout.rightX);
        if (Math.abs(layout.rightZ) > 1e-6) cuts.push((box.minZ - layout.z) / layout.rightZ, (box.maxZ - layout.z) / layout.rightZ);
      }
      const stops = cuts
        .filter((offset) => offset >= from && offset <= to)
        .sort((a, b) => a - b)
        // Edges that coincide would otherwise yield pieces of no length.
        .filter((offset, index, sorted) => index === 0 || offset - sorted[index - 1] > 1e-4);
      if (stops.length < 2) return;
      const surfaceBetween = (a: number, b: number): number => {
        const offset = (a + b) / 2;
        return surfaceHeightAt(onFloor, layout.x + layout.rightX * offset, layout.z + layout.rightZ * offset, floorY);
      };
      let pieceStart = from;
      let pieceY = surfaceBetween(stops[0], stops[1]);
      for (let index = 1; index < stops.length; index++) {
        const isLast = index === stops.length - 1;
        const nextY = isLast ? pieceY : surfaceBetween(stops[index], stops[index + 1]);
        if (!isLast && nextY === pieceY) continue;
        const centre = (pieceStart + stops[index]) / 2;
        strips.box(
          layout.x + layout.rightX * centre,
          layout.z + layout.rightZ * centre,
          pieceY + 0.004,
          pieceY + THRESHOLD_HEIGHT,
          (stops[index] - pieceStart) / 2,
          THRESHOLD_DEPTH / 2,
          layout.rightX,
          layout.rightZ,
        );
        pieceStart = stops[index];
        pieceY = nextY;
      }
    };

    for (const checkpoint of blueprint.checkpoints) {
      const layout = layoutGate(
        solids,
        checkpoint.trigger,
        checkpoint.respawn.yaw,
        checkpoint.respawn.y,
        CHECKPOINT_MAX_HALF_WIDTH,
        CHECKPOINT_PYLON_HEIGHT,
      );
      const gate: Gate = { stripStart: strips.vertexCount, stripEnd: 0, glowStart: glow.vertexCount, glowEnd: 0, level: 0 };
      addPylons(layout, CHECKPOINT_PYLON_HEIGHT, 0);
      addThreshold(layout);
      gate.stripEnd = strips.vertexCount;
      gate.glowEnd = glow.vertexCount;
      this.gates.push(gate);
    }

    // --- finish: a taller gate that is always lit, a curtain of light across it and the beam ---
    const finishStripStart = strips.vertexCount;
    const lastCheckpoint = blueprint.checkpoints[blueprint.checkpoints.length - 1];
    const finish = layoutGate(
      solids,
      blueprint.finish,
      finishYaw(blueprint.finish, lastCheckpoint?.respawn ?? blueprint.spawn),
      null,
      FINISH_MAX_HALF_WIDTH,
      FINISH_PYLON_HEIGHT,
    );
    // The curtain and the beam exist even where no pylons could be placed: the finish is never unmarked.
    const curtainLeft = finish.pylons?.[0].offset ?? -finish.halfWidth;
    const curtainRight = finish.pylons?.[1].offset ?? finish.halfWidth;
    const beamOffset = (curtainLeft + curtainRight) / 2;
    this.finishX = finish.x + finish.rightX * beamOffset;
    this.finishZ = finish.z + finish.rightZ * beamOffset;
    // The light rises from whatever covers the floor at the middle of the gate (decking, paint).
    const finishBaseY = surfaceHeightAt(coveringsOn(coverings, finish.floorY), this.finishX, this.finishZ, finish.floorY);
    addPylons(finish, FINISH_PYLON_HEIGHT, HALO_FINISH);
    addThreshold(finish);
    glow.curtain(
      finish.x + finish.rightX * curtainLeft,
      finish.z + finish.rightZ * curtainLeft,
      finish.x + finish.rightX * curtainRight,
      finish.z + finish.rightZ * curtainRight,
      finishBaseY,
      CURTAIN_PROFILE,
      0.22,
      CURTAIN_STRENGTH,
    );
    glow.strip(this.finishX, this.finishZ, finishBaseY, BEAM_PROFILE, BEAM_CORE_HALF_WIDTH, 0.14, 1, BEAM_CORE_STRENGTH);
    glow.strip(this.finishX, this.finishZ, finishBaseY, BEAM_PROFILE, BEAM_HALO_HALF_WIDTH, 0.14, 1, BEAM_HALO_STRENGTH);

    // --- meshes ---
    this.posts = buildMergedMeshes(postParts, materials, { name: 'route-marker-posts' });

    const stripGeometry = new BufferGeometry();
    this.stripColors = new BufferAttribute(new Float32Array(strips.vertexCount * 3), 3);
    stripGeometry.setAttribute('position', new BufferAttribute(new Float32Array(strips.positions), 3));
    stripGeometry.setAttribute('color', this.stripColors);
    stripGeometry.setIndex(strips.indices);
    stripGeometry.computeBoundingSphere();
    const finishStrip = scaled(PALETTE.accentBright, 1.1);
    for (let vertex = finishStripStart; vertex < strips.vertexCount; vertex++) {
      this.stripColors.setXYZ(vertex, finishStrip.r, finishStrip.g, finishStrip.b);
    }
    this.stripMesh = new Mesh(stripGeometry, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
    this.stripMesh.name = 'route-marker-lights';
    this.stripMesh.matrixAutoUpdate = false;

    const glowGeometry = new BufferGeometry();
    this.glowStrength = new BufferAttribute(new Float32Array(glow.strength), 1);
    this.glowProfile = new Float32Array(glow.profile);
    glowGeometry.setAttribute('position', new BufferAttribute(new Float32Array(glow.positions), 3));
    glowGeometry.setAttribute('aShape', new BufferAttribute(new Float32Array(glow.shapes), 4));
    glowGeometry.setAttribute('aStrength', this.glowStrength);
    glowGeometry.setIndex(glow.indices);
    const glowMaterial = new ShaderMaterial({
      name: 'route-marker-glow',
      uniforms: UniformsUtils.merge([
        UniformsLib.fog,
        {
          uBeamWiden: { value: BEAM_WIDEN_PER_METRE },
          uBeamSpread: { value: BEAM_MAX_SPREAD },
          uBeamPresence: { value: 1 },
          uShimmerPhase: { value: 0 },
          uDensity: { value: GLOW_DENSITY },
          uGlowColor: { value: new Color(PALETTE.accent) },
          uCoreColor: { value: new Color(PALETTE.accentBright) },
        },
      ]),
      vertexShader: GLOW_VERTEX_SHADER,
      fragmentShader: GLOW_FRAGMENT_SHADER,
      fog: true,
      transparent: true,
      // Premultiplied "over" blending: the film of light covers what is behind it by its alpha.
      premultipliedAlpha: true,
      depthWrite: false,
      side: DoubleSide,
    });
    this.glowMesh = new Mesh(glowGeometry, glowMaterial);
    this.glowMesh.name = 'route-marker-glow';
    this.glowMesh.matrixAutoUpdate = false;
    // The strips are widened toward the camera in the vertex shader, so the stored bounds do not
    // describe them; the mesh is one draw call and the beam is in view almost all the time anyway.
    this.glowMesh.frustumCulled = false;

    this.group.add(this.posts, this.stripMesh, this.glowMesh);
    this.repaintAll();
  }

  private repaintAll(): void {
    for (const gate of this.gates) this.paintGate(gate, 0, 0);
    this.stripColors.needsUpdate = true;
    this.glowStrength.needsUpdate = true;
  }

  /** `reachedIndex` is the latest activated checkpoint (-1 = none yet). */
  setProgress(reachedIndex: number): void {
    if (reachedIndex === this.reachedIndex) return;
    this.reachedIndex = reachedIndex;
    // Drop the beckoning tint of whichever gate was next; `update` fades the rest from here.
    this.repaintAll();
  }

  /** @param time seconds since start, for pulsing animation */
  update(dt: number, time: number, cameraPosition: Vector3): void {
    // The next gate to reach breathes slowly; everything else is steady.
    const breath = 0.5 + 0.5 * Math.sin(time * BREATH_RADIANS_PER_SECOND);
    let repainted = false;
    for (let index = 0; index < this.gates.length; index++) {
      const gate = this.gates[index];
      const target = index <= this.reachedIndex ? 1 : 0;
      const isNext = index === this.reachedIndex + 1;
      if (gate.level === target && !isNext) continue;
      const step = dt / ACTIVATION_SECONDS;
      gate.level = target > gate.level ? Math.min(target, gate.level + step) : Math.max(target, gate.level - step);
      this.paintGate(gate, isNext ? 1 : 0, breath);
      repainted = true;
    }
    if (repainted) {
      this.stripColors.needsUpdate = true;
      this.glowStrength.needsUpdate = true;
    }

    const uniforms = this.glowMesh.material.uniforms;
    uniforms.uShimmerPhase.value = (time * SHIMMER_RADIANS_PER_SECOND) % (Math.PI * 2);
    const distance = Math.hypot(cameraPosition.x - this.finishX, cameraPosition.z - this.finishZ);
    const approach = Math.min(1, Math.max(0, (distance - BEAM_NEAR_METRES) / (BEAM_FULL_METRES - BEAM_NEAR_METRES)));
    uniforms.uBeamPresence.value = BEAM_NEAR_PRESENCE + (1 - BEAM_NEAR_PRESENCE) * approach * approach * (3 - 2 * approach);
  }

  dispose(): void {
    disposeGroup(this.posts);
    this.stripMesh.geometry.dispose();
    this.stripMesh.material.dispose();
    this.glowMesh.geometry.dispose();
    this.glowMesh.material.dispose();
    this.group.clear();
    this.group.removeFromParent();
  }

  /**
   * Writes the colours of one gate for its current `level`. `beckon` (0 or 1) marks the next
   * gate on the route, whose light swells and fades with `breath` (0..1) to draw the eye.
   */
  private paintGate(gate: Gate, beckon: number, breath: number): void {
    // The flash peaks halfway through the fade and is gone when the gate settles.
    const flash = 1 + Math.sin(Math.PI * gate.level) * ACTIVATION_FLASH;
    const stripMix = Math.max(gate.level, beckon * (0.12 + 0.16 * breath));
    const haloMix = Math.max(gate.level, beckon * (0.1 + 0.34 * breath));

    const { stripDim, stripLit } = this;
    const stripR = (stripDim.r + (stripLit.r - stripDim.r) * stripMix) * flash;
    const stripG = (stripDim.g + (stripLit.g - stripDim.g) * stripMix) * flash;
    const stripB = (stripDim.b + (stripLit.b - stripDim.b) * stripMix) * flash;
    for (let vertex = gate.stripStart; vertex < gate.stripEnd; vertex++) {
      this.stripColors.setXYZ(vertex, stripR, stripG, stripB);
    }

    const halo = (HALO_DIM + (HALO_LIT - HALO_DIM) * haloMix) * flash;
    for (let vertex = gate.glowStart; vertex < gate.glowEnd; vertex++) {
      this.glowStrength.setX(vertex, halo * this.glowProfile[vertex]);
    }
  }
}
