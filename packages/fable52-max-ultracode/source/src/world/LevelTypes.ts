/**
 * Course data model. Pure data shared by collision, rendering, checkpoints and the course check.
 *
 * World axes: +X east, +Y up, +Z south (so north is -Z). Units are metres.
 * Everything solid is an axis-aligned box, and every solid is drawn: what you see is what you
 * collide with (no invisible walls).
 *
 * This file is also the contract between the course (which only writes data) and the renderer
 * (which decides how that data looks). The tables below say what each value means on screen.
 */
import type { AABB, Vec3 } from '../core/math';
import type { SurfaceType } from '../player/PlayerTypes';

/**
 * Colour slot. Actual colours live in the palette.
 *
 *  base    bone on vertical faces; roof-deck celadon on walkable top faces
 *  alt     a lighter bone (plinths, copings, plain blocks)
 *  dark    ink: thin linework, door leaves, posts
 *  metal   sage: rooftop plant (ducts, units, pipes)
 *  signal  Service Magenta, RESERVED for the marked line: things the player runs along, goes
 *          over, slides under, launches from or arrives at. Never use it for anything else.
 *  white   Route White: the marks painted on signal surfaces, and nothing else
 *  glass   opaque bottle-green glazing
 */
export type Tone = 'base' | 'alt' | 'dark' | 'metal' | 'signal' | 'white' | 'glass';

/**
 * What a solid is. Decides how it is drawn; collision is always the box itself.
 *
 *  kind      drawn as                                                              default tone
 *  --------  --------------------------------------------------------------------  ------------
 *  building  tower mass reaching far down into the haze: a facade on its sides     base
 *            (see SolidStyle), a blank crown band and a coping line at the top,
 *            and roof deck on its top face
 *  deck      thin slab (bridge, catwalk, platform, awning): roof deck on top,      base
 *            a light edge, a dark underside
 *  wall      free-standing wall or rooftop structure (stair core, plant room,      base
 *            plinth); a top face at least 1.2 m wide both ways is roof deck
 *  parapet   low wall along a roof edge, with a coping line                        base
 *  duct      rectangular ventilation duct run with flanged joints                  metal
 *  unit      air-handling unit: louvred sides, a fan well on top                   metal
 *  block     plain low plinth made to be vaulted                                   alt
 *  rail      open railing: posts and two bars inside the box                       dark
 *  pipe      a cylinder along the box's longest axis                               metal
 *  panel     flat board mounted on a wall (wall-run surface, cladding)             signal
 *  door      door leaf with a frame, set against a wall                            dark
 *  support   leg, post, strut, bracket, mast pole                                  dark
 *  glass     glazed screen                                                         glass
 *  step      one tread of a stair                                                  base
 *  totem     a stop's marker pillar, with a white cap carrying `text`              signal
 *  mast      antenna mast: a square pole exactly filling the box, plus thin        dark
 *            cross-arms and a lamp near the top that do not collide (keep the box
 *            at least 6 m tall so they are out of reach)
 */
export type SolidKind =
  | 'building'
  | 'deck'
  | 'wall'
  | 'parapet'
  | 'duct'
  | 'unit'
  | 'block'
  | 'rail'
  | 'pipe'
  | 'panel'
  | 'door'
  | 'support'
  | 'glass'
  | 'step'
  | 'totem'
  | 'mast';

/**
 * Finish variant of a solid.
 *
 * Facades, for `building` and `wall` solids that are not in the signal tone:
 *  comb   unbroken vertical pinstripe windows (default for `building`)
 *  grid   square coffered windows
 *  sheet  all glass (same as tone 'glass')
 *  blank  plain panels (default for `wall`; also the right choice for any building face the
 *         player runs right beside, so nothing strobes past the camera)
 *
 * Route marks, for solids in the signal tone: the Route White mark painted on the magenta.
 * The pattern is the verb.
 *  along  dashes parallel to the long horizontal axis: run ALONG this (default for `panel`)
 *  over   one bar wrapped around the top: go OVER this (default for `block`)
 *  under  a fringe of ticks hanging from the lower edge: go UNDER this (default for `duct`)
 *  ring   a ring on each large face: go THROUGH here or ARRIVE here (default for `door`)
 *  plain  no mark (default for every other kind, including `totem`, which has its own cap)
 */
