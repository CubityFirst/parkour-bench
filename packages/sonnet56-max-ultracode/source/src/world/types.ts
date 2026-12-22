/**
 * Level data model. Pure data: no three.js, no DOM, so the simulation and tests can use it in Node.
 *
 * Every collidable object is an axis-aligned box (`Solid`). The renderer derives visuals from the same
 * boxes, so what the player sees is what the player collides with. Purely decorative objects are `Prop`s
 * and never collide.
 */
import type { Vec3 } from '../core/math.ts';

export type SolidKind =
  | 'building' // tall building body reaching down to street level; the top face is a playable roof
  | 'parapet' // low rim on a roof edge (walked over automatically)
  | 'duct' // chest-low ventilation duct to vault or jump
  | 'gate' // overhead ductwork block with a gap underneath: slide through
  | 'post' // support column
  | 'unit' // air-conditioning / machinery block
  | 'wall' // free-standing or adjoining wall slab (wall-run surface when `runnable`)
  | 'billboard' // billboard slab that closes off a corner and signals the turn
  | 'stairhouse' // rooftop access hut with a red door on `face`
  | 'rail' // thin safety railing
  | 'ledge' // raised block with a grabbable edge
  | 'barrier'; // collision only, never drawn: gives a decorative handrail its substance

/** Which side of a box something is drawn on. North = -Z, South = +Z, East = +X, West = -X. */
export type Face = 'north' | 'south' | 'east' | 'west';

export type SolidColor = 'white' | 'gray' | 'red' | 'dark';

export interface Solid {
  id: number;
  kind: SolidKind;
  min: Vec3;
  max: Vec3;
  color: SolidColor;
  /** Vertical faces support wall running. */
  runnable?: boolean;
  /** Never grabbed as a ledge. */
  noMantle?: boolean;
  /** Never vaulted. */
  noVault?: boolean;
  /** Face used by stairhouse doors and billboard artwork. */
  face?: Face;
  /** Facade / artwork variation index chosen by the level author. */
  variant?: number;
}

export interface Volume {
  min: Vec3;
  max: Vec3;
}

export interface Zipline {
  id: number;
  /** Start of the cable (higher end). */
  from: Vec3;
  /** End of the cable. */
  to: Vec3;
}

export interface Checkpoint {
  /** 0 is the start. */
  index: number;
  /** Section name shown in the HUD from this checkpoint on. */
  name: string;
  spawn: Vec3;
  yaw: number;
  trigger: Volume;
}

export interface HintZone {
  id: string;
  volume: Volume;
  /** Plain text. Key names are written in [brackets] and rendered as key caps, e.g. "[Shift] Sprint". */
  text: string;
}

/**
 * Decorations. Positions are world space; `yaw` follows the camera convention (0 faces -Z).
 * None of them collide, so they must never look like solid obstacles the player could walk through.
 */
export type Prop =
  /** Pole with a small waving pennant; `pos` is the foot of the pole. */
  | { type: 'flag'; pos: Vec3; yaw: number; height: number; color: 'red' | 'orange' }
  /** Cylindrical pipe run between two points. */
  | { type: 'pipe'; from: Vec3; to: Vec3; radius: number; color: SolidColor }
  /** Thin antenna mast with a few crossbars; `pos` is the foot. */
  | { type: 'antenna'; pos: Vec3; height: number; color: SolidColor }
  /** Flat floor grating lying on a roof. `pos` is its centre on the roof surface. */
  | { type: 'grate'; pos: Vec3; width: number; depth: number }
  /** Painted runway stripe on the floor pointing along `yaw`, centred on `pos`. */
  | { type: 'stripe'; pos: Vec3; yaw: number; length: number; width: number }
  /** Painted chevron arrows on the floor pointing along `yaw`. */
  | { type: 'arrow'; pos: Vec3; yaw: number; size: number }
  /** Painted chevron arrow on a wall face, lying in the plane of that face. */
  | { type: 'wallArrow'; pos: Vec3; yaw: number; face: Face; size: number }
  /**
   * Thin painted band on the far edge of a take-off lip, so the drop beyond it reads. `pos` is the centre
   * of that edge on top of the lip, `yaw` points out over the drop, `length` runs along the edge.
   */
  | { type: 'lipTrim'; pos: Vec3; yaw: number; length: number }
  /** Tilted red springboard wedge rising along `yaw`; `pos` is the centre of its footprint on the roof. */
  | { type: 'springboard'; pos: Vec3; yaw: number; width: number; length: number }
  /** The finish arch: two posts and a banner spanning `width`, crossed along `yaw`. */
  | { type: 'finishGate'; pos: Vec3; yaw: number; width: number }
  /** Anchor frame holding a zipline end; `pos` is the foot on the roof, `height` reaches the cable. */
  | { type: 'cableAnchor'; pos: Vec3; yaw: number; height: number }
  /** The distant landmark tower the courier is heading for. `pos` is its base at street level. */
  | { type: 'beacon'; pos: Vec3; height: number }
  /** Small rooftop vent cap / mushroom vent, purely decorative and ankle height. */
  | { type: 'vent'; pos: Vec3; size: number };

export interface LevelDefinition {
  name: string;
  solids: Solid[];
  props: Prop[];
  ziplines: Zipline[];
  /** Jumping while standing inside one of these launches the player higher. */
  springboards: Volume[];
  checkpoints: Checkpoint[];
  finish: Volume;
  hints: HintZone[];
  /** Street level far below; used by the renderer and as the absolute kill height. */
  streetY: number;
}