export type SolidStyle = 'comb' | 'grid' | 'sheet' | 'blank' | 'along' | 'over' | 'under' | 'ring' | 'plain';

export interface Solid extends AABB {
  /** Index in `LevelData.solids`. */
  id: number;
  kind: SolidKind;
  tone: Tone;
  /** Footstep / landing sound of this solid's faces. */
  surface: SurfaceType;
  /** Side faces accept wall runs (only meaningful if the solid is tall enough). */
  wallRun: boolean;
  /** Top edge can be grabbed, climbed onto or vaulted over. */
  climbable: boolean;
  /** False for collision helpers hidden under another solid's drawing that fills the same space. */
  visible: boolean;
  /** Facade or route mark; the default depends on the kind and tone (see SolidStyle). */
  style?: SolidStyle;
  /** Lettering carried by the solid: the stop number on a totem. */
  text?: string;
  /** Checkpoint id this solid belongs to (a stop's totem). */
  stop?: number;
  /** Label for debugging and tests. */
  name?: string;
}

export interface SpawnPoint {
  /** Feet centre. */
  pos: Vec3;
  /** Facing. Yaw 0 looks toward -Z (north); positive yaw turns left. */
  yaw: number;
}

export interface Checkpoint {
  /** Index in `LevelData.checkpoints`. Checkpoint 0 is the start of the course. */
  id: number;
  /** Short name shown in the checkpoint notification. */
  name: string;
  /** Touching this volume activates the checkpoint. */
  trigger: AABB;
  /** Where the player reappears. */
  spawn: SpawnPoint;
  /** While this checkpoint is the active one, falling below this height respawns the player. */
  killY: number;
}

export interface FinishLine {
  /** Touching this volume completes the course. */
  trigger: AABB;
  /** Centre of the finish marker at roof level, and the direction in which it is crossed. */
  pos: Vec3;
  yaw: number;
}

/**
 * A move a hint can teach:
 *  move     walking off the spot            sprint   reaching sprint speed
 *  jump     a jump                          slide    starting a slide
 *  vault    a vault with E                  climb    pulling up onto a ledge
 *  wallrun  a wall run held for half a second or more
 */
export type HintMove = 'move' | 'sprint' | 'jump' | 'slide' | 'vault' | 'wallrun' | 'climb';

/** Contextual control hint shown while the player stands in the volume. */
export interface HintZone {
  trigger: AABB;
  /** Key caps to show, e.g. ['Shift'], ['C', 'Ctrl'], ['Space']. */
  keys: string[];
  /** The keys are alternatives, any one of which does it (C or Ctrl); without it they are pressed together (Space with W). */
  either?: boolean;
  /** Short instruction, e.g. 'Sprint'. */
  text: string;
  /**
   * The move this hint teaches. The hint is retired for the rest of the run once the player
   * performs that move after having entered the zone (not necessarily inside it: a wall run
   * begins after the take-off), so a hint never nags someone who has just shown they know the
   * move. Without it the hint shows whenever the player is in the zone.
   */
  until?: HintMove;
  /**
   * Show only after the player has fallen (or pressed R) at least this many times since reaching
   * the stop they are sent back to: help that appears only for those who need it.
   */
  afterFalls?: number;
}

/**
 * Paint patterns for `marking` decor. Paint is a box at most 0.03 m thick hugging a surface; its
 * thinnest axis is the surface normal (thin in Y: on a deck; thin in X or Z: on a wall).
 *
 *  band    the whole box filled
 *  dashes  dashes along the box's longer in-plane axis, 3.6 m on and 1.2 m off
 *  keys    short bars side by side across the box, each pointing along `yaw` (the white teeth
 *          of a launch threshold)
 *  ring    a ring inscribed in the box
 *  disc    a filled circle inscribed in the box
 *  cross   a plus sign inscribed in the box
 *
 * Tones: 'signal' and 'white' are route paint. 'base' is the city's own quiet tone-on-tone
 * paint (joints, numerals, pads), drawn slightly darker than the surface it lies on. 'glass' with
 * `band` is a flush skylight.
 */
export type MarkingStyle = 'band' | 'dashes' | 'keys' | 'ring' | 'disc' | 'cross';

/**
 * Scenery kinds. Decor NEVER collides, so anything with volume must be out of the player's reach
 * (on a background roof, beyond a gap, or on top of something that cannot be climbed); whatever
 * the player can touch has to be a solid instead.
 *
 *  marking  flat paint (see MarkingStyle); `style` is a MarkingStyle
 *  label    flat lettering or numerals filling the box (uses `text`), read facing `yaw`
 *  mast     slim antenna mast filling the box: a pole with a few short cross-arms
 *  tank     vertical drum filling the box
 *  line     thin straight cable or stay from `from` to `to`
 *  light    small fitting (an obstruction lamp on a mast top)
 *  custom   a set piece named by `style`:
 *             'terminus-disc'  the white disc and the white line running down from it on a face
 *                              of the terminus; the box is the square that holds the disc,
 *                              flat against the face, and `yaw` is the way the face looks
 */
export type DecorKind = 'marking' | 'label' | 'mast' | 'tank' | 'line' | 'light' | 'custom';

export interface Decor {
  kind: DecorKind;
  /** World-space bounds. Paint is a thin box lying on (deck) or against (wall) its surface. */
  box: AABB;
  tone: Tone;
  /** A MarkingStyle for `marking`; the set-piece name for `custom`. */
  style?: string;
  text?: string;
  /**
   * Direction the item faces, or for deck paint the direction of travel it is read from.
   * A yaw: 0 faces -Z (north), positive turns left, like every other yaw in the game.
   */
  yaw?: number;
  /** End points for `line`. */
  from?: Vec3;
  to?: Vec3;
  /** Line width in metres of a `ring` or `cross` marking (default: a tenth of the box's width). */
  stroke?: number;
  /**
   * Checkpoint id this item belongs to. The renderer shows it in its "reached" state once that
   * stop has been reached (a stop's deck ring fills in to a disc).
   */
  stop?: number;
}

/** How the bot (and a player following the intended line) gets from one route node to the next. */
export interface RouteNode {
  /** Point on the intended line (feet position; `y` is the height of the surface there). */
  x: number;
  y: number;
  z: number;
  /**
   * How far before the node (measured along the line from the previous node) it counts as
   * reached. Default 1.0 for plain waypoints, so corners are rounded, and 0 for nodes with an
   * action, so the action happens exactly where the node is.
   */
  radius?: number;
  /** Press jump when this node is reached (and hold it until the apex). */
  jump?: boolean;
  /** With `jump`: seconds to keep the key held instead of holding to the apex (a short hop). */
  hold?: number;
  /** Hold slide from this node until the next node is reached. */
  slide?: boolean;
  /** Press E when this node is reached. */
  interact?: boolean;
  /** Move at run speed (no sprint) toward the next node. */
  walk?: boolean;
  /** Section index (1-6) this node belongs to, for per-section timing. */
  section?: number;
  /** Free-form label for reports ("B2 take-off"). */
  label?: string;
}

/** One of the six parts of the course, for the HUD and for reports. */
export interface SectionInfo {
  /** 1-based. */
  number: number;
  name: string;
  /** Checkpoint id at which this section begins. */
  startCheckpoint: number;
}

export interface LevelData {
  /** Display name of the course. */
  name: string;
  solids: Solid[];
  decor: Decor[];
  /** In route order; `checkpoints[0]` is the start. */
  checkpoints: Checkpoint[];
  finish: FinishLine;
  hints: HintZone[];
  sections: SectionInfo[];
  /** Intended line from the start to the finish. */
  route: RouteNode[];
  /** Bounds of everything playable (all solids that are not background). */
  bounds: AABB;
  /** Height of the lowest walkable roof on the course. */
  lowestDeckY: number;
  /** Total length of the intended line in metres. */
  routeLength: number;
}
