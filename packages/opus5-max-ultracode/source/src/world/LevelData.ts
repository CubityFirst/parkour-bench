/**
 * ROOFTOP FLOW - the level.
 *
 * Pure data, composed from the prop kits in `Props.ts`. Six sections wrapped
 * around the block: east along +X, a turn to +Z, back west along -X for the
 * combination and the first half of the final sprint, then one last corner onto
 * +Z so the finish tower looks straight back up the whole run-in.
 *
 * DESIGN RULES THIS FILE OBEYS (see SPEC section 4):
 *   - Every jump is reachable with the Constants.ts movement values. Level gaps
 *     are kept to 5.0 m and anything longer drops at least 0.6 m, which buys
 *     sqrt(2*drop/GRAVITY)*SPRINT_SPEED of extra reach. Height is *gained* with
 *     red wedge ramps and mantles, never with a rising jump, because a rising
 *     jump's budget (5.5 m) is eaten by the autopilot taking off ~1.6 m before
 *     the edge.
 *   - The two long gaps (12.5 m in section 4, 10.5 m in section 5) are beyond
 *     any jump and must be wall-run.
 *   - No parapet ever sits on a take-off or landing edge; those edges get a
 *     0.08 m red kerb instead, and mantle ledges are left completely bare so the
 *     parkour system's "destination clear" test can never fail on trim.
 *   - Red is only ever traversal: kerbs, cabinets, ramps, wall-run stripes,
 *     slide-under ducts, guide pipes, doors and the finish gate.
 *   - Density lives around the roof edges; the running line stays clean.
 */

import type { Brush, CheckpointDef, HintDef, LevelDef, RouteNode } from '../core/Types.ts';
import { makeRng } from '../core/MathUtils.ts';
import {
  acUnit,
  antennaMast,
  bridge,
  flagPole,
  grateMat,
  pipeRun,
  railing,
  redCabinet,
  redKerb,
  redLatticeTower,
  redRamp,
  roofSlab,
  signPanel,
  skylight,
  stairHousing,
  ventDuct,
  wallrunPanel,
} from './Props.ts';

/* ------------------------------------------------------------------ */
/* Small composition helpers                                            */
/* ------------------------------------------------------------------ */

type Side = 'north' | 'south' | 'east' | 'west';

/** A roof footprint. x0/z0 are the north-west corner, `top` the walk surface. */
interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
}

function rect(x0: number, x1: number, z0: number, z1: number, top: number): Rect {
  return { x0, x1, z0, z1, top };
}

function cx(r: Rect): number {
  return (r.x0 + r.x1) * 0.5;
}

function cz(r: Rect): number {
  return (r.z0 + r.z1) * 0.5;
}

/** Push every brush of `parts` into `out`. */
function push(out: Brush[], parts: Brush[]): void {
  for (let i = 0; i < parts.length; i++) out.push(parts[i]);
}

/** A full roof: deck + tower + the parapets on the listed sides. */
function slab(out: Brush[], r: Rect, sides: Side[], tag: string, facade?: Brush['mat']): void {
  push(
    out,
    roofSlab({
      x: cx(r),
      z: cz(r),
      w: r.x1 - r.x0,
      d: r.z1 - r.z0,
      top: r.top,
      parapetSides: sides,
      facade: facade === undefined ? 'wall' : facade,
      tag,
    }),
  );
}

/** A raised take-off block sitting on a roof (its own plinth reaches the deck). */
function pad(out: Brush[], r: Rect, tag: string): void {
  push(
    out,
    roofSlab({
      x: cx(r),
      z: cz(r),
      w: r.x1 - r.x0,
      d: r.z1 - r.z0,
      top: r.top,
      parapet: 0,
      facade: 'concrete',
      tag,
    }),
  );
}

/** Red take-off kerb along one edge of a rect, spanning most of that edge. */
function kerb(out: Brush[], r: Rect, side: Side, span: number, centre: number): void {
  if (side === 'east') push(out, offsetY(redKerb(r.x1, centre, span, 'east'), r.top));
  else if (side === 'west') push(out, offsetY(redKerb(r.x0, centre, span, 'west'), r.top));
  else if (side === 'north') push(out, offsetY(redKerb(centre, r.z0, span, 'north'), r.top));
  else push(out, offsetY(redKerb(centre, r.z1, span, 'south'), r.top));
}

/** `redKerb` builds at y = 0; lift it onto the deck it marks. */
function offsetY(parts: Brush[], dy: number): Brush[] {
  for (let i = 0; i < parts.length; i++) parts[i].pos[1] += dy;
  return parts;
}

/* ------------------------------------------------------------------ */
/* Roof dressing                                                        */
/* ------------------------------------------------------------------ */

/** The corridor the route uses; nothing decorative may enter it. */
interface Corridor {
  /** Direction of travel across this roof. */
  axis: 'x' | 'z';
  /** Centre of the running line on the perpendicular axis. */
  line: number;
  /** Half-width kept clear. */
  half: number;
}

/**
 * Scatter reference furniture over a roof on a deterministic grid, skipping any
 * cell that falls inside the running corridor. Density around the edges,
 * clarity down the middle - exactly the brief.
 */
function dressRoof(
  out: Brush[],
  r: Rect,
  rng: () => number,
  corridor: Corridor | Corridor[],
  step: number,
  fill: number,
): void {
  const bands: Corridor[] = Array.isArray(corridor) ? corridor : [corridor];
  const inset = 1.6;
  const x0 = r.x0 + inset;
  const x1 = r.x1 - inset;
  const z0 = r.z0 + inset;
  const z1 = r.z1 - inset;
  const nx = Math.max(1, Math.floor((x1 - x0) / step));
  const nz = Math.max(1, Math.floor((z1 - z0) / step));
  const dx = (x1 - x0) / nx;
  const dz = (z1 - z0) / nz;

  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const px = x0 + dx * (i + 0.5) + (rng() - 0.5) * dx * 0.35;
      const pz = z0 + dz * (j + 0.5) + (rng() - 0.5) * dz * 0.35;
      let blocked = false;
      for (let k = 0; k < bands.length; k++) {
        const c = bands[k];
        const perp = c.axis === 'x' ? pz : px;
        if (Math.abs(perp - c.line) < c.half) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      if (rng() > fill) continue;

      // Bias the taller furniture towards the edges, flat items inwards.
      const edgeness = Math.min(
        Math.min(px - r.x0, r.x1 - px),
        Math.min(pz - r.z0, r.z1 - pz),
      );
      const roll = rng();
      if (roll < 0.34) {
        const w = 1.3 + rng() * 1.5;
        const d = 1.0 + rng() * 1.1;
        const h = edgeness < 4 ? 0.9 + rng() * 1.3 : 0.75 + rng() * 0.5;
        push(out, acUnit(px, pz, r.top, w, d, h, rng() < 0.5 ? 0 : Math.PI * 0.5));
      } else if (roll < 0.5) {
        push(out, skylight(px, pz, r.top, 2.0 + rng() * 1.4, 1.6 + rng() * 1.2));
      } else if (roll < 0.62) {
        push(out, grateMat(px, pz, r.top, 2.0 + rng() * 1.2, 1.4 + rng() * 0.9));
      } else if (roll < 0.74) {
        const axis: 'x' | 'z' = rng() < 0.5 ? 'x' : 'z';
        push(out, pipeRun(px, pz, r.top, 3.5 + rng() * 4, axis, false));
      } else if (roll < 0.84) {
        const axis: 'x' | 'z' = bands[0].axis;
        push(out, ventDuct(px, pz, r.top, 4 + rng() * 4, 0.8 + rng() * 0.5, axis, false));
      } else if (roll < 0.92) {
        push(out, antennaMast(px, pz, r.top, 3.5 + rng() * 3.5));
      } else {
        push(out, acUnit(px, pz, r.top, 2.6, 2.2, 2.4 + rng() * 1.2, 0));
      }
    }
  }
}

/** Flag poles and masts along a parapet run, for the reference silhouette. */
function dressParapet(out: Brush[], r: Rect, side: Side, rng: () => number, count: number): void {
  for (let i = 0; i < count; i++) {
    const t = (i + 0.7) / (count + 0.4);
    const h = 2.6 + rng() * 2.2;
    if (side === 'north') push(out, flagPole(r.x0 + (r.x1 - r.x0) * t, r.z0 + 0.5, r.top + 1.0, h));
    else if (side === 'south') push(out, flagPole(r.x0 + (r.x1 - r.x0) * t, r.z1 - 0.5, r.top + 1.0, h));
    else if (side === 'west') push(out, flagPole(r.x0 + 0.5, r.z0 + (r.z1 - r.z0) * t, r.top + 1.0, h));
    else push(out, flagPole(r.x1 - 0.5, r.z0 + (r.z1 - r.z0) * t, r.top + 1.0, h));
  }
}

/** Orange/red accent signage bolted to a tower facade below the deck lip. */
function dressFacade(out: Brush[], r: Rect, side: Side, accent: boolean): void {
  const y = r.top - 3.2;
  if (side === 'north') push(out, signPanel(cx(r), r.z0 - 0.1, y, 6.0, 2.4, 'north', accent));
  else if (side === 'south') push(out, signPanel(cx(r), r.z1 + 0.1, y, 6.0, 2.4, 'south', accent));
  else if (side === 'west') push(out, signPanel(r.x0 - 0.1, cz(r), y, 6.0, 2.4, 'west', accent));
  else push(out, signPanel(r.x1 + 0.1, cz(r), y, 6.0, 2.4, 'east', accent));
}

/* ------------------------------------------------------------------ */
/* The footprints                                                       */
/* ------------------------------------------------------------------ */

/* Section 1 - THE DECK -------------------------------------------- */
const R_DECK = rect(-48, 16, -14, 14, 0);
const R_FIRST = rect(20, 35.6, -11, 11, -0.6);
/* Section 2 - SKYLINE LEAP ---------------------------------------- */
const R_LEAP_A = rect(41, 55.8, -8, 14, -1.2);
const R_LEAP_B = rect(61.8, 77.5, -2, 20, -2.2);
const R_LEAP_C = rect(83.8, 100, 2, 24, -3.6);
/* Section 3 - VENTS ------------------------------------------------ */
const R_VENTS = rect(105, 140, 0, 26, -3.6);
/* Section 4 - THE SPAN --------------------------------------------- */
const R_SPAN = rect(145, 158, 4, 24, -3.6);
const R_SPAN_PAD = rect(153, 158, 4, 14, -1.2);
const R_SPAN_FAR = rect(170.5, 190, 2, 30, -2.2);
/* Section 4-5 - THE TURN ------------------------------------------- */
const R_TURN_A = rect(178, 198, 35.6, 50, -2.8);
const R_TURN_B = rect(178, 198, 55.5, 64, -3.4);
const R_CORNER = rect(178, 198, 64, 79, -1.4);
/* Section 5 - THE COMBINATION -------------------------------------- */
const R_COMBO = rect(153, 172.6, 64, 80, -2.0);
const R_COMBO_FAR = rect(130, 142.5, 64, 82, -1.0);
const R_COMBO_W = rect(112, 124.5, 66, 84, -1.6);
/* Section 6 - FINAL SPRINT ----------------------------------------- */
const R_F1 = rect(84, 103, 68, 90, -1.6);
const R_F2 = rect(62, 78.4, 74, 90, -3.2);
const R_F3 = rect(40, 55.8, 74, 90, -4.6);
const R_F3_PAD = rect(40, 45, 77, 87, -1.6);
const R_F4 = rect(20, 35, 74, 92, -1.6);
const R_F4_PAD = rect(20, 25, 77, 87, 1.4);
const R_F5 = rect(2, 15, 76, 94, 1.4);
const R_F5_PAD = rect(2, 7, 78, 88, 3.8);
/* Section 6 continued - the long descent, the last corner, the run-in ------ */
const R_F6 = rect(-26, -3, 72, 94, 2.0);
const R_F7 = rect(-53, -31, 72, 94, 0.4);
/** The last corner: the route arrives from the east and leaves to the south. */
const R_F8 = rect(-82, -58, 72, 106, -1.2);
const R_F9 = rect(-82, -58, 111, 142, -2.8);
const R_F10 = rect(-84, -56, 147, 180, -4.4);
const R_F10_PAD = rect(-75, -65, 175, 180, -1.4);
const R_FINISH = rect(-82, -58, 180, 200, 0.6);

/** Running line Z for the long +X leg, section by section. */
const LINE_DECK = 0;
const LINE_LEAP_A = 2;
const LINE_LEAP_B = 5;
const LINE_LEAP_C = 8;
/**
 * Running line for sections 3 and 4. It is a single straight Z from the vent
 * roof all the way to the wall-run take-off: the line has to arrive at the
 * striped panel with no lateral drift at all, because WALLRUN_PROBE_DIST is
 * only 0.55 m and the player must stay just outside the panel's own footprint.
 */
const LINE_WALL4 = 6.95;
/** Running line for the -X leg through section 5. */
const LINE_COMBO = 73.55;
/** Running line for the -X half of the final sprint. */
const LINE_FINAL = 82;
/**
 * Running line X for the +Z half of the final sprint. The route turns south on
 * the F8 corner deck and holds this X all the way through the finish gate, so
 * every roof from F8 onwards is centred on it.
 */
const LINE_FINAL_S = -70;

/* ------------------------------------------------------------------ */
/* Section builders                                                     */
/* ------------------------------------------------------------------ */

/**
 * Section 1 - THE DECK. Teaching floor: sprint, vault a 1.1 m red cabinet,
 * slide under a duct hung at 1.15 m, then the first 4.0 m gap.
 */
function buildDeck(out: Brush[], rng: () => number): void {
  slab(out, R_DECK, ['north', 'south', 'west'], 'roof-deck');
  kerb(out, R_DECK, 'east', 16, LINE_DECK);

  // Stair housing with a red door directly behind the spawn, so the first thing
  // the player sees when they turn around is the way they "came up".
  push(out, stairHousing(-45.4, -4.5, 0, 4.4, 4.0, 3.2, 'east'));
  push(out, grateMat(-42.2, -4.5, 0, 2.6, 2.0));
  // Reference-B centrepiece: red lattice tower on its base plate.
  push(out, redLatticeTower(-38, 8.5, 0, 6.2));
  push(out, grateMat(-34.5, 8.0, 0, 3.0, 2.2));
  // A second red cabinet as set dressing beside the lattice (not on the line).
  push(out, redCabinet(-35.4, 5.2, 0, Math.PI * 0.5));
  push(out, redRamp(-41, -10.5, 0, 3.2, 2.6, 0.8, Math.PI * 0.5));
  push(out, redLatticeTower(-20, -9.5, 0, 5.0));
  push(out, antennaMast(-28, 11, 0, 5.5));

  // The vault cabinet, dead centre on the running line at x = -2.
  push(out, redCabinet(-2, LINE_DECK, 0, 0));
  // Red guide kerbs either side of it so the line reads from the spawn.
  push(out, offsetY(redKerb(-2, LINE_DECK - 2.6, 3.0, 'north'), 0));
  push(out, offsetY(redKerb(-2, LINE_DECK + 2.6, 3.0, 'south'), 0));

  // The slide-under duct at x = 8: underside exactly 1.15 m over the deck.
  push(out, ventDuct(8, LINE_DECK + 2, 1.15, 16, 0.95, 'z', true));
  // Vaultable AC units flanking the slide line, off the running corridor.
  push(out, acUnit(8, LINE_DECK - 6.5, 0, 2.2, 1.6, 1.15, 0));
  push(out, acUnit(8, LINE_DECK + 10, 0, 2.4, 1.8, 1.0, 0));

  dressRoof(out, R_DECK, rng, { axis: 'x', line: LINE_DECK, half: 3.8 }, 5.0, 0.5);
  dressParapet(out, R_DECK, 'north', rng, 3);
  dressParapet(out, R_DECK, 'south', rng, 3);
  dressFacade(out, R_DECK, 'north', true);
  dressFacade(out, R_DECK, 'south', false);
  dressFacade(out, R_DECK, 'west', true);
}

/** Section 1 landing roof + checkpoint 1. */
function buildFirst(out: Brush[], rng: () => number): void {
  slab(out, R_FIRST, ['north', 'south'], 'roof-first');
  kerb(out, R_FIRST, 'east', 12, LINE_LEAP_A);
  push(out, stairHousing(32, -8.2, -0.6, 3.6, 3.4, 2.9, 'west'));
  push(out, redLatticeTower(24, 8.0, -0.6, 4.6));
  dressRoof(out, R_FIRST, rng, { axis: 'x', line: 1, half: 3.6 }, 4.2, 0.7);
  dressParapet(out, R_FIRST, 'south', rng, 2);
  dressFacade(out, R_FIRST, 'south', true);
}

/**
 * Section 2 - SKYLINE LEAP. Three roofs, each gap a little longer and each
 * landing a little lower so the player can see where the speed goes.
 */
function buildSkylineLeap(out: Brush[], rng: () => number): void {
  slab(out, R_LEAP_A, ['north', 'south'], 'roof-leap-a');
  kerb(out, R_LEAP_A, 'east', 12, LINE_LEAP_B);
  push(out, redRamp(44, 11.5, -1.2, 3.4, 2.8, 0.9, 0));
  push(out, acUnit(50, 12.4, -1.2, 2.8, 2.0, 1.2, 0));
  dressRoof(out, R_LEAP_A, rng, { axis: 'x', line: 3.5, half: 3.8 }, 4.2, 0.72);
  dressParapet(out, R_LEAP_A, 'north', rng, 2);
  dressFacade(out, R_LEAP_A, 'north', false);

  slab(out, R_LEAP_B, ['north', 'south'], 'roof-leap-b');
  kerb(out, R_LEAP_B, 'east', 12, LINE_LEAP_C);
  push(out, redLatticeTower(66, 17.5, -2.2, 5.4));
  push(out, stairHousing(74.5, 0.6, -2.2, 3.4, 3.2, 2.8, 'south'));
  dressRoof(out, R_LEAP_B, rng, { axis: 'x', line: 6.5, half: 3.8 }, 4.2, 0.72);
  dressParapet(out, R_LEAP_B, 'south', rng, 2);
  dressFacade(out, R_LEAP_B, 'south', true);

  slab(out, R_LEAP_C, ['north', 'south'], 'roof-leap-c');
  kerb(out, R_LEAP_C, 'east', 12, LINE_LEAP_C);
  push(out, redCabinet(92, 20.5, -3.6, 0));
  push(out, railing(92, 22.6, 12, 'x', -3.6, false));
  dressRoof(out, R_LEAP_C, rng, { axis: 'x', line: LINE_LEAP_C, half: 3.8 }, 4.2, 0.7);
  dressParapet(out, R_LEAP_C, 'south', rng, 2);
  dressFacade(out, R_LEAP_C, 'north', true);
}

/**
 * Section 3 - VENTS. A 35 m slide corridor: three red ducts hung at a 1.15 m
 * clearance with 9-10 m of clean run-up between them, vaultable AC units parked
 * off the slide line, everything else pushed to the edges.
 */
function buildVents(out: Brush[], rng: () => number): void {
  slab(out, R_VENTS, ['north', 'south'], 'roof-vents');
  kerb(out, R_VENTS, 'east', 14, LINE_LEAP_C);

  const ductX = [114, 124, 133];
  for (let i = 0; i < ductX.length; i++) {
    // Hung across the route; legs land outside the corridor at either end.
    push(out, ventDuct(ductX[i], 10, -3.6 + 1.15, 16, 0.95, 'z', true));
    // Red kerb pips on the deck under each duct read as "go low here".
    push(out, offsetY(redKerb(ductX[i], 10 - 8.2, 2.4, 'north'), -3.6));
    push(out, offsetY(redKerb(ductX[i], 10 + 8.2, 2.4, 'south'), -3.6));
  }

  // Two vaultable AC units just off the slide line - an alternative to sliding.
  push(out, acUnit(119, LINE_LEAP_C - 5.5, -3.6, 2.6, 1.8, 1.15, 0));
  push(out, acUnit(128.5, LINE_LEAP_C + 6.0, -3.6, 2.6, 1.8, 1.25, 0));

  push(out, redLatticeTower(109, 23, -3.6, 6.8));
  push(out, stairHousing(136.5, 3.4, -3.6, 4.2, 3.8, 3.0, 'west'));
  push(out, railing(122, 24.6, 20, 'x', -3.6, false));
  push(out, pipeRun(122, 2.6, -3.6, 26, 'x', false));

  dressRoof(out, R_VENTS, rng, { axis: 'x', line: LINE_LEAP_C, half: 4.2 }, 4.6, 0.68);
  dressParapet(out, R_VENTS, 'south', rng, 2);
  dressParapet(out, R_VENTS, 'north', rng, 3);
  dressFacade(out, R_VENTS, 'north', true);
  dressFacade(out, R_VENTS, 'south', false);
}

/**
 * Section 4 - THE SPAN. A short approach roof, a red wedge ramp onto a raised
 * take-off pad, then the 12.5 m chasm. The pad exists purely so the wall run
 * starts 2.4 m high: the run loses ~2.6 m of height over the crossing, so from
 * the pad the player arrives about 1.1 m under the far parapet-free edge, right
 * inside the mantle band - and a wall jump clears it outright.
 */
function buildSpan(out: Brush[], rng: () => number): void {
  slab(out, R_SPAN, ['north', 'south'], 'roof-span');

  // Wedge ramp up to the pad. Low edge at x = 148, 2.4 m of rise over 5 m.
  push(out, redRamp(148, 9, -3.6, 10, 5, 2.4, 0));
  pad(out, R_SPAN_PAD, 'roof-span-pad');
  kerb(out, R_SPAN_PAD, 'east', 9, 9);

  // The striped wall. 16 m long, rooted deep below the roofline so the player's
  // feet are always inside its vertical span. It deliberately STARTS 1.5 m out
  // over the chasm (x = 159.5): the runner holds the take-off jump for ~0.12 s
  // and a jump pressed while on a wall is a wall jump, so a wall reachable from
  // the take-off edge would eject the player the instant they latched.
  push(
    out,
    wallrunPanel({
      x: 167.5,
      z: 6,
      baseY: -11,
      length: 16,
      height: 14.4,
      axis: 'x',
      thickness: 0.5,
    }),
  );
  // Non-runnable lead-in, flush with the panel and reaching back over the pad.
  // It does two jobs: it channels the approach so the player can never end up
  // inside the panel's footprint and smack into its end face, and it delays the
  // latch until x = 159.5, by which time the held take-off jump has expired (a
  // jump pressed while already on a wall is spent as a wall jump).
  out.push({
    pos: [156.15, -11 + 14.4 * 0.5, 6],
    size: [6.7, 14.4, 0.5],
    mat: 'concrete',
    tag: 'wallrun-leadin',
  });
  out.push({
    pos: [156.15, -11 + 14.4 + 0.1, 6],
    size: [6.7, 0.2, 0.72],
    mat: 'roofEdge',
    tag: 'wallrun-cap',
  });
  // A second, purely architectural blade on the south side frames the chasm.
  push(out, roofSlab({ x: 167, z: 25.5, w: 14, d: 0.8, top: -1.0, parapet: 0, facade: 'concrete', tag: 'blade' }));

  push(out, redLatticeTower(150.5, 21, -3.6, 5.8));
  push(out, stairHousing(155.5, 19.5, -3.6, 3.6, 3.4, 2.8, 'west'));
  push(out, pipeRun(151.5, 16.5, -3.6, 12, 'x', true));
  dressRoof(out, R_SPAN, rng, { axis: 'x', line: 9, half: 5.6 }, 4.2, 0.72);
  dressParapet(out, R_SPAN, 'south', rng, 2);
  dressFacade(out, R_SPAN, 'south', true);
  dressFacade(out, R_SPAN, 'west', false);

  // ---- the far side: the wall-run landing roof + checkpoint 4 --------------
  // No parapet on the west (arrival) edge and nothing at all on the deck within
  // reach of it, so the mantle's "destination clear" test cannot fail.
  slab(out, R_SPAN_FAR, ['north', 'east'], 'roof-span-far');
  kerb(out, R_SPAN_FAR, 'south', 14, 184);
  push(out, redLatticeTower(187, 6, -2.2, 7.4));
  push(out, stairHousing(178.5, 26.5, -2.2, 4.2, 3.8, 3.1, 'north'));
  push(out, railing(179, 3.4, 14, 'x', -2.2, false));
  push(out, pipeRun(180, 27, -2.2, 18, 'x', true));
  // Two corridors: the +X arrival line and the +Z line the route turns onto.
  dressRoof(
    out,
    R_SPAN_FAR,
    rng,
    [
      { axis: 'x', line: 9, half: 5.2 },
      { axis: 'z', line: 186, half: 4.6 },
    ],
    4.6,
    0.6,
  );
  dressParapet(out, R_SPAN_FAR, 'north', rng, 3);
  dressFacade(out, R_SPAN_FAR, 'east', true);
  dressFacade(out, R_SPAN_FAR, 'north', false);
}

/**
 * Sections 4 to 5 - THE TURN. The route swings from +X to +Z over two roofs and
 * finishes with a 2.0 m mantle onto the corner deck, which teaches ledge
 * recovery right before section 5 demands it twice.
 */
function buildTurn(out: Brush[], rng: () => number): void {
  slab(out, R_TURN_A, ['east', 'west'], 'roof-turn-a');
  kerb(out, R_TURN_A, 'south', 14, 190);
  push(out, pipeRun(183.5, 43, -2.8, 13, 'z', true));
  push(out, redCabinet(196, 40, -2.8, 0));
  push(out, stairHousing(181.5, 47, -2.8, 3.8, 3.6, 3.0, 'east'));
  dressRoof(out, R_TURN_A, rng, { axis: 'z', line: 189, half: 5.0 }, 4.2, 0.72);
  dressParapet(out, R_TURN_A, 'east', rng, 4);
  dressFacade(out, R_TURN_A, 'east', true);
  dressFacade(out, R_TURN_A, 'west', false);

  slab(out, R_TURN_B, ['east', 'west'], 'roof-turn-b');
  push(out, pipeRun(184, 60, -3.4, 7, 'z', true));
  dressRoof(out, R_TURN_B, rng, { axis: 'z', line: 190, half: 5.4 }, 4.0, 0.6);
  dressFacade(out, R_TURN_B, 'west', true);

  // The raised corner deck. Its north face is the 2.0 m mantle ledge, so the
  // first 3 m of deck behind that face is left completely bare.
  slab(out, R_CORNER, ['south', 'east'], 'roof-corner');
  kerb(out, R_CORNER, 'west', 13, 72);
  push(out, redLatticeTower(194, 76, -1.4, 6.6));
  push(out, stairHousing(195, 68.5, -1.4, 4.0, 3.6, 3.0, 'west'));
  push(out, pipeRun(186, 77, -1.4, 14, 'x', true));
  push(out, railing(181, 77.4, 12, 'z', -1.4, false));
  // The corner carries both the incoming +Z line and the outgoing -X line.
  dressRoof(
    out,
    R_CORNER,
    rng,
    [
      { axis: 'z', line: 190.5, half: 4.8 },
      { axis: 'x', line: LINE_COMBO, half: 5.0 },
    ],
    4.4,
    0.58,
  );
  dressParapet(out, R_CORNER, 'south', rng, 3);
  dressFacade(out, R_CORNER, 'south', true);
  dressFacade(out, R_CORNER, 'east', false);
}

/**
 * Section 5 - THE COMBINATION. Vault, 5.4 m gap, slide under a duct, wall run a
 * 12 m panel across 10.5 m of nothing, mantle ~1.5 m onto the far roof.
 */
function buildCombination(out: Brush[], rng: () => number): void {
  // The vault cabinet sits on the corner deck, square across the -X line.
  push(out, redCabinet(184.5, LINE_COMBO, -1.4, Math.PI * 0.5));

  slab(out, R_COMBO, ['north', 'south'], 'roof-combo');
  kerb(out, R_COMBO, 'west', 12, LINE_COMBO);
  // Slide-under duct, 1.15 m of clearance, legs well outside the corridor.
  push(out, ventDuct(164, 72, -2.0 + 1.15, 12, 0.95, 'z', true));
  push(out, offsetY(redKerb(164, 72 - 6.2, 2.4, 'north'), -2.0));
  push(out, offsetY(redKerb(164, 72 + 6.2, 2.4, 'south'), -2.0));
  push(out, acUnit(168.5, LINE_COMBO + 5.5, -2.0, 2.6, 1.8, 1.2, 0));
  push(out, redLatticeTower(158, 78, -2.0, 6.0));
  push(out, stairHousing(170, 66.5, -2.0, 4.0, 3.6, 3.0, 'north'));

  // The second striped wall: 12 m long, on the player's RIGHT this time, and
  // again set 1.5 m clear of the take-off edge (it spans x 139.5 - 151.5).
  push(
    out,
    wallrunPanel({
      x: 145.5,
      z: 72.6,
      baseY: -9,
      length: 12,
      height: 13,
      axis: 'x',
      thickness: 0.5,
    }),
  );
  // Non-runnable lead-in back over the take-off roof (see section 4).
  out.push({
    pos: [155.25, -9 + 13 * 0.5, 72.6],
    size: [7.5, 13, 0.5],
    mat: 'concrete',
    tag: 'wallrun-leadin',
  });
  out.push({
    pos: [155.25, -9 + 13 + 0.1, 72.6],
    size: [7.5, 0.2, 0.72],
    mat: 'roofEdge',
    tag: 'wallrun-cap',
  });
  dressRoof(out, R_COMBO, rng, { axis: 'x', line: LINE_COMBO, half: 5.2 }, 4.4, 0.66);
  dressParapet(out, R_COMBO, 'south', rng, 3);
  dressFacade(out, R_COMBO, 'south', true);
  dressFacade(out, R_COMBO, 'north', false);

  // Wall-run landing roof. East edge bare for the mantle.
  slab(out, R_COMBO_FAR, ['north', 'south'], 'roof-combo-far');
  kerb(out, R_COMBO_FAR, 'west', 12, 74);
  push(out, redLatticeTower(133, 80, -1.0, 5.6));
  push(out, stairHousing(138, 67, -1.0, 3.8, 3.4, 2.9, 'north'));
  push(out, pipeRun(136, 80.6, -1.0, 11, 'x', true));
  dressRoof(out, R_COMBO_FAR, rng, { axis: 'x', line: 73.8, half: 5.4 }, 4.4, 0.6);
  dressParapet(out, R_COMBO_FAR, 'south', rng, 2);
  dressFacade(out, R_COMBO_FAR, 'south', true);

  // Staggered roof + the narrow bridge out of section 5.
  slab(out, R_COMBO_W, ['north', 'south'], 'roof-combo-w');
  push(out, redRamp(118, 80, -1.6, 3.6, 3.0, 1.0, Math.PI * 0.5));
  push(out, railing(118, 68.4, 10, 'x', -1.6, false));
  push(out, acUnit(115, 78.5, -1.6, 2.4, 1.8, 1.1, 0));
  dressRoof(out, R_COMBO_W, rng, { axis: 'x', line: 74, half: 4.6 }, 4.0, 0.62);
  dressParapet(out, R_COMBO_W, 'south', rng, 2);
  dressFacade(out, R_COMBO_W, 'north', true);

  // 2.4 m wide plank across the 9 m gap. Red kerbs guide it; the kerbs are only
  // 0.12 m tall so they steer without ever blocking a stride.
  push(out, bridge(112, 74, 103, 74, -1.6, 2.4, true));
  push(out, railing(107.5, 72.78, 9, 'x', -1.6, false));
  push(out, railing(107.5, 75.22, 9, 'x', -1.6, false));
}

/**
 * Section 6 - FINAL SPRINT. Ten fast roofs in three beats.
 *
 *   F1-F3  two descending jumps straight out of the bridge: give the player
 *          speed to spend.
 *   F4-F5  the height is won back on two red wedge ramps, each ending in a
 *          raised take-off pad, so the run never has to jump upwards.
 *   F6-F10 the long run-in: three more descending roofs west, the last corner
 *          on F8, then two roofs south and a final red ramp onto the pad the
 *          finish tower is mantled from.
 *
 * Every gap here is the same shape - 5.0 m across with a 1.6-1.8 m drop - so
 * the whole sequence can be taken flat out without ever reading a new distance.
 */
function buildFinalSprint(out: Brush[], rng: () => number): void {
  // --- F1: bridge exit, checkpoint 6, and the swing onto the final line -----
  slab(out, R_F1, ['north', 'south'], 'roof-final-1');
  kerb(out, R_F1, 'west', 14, LINE_FINAL);
  push(out, redLatticeTower(99, 87, -1.6, 6.4));
  push(out, stairHousing(97, 70.5, -1.6, 4.2, 3.8, 3.1, 'west'));
  push(out, pipeRun(93, 70.2, -1.6, 16, 'x', true));
  push(out, railing(88, 88.4, 12, 'x', -1.6, false));
  // Both legs of the dog-leg stay clear: z~74 coming off the bridge, z~82 out.
  dressRoof(
    out,
    R_F1,
    rng,
    [
      { axis: 'x', line: 74, half: 4.2 },
      { axis: 'x', line: LINE_FINAL, half: 4.6 },
    ],
    4.4,
    0.64,
  );
  dressParapet(out, R_F1, 'south', rng, 3);
  dressParapet(out, R_F1, 'north', rng, 2);
  dressFacade(out, R_F1, 'north', true);
  dressFacade(out, R_F1, 'south', false);

  // --- F2 and F3: the two descending jumps --------------------------------
  slab(out, R_F2, ['north', 'south'], 'roof-final-2');
  kerb(out, R_F2, 'west', 14, LINE_FINAL);
  push(out, redCabinet(74, 88, -3.2, 0));
  push(out, stairHousing(66, 76.5, -3.2, 3.8, 3.4, 2.9, 'north'));
  dressRoof(out, R_F2, rng, { axis: 'x', line: LINE_FINAL, half: 5.0 }, 4.2, 0.66);
  dressParapet(out, R_F2, 'south', rng, 2);
  dressFacade(out, R_F2, 'south', true);

  slab(out, R_F3, ['north', 'south'], 'roof-final-3');
  push(out, redRamp(51, LINE_FINAL, -4.6, 8, 6, 3.0, Math.PI));
  pad(out, R_F3_PAD, 'roof-final-3-pad');
  kerb(out, R_F3_PAD, 'west', 8, LINE_FINAL);
  push(out, redLatticeTower(53, 88, -4.6, 7.0));
  push(out, stairHousing(44, 76.5, -4.6, 3.8, 3.4, 2.9, 'east'));
  push(out, pipeRun(48, 88.6, -4.6, 13, 'x', true));
  dressRoof(out, R_F3, rng, { axis: 'x', line: LINE_FINAL, half: 5.4 }, 4.2, 0.6);
  dressParapet(out, R_F3, 'north', rng, 2);
  dressFacade(out, R_F3, 'north', true);
  dressFacade(out, R_F3, 'south', false);

  // --- F4 and F5: the climb -----------------------------------------------
  slab(out, R_F4, ['north', 'south'], 'roof-final-4');
  push(out, redRamp(31, LINE_FINAL, -1.6, 8, 6, 3.0, Math.PI));
  pad(out, R_F4_PAD, 'roof-final-4-pad');
  kerb(out, R_F4_PAD, 'west', 8, LINE_FINAL);
  push(out, redLatticeTower(33, 90, -1.6, 6.2));
  push(out, stairHousing(26, 76, -1.6, 4.0, 3.6, 3.0, 'north'));
  push(out, railing(27, 90.4, 12, 'x', -1.6, false));
  dressRoof(out, R_F4, rng, { axis: 'x', line: LINE_FINAL, half: 5.4 }, 4.4, 0.62);
  dressParapet(out, R_F4, 'south', rng, 3);
  dressFacade(out, R_F4, 'south', true);
  dressFacade(out, R_F4, 'north', false);

  slab(out, R_F5, ['north', 'south'], 'roof-final-5');
  push(out, redRamp(12, LINE_FINAL, 1.4, 8, 5, 2.4, Math.PI));
  pad(out, R_F5_PAD, 'roof-final-5-pad');
  kerb(out, R_F5_PAD, 'west', 8, LINE_FINAL);
  push(out, stairHousing(12, 92, 1.4, 3.6, 3.2, 2.8, 'west'));
  push(out, pipeRun(9, 92.6, 1.4, 11, 'x', true));
  dressRoof(out, R_F5, rng, { axis: 'x', line: LINE_FINAL, half: 5.6 }, 4.2, 0.55);
  dressParapet(out, R_F5, 'north', rng, 2);
  dressFacade(out, R_F5, 'north', true);

  // --- F6 and F7: the long descent west ------------------------------------
  // Both roofs are plain and wide: after the two ramps the player is 3.8 m up
  // with a full head of speed, and these are where they spend it. The landing
  // on each is 1.6-1.8 m below the take-off, so the next deck is always in
  // frame from the kerb you leave.
  slab(out, R_F6, ['north', 'south'], 'roof-final-6');
  kerb(out, R_F6, 'west', 14, LINE_FINAL);
  push(out, redLatticeTower(-8.5, 90.5, 2.0, 6.0));
  push(out, stairHousing(-20, 75.2, 2.0, 4.0, 3.4, 3.0, 'east'));
  push(out, pipeRun(-14, 73.4, 2.0, 15, 'x', true));
  push(out, railing(-14, 92.6, 13, 'x', 2.0, false));
  push(out, acUnit(-6, 75.5, 2.0, 2.6, 1.8, 1.15, 0));
  dressRoof(out, R_F6, rng, { axis: 'x', line: LINE_FINAL, half: 5.2 }, 4.2, 0.62);
  dressParapet(out, R_F6, 'north', rng, 2);
  dressFacade(out, R_F6, 'north', true);
  dressFacade(out, R_F6, 'south', false);

  slab(out, R_F7, ['north', 'south'], 'roof-final-7');
  kerb(out, R_F7, 'west', 14, LINE_FINAL);
  push(out, redLatticeTower(-48, 90.5, 0.4, 6.6));
  push(out, redRamp(-36, 91, 0.4, 3.6, 3.0, 1.0, Math.PI * 0.5));
  push(out, stairHousing(-35, 75.2, 0.4, 3.8, 3.4, 2.9, 'west'));
  push(out, pipeRun(-42, 73.6, 0.4, 14, 'x', true));
  push(out, redCabinet(-50, 88.5, 0.4, 0));
  dressRoof(out, R_F7, rng, { axis: 'x', line: LINE_FINAL, half: 5.2 }, 4.2, 0.6);
  dressParapet(out, R_F7, 'south', rng, 3);
  dressFacade(out, R_F7, 'south', true);
  dressFacade(out, R_F7, 'north', false);

  // --- F8: the last corner -------------------------------------------------
  // A deep L-shaped deck. The route lands on the bare east edge, arcs across
  // the middle and leaves over the bare south edge, so both running lines get
  // their own cleared corridor and the furniture lives in the two far corners.
  slab(out, R_F8, ['north', 'west'], 'roof-final-8');
  kerb(out, R_F8, 'south', 16, LINE_FINAL_S);
  // A guide strip down the outside of the turn, on the edge of the cleared
  // corridor. 0.08 m tall, so it steers the eye without touching a stride.
  push(out, offsetY(redKerb(LINE_FINAL_S + 5.2, 91, 14, 'west'), R_F8.top));
  push(out, redLatticeTower(-78, 76, -1.2, 7.0));
  push(out, stairHousing(-77.5, 99, -1.2, 4.2, 3.8, 3.1, 'east'));
  push(out, redCabinet(-61.5, 100, -1.2, 0));
  push(out, pipeRun(-80.4, 91, -1.2, 16, 'z', true));
  push(out, railing(-59.6, 97, 14, 'z', -1.2, false));
  push(out, grateMat(-62, 90, -1.2, 3.0, 2.2));
  dressRoof(
    out,
    R_F8,
    rng,
    [
      { axis: 'x', line: LINE_FINAL, half: 5.0 },
      { axis: 'z', line: LINE_FINAL_S, half: 5.6 },
    ],
    4.4,
    0.6,
  );
  dressParapet(out, R_F8, 'north', rng, 3);
  dressFacade(out, R_F8, 'north', true);
  dressFacade(out, R_F8, 'west', false);

  // --- F9 and F10: south to the tower --------------------------------------
  slab(out, R_F9, ['east', 'west'], 'roof-final-9');
  kerb(out, R_F9, 'south', 16, LINE_FINAL_S);
  push(out, redLatticeTower(-78, 138, -2.8, 6.2));
  push(out, stairHousing(-61.5, 116.5, -2.8, 3.8, 3.4, 2.9, 'west'));
  push(out, pipeRun(-79.6, 126, -2.8, 20, 'z', true));
  push(out, acUnit(-62.5, 132, -2.8, 2.6, 1.8, 1.2, 0));
  // Edge rail on the half of the bare landing edge the route never touches.
  push(out, railing(-78.5, 112.8, 6, 'x', -2.8, false));
  dressRoof(out, R_F9, rng, { axis: 'z', line: LINE_FINAL_S, half: 5.4 }, 4.2, 0.62);
  dressParapet(out, R_F9, 'east', rng, 3);
  dressFacade(out, R_F9, 'east', true);
  dressFacade(out, R_F9, 'west', false);

  // The last ramp: 3.0 m of rise over 5 m, lifting the route onto the pad the
  // finish tower is mantled from. Its top edge is flush with the pad.
  slab(out, R_F10, ['east', 'west'], 'roof-final-10');
  push(out, redRamp(LINE_FINAL_S, 170, -4.4, 8, 5, 3.0, -Math.PI * 0.5));
  pad(out, R_F10_PAD, 'roof-final-10-pad');
  kerb(out, R_F10_PAD, 'south', 8, LINE_FINAL_S);
  push(out, redLatticeTower(-80, 152, -4.4, 7.4));
  push(out, stairHousing(-59.5, 151.5, -4.4, 4.0, 3.6, 3.0, 'west'));
  push(out, pipeRun(-82, 163, -4.4, 24, 'z', true));
  push(out, railing(-80, 148.8, 6, 'x', -4.4, false));
  push(out, grateMat(-61, 157, -4.4, 2.8, 2.2));
  dressRoof(out, R_F10, rng, { axis: 'z', line: LINE_FINAL_S, half: 5.6 }, 4.2, 0.58);
  dressParapet(out, R_F10, 'east', rng, 3);
  dressFacade(out, R_F10, 'east', true);
  dressFacade(out, R_F10, 'west', true);
}

/**
 * The finish tower. Its north face is the last 2.0 m mantle, so the strip of
 * deck behind that face is bare; everything else is pushed to the far side.
 */
function buildFinishTower(out: Brush[], rng: () => number): void {
  slab(out, R_FINISH, ['south', 'east', 'west'], 'roof-finish');

  // The gate: two red posts, a lintel and a banner, straddling the route. The
  // run arrives travelling +Z, so the posts are offset in X.
  const gx = LINE_FINAL_S;
  const gz = 186;
  const top = R_FINISH.top;
  for (let s = -1; s <= 1; s += 2) {
    out.push({
      pos: [gx + s * 4.2, top + 2.6, gz],
      size: [0.7, 5.2, 0.7],
      mat: 'red',
      tag: 'finish-gate',
    });
    out.push({
      pos: [gx + s * 4.2, top + 0.18, gz],
      size: [1.3, 0.36, 1.3],
      mat: 'redDark',
      tag: 'finish-gate-base',
    });
  }
  out.push({
    pos: [gx, top + 5.6, gz],
    size: [9.8, 0.9, 0.9],
    mat: 'red',
    tag: 'finish-gate',
  });
  out.push({
    pos: [gx, top + 4.3, gz + 0.05],
    size: [8.4, 1.7, 0.14],
    mat: 'redDark',
    solid: false,
    castShadow: false,
    tag: 'finish-banner',
  });
  // Threshold strip under the gate - the only red the route ever runs over
  // besides take-off kerbs, and only 0.08 m tall.
  out.push({
    pos: [gx, top + 0.04, gz],
    size: [8.4, 0.08, 0.5],
    mat: 'red',
    tag: 'finish-threshold',
  });

  push(out, redLatticeTower(-77, 192.5, top, 8.2));
  push(out, antennaMast(-63, 195, top, 9.5));
  push(out, stairHousing(-61, 190.5, top, 4.4, 4.0, 3.2, 'north'));
  push(out, railing(-80.4, 190, 12, 'z', top, false));
  dressRoof(out, R_FINISH, rng, { axis: 'z', line: LINE_FINAL_S + 1, half: 5.8 }, 4.4, 0.55);
  dressParapet(out, R_FINISH, 'south', rng, 3);
  dressParapet(out, R_FINISH, 'east', rng, 2);
  dressFacade(out, R_FINISH, 'south', true);
  dressFacade(out, R_FINISH, 'east', true);
  dressFacade(out, R_FINISH, 'west', true);
}

/* ------------------------------------------------------------------ */
/* Checkpoints, hints and the designer line                             */
/* ------------------------------------------------------------------ */

/**
 * three.js yaw convention: a yaw of 0 looks down -Z, so the forward vector is
 * (-sin(yaw), 0, -cos(yaw)). This maps a travel direction back to a yaw.
 */
function yawTowards(dx: number, dz: number): number {
  return Math.atan2(-dx, -dz);
}

const YAW_EAST = yawTowards(1, 0);
const YAW_WEST = yawTowards(-1, 0);

function buildCheckpoints(): CheckpointDef[] {
  return [
    {
      id: 0,
      spawn: [-44, 0, LINE_DECK],
      yaw: YAW_EAST,
      // The start trigger is a small box the player already stands inside.
      trigger: [-44, 1.0, LINE_DECK],
      triggerSize: [2.4, 2.4, 2.4],
      name: 'THE DECK',
    },
    {
      id: 1,
      spawn: [22, -0.6, LINE_DECK],
      yaw: YAW_EAST,
      trigger: [22, 2.4, LINE_DECK],
      triggerSize: [3, 6, 14],
      name: 'FIRST GAP',
    },
    {
      id: 2,
      spawn: [86, -3.6, LINE_LEAP_C],
      yaw: YAW_EAST,
      trigger: [86, -0.6, LINE_LEAP_C],
      triggerSize: [3, 6, 14],
      name: 'SKYLINE LEAP',
    },
    {
      id: 3,
      spawn: [107, -3.6, LINE_LEAP_C],
      yaw: YAW_EAST,
      trigger: [107, -0.6, LINE_LEAP_C],
      triggerSize: [3, 6, 14],
      name: 'THE VENTS',
    },
    {
      id: 4,
      spawn: [174, -2.2, 9],
      yaw: YAW_EAST,
      trigger: [174, 0.8, 9],
      triggerSize: [3, 6, 14],
      name: 'THE SPAN',
    },
    {
      id: 5,
      spawn: [192, -1.4, 72.4],
      yaw: YAW_WEST,
      // The route is running +Z here, so the trigger spans X instead.
      trigger: [191, 1.6, 70],
      triggerSize: [14, 6, 3],
      name: 'THE COMBINATION',
    },
    {
      id: 6,
      spawn: [94, -1.6, 78],
      yaw: YAW_WEST,
      trigger: [94, 1.4, 78],
      triggerSize: [3, 6, 14],
      name: 'FINAL SPRINT',
    },
  ];
}

function buildHints(): HintDef[] {
  return [
    { pos: [-40, 1.6, LINE_DECK], size: [16, 5, 20], text: 'WASD to move  \u00b7  SHIFT to sprint' },
    { pos: [-7, 1.6, LINE_DECK], size: [9, 5, 14], text: 'E to vault the red cabinet' },
    { pos: [3.2, 1.6, LINE_DECK], size: [8, 5, 14], text: 'CTRL to slide under the duct' },
    { pos: [13, 1.6, LINE_DECK], size: [6, 5, 14], text: 'SPACE to jump  \u00b7  red marks the take-off' },
    { pos: [31, 1.0, 1], size: [9, 5, 14], text: 'R restarts at the last checkpoint' },
    { pos: [92, -2.0, LINE_LEAP_C], size: [10, 5, 14], text: 'Chain the slides - keep the speed' },
    { pos: [147, -2.0, 8], size: [8, 5, 14], text: 'Up the red ramp, then jump at the striped wall' },
    { pos: [162, 1.2, LINE_WALL4], size: [18, 8, 9], text: 'Hold W along the wall  \u00b7  SPACE to leave it' },
    { pos: [190, -1.6, 60], size: [14, 5, 8], text: 'Jump into the ledge to pull yourself up' },
    { pos: [188, 0.8, LINE_COMBO], size: [11, 5, 10], text: 'Vault, slide, wall run - do not stop' },
    { pos: [53, -2.6, LINE_FINAL], size: [11, 6, 12], text: 'The red ramps give you the height' },
    { pos: [9, 3.6, LINE_FINAL], size: [12, 6, 14], text: 'Three roofs down from here - do not brake' },
    { pos: [-67, -0.4, 90], size: [16, 6, 14], text: 'Round the corner - follow the red kerb' },
    {
      pos: [LINE_FINAL_S, -3.6, 167],
      size: [12, 6, 16],
      text: 'Last gap - up the ramp, then pull up onto the tower',
    },
  ];
}

/** Compact RouteNode constructor; omitted fields fall back to the defaults. */
function node(
  x: number,
  y: number,
  z: number,
  action?: RouteNode['action'],
  actionAt?: number,
  radius?: number,
): RouteNode {
  const n: RouteNode = { pos: [x, y, z] };
  if (action !== undefined) n.action = action;
  if (actionAt !== undefined) n.actionAt = actionAt;
  if (radius !== undefined) n.radius = radius;
  return n;
}

/** How far before a take-off edge the bot commits to the jump. */
const JUMP_AT = 1.6;
/**
 * Arrival radius for a jump node. It MUST stay below JUMP_AT: a route node's
 * action only fires while the runner is still steering at that node, so a
 * radius >= actionAt retires the node before the jump is ever pressed.
 */
const JUMP_RADIUS = 1.2;

/**
 * The designer line. Every take-off, landing, slide, vault, wall run and mantle
 * has a node, in order. Jump nodes sit ON the take-off edge, so the bot leaves
 * the ground JUMP_AT metres short of it - which is exactly why no gap here is a
 * rising jump and why level gaps stop at 5.0 m.
 */
function buildRoute(): RouteNode[] {
  return [
    /* 1 - THE DECK ------------------------------------------------- */
    node(-44, 0, LINE_DECK, undefined, undefined, 3.0),
    node(-32, 0, LINE_DECK),
    node(-20, 0, LINE_DECK),
    node(-12, 0, LINE_DECK),
    node(-1.0, 0, LINE_DECK, 'vault', 2.6, 1.8),
    node(8, 0, LINE_DECK, 'slide', 3.0, 2.4),
    node(16, 0, LINE_DECK, 'jump', JUMP_AT, JUMP_RADIUS),
    node(21.2, -0.6, LINE_DECK),
    /* 2 - SKYLINE LEAP --------------------------------------------- */
    node(28, -0.6, 1),
    node(35.6, -0.6, LINE_LEAP_A, 'jump', JUMP_AT, JUMP_RADIUS),
    node(42.2, -1.2, LINE_LEAP_A),
    node(48, -1.2, LINE_LEAP_B),
    node(55.8, -1.2, LINE_LEAP_B, 'jump', JUMP_AT, JUMP_RADIUS),
    node(63.2, -2.2, LINE_LEAP_B),
    node(70, -2.2, LINE_LEAP_C),
    node(77.5, -2.2, LINE_LEAP_C, 'jump', JUMP_AT, JUMP_RADIUS),
    node(85.2, -3.6, LINE_LEAP_C),
    node(92, -3.6, LINE_WALL4),
    node(100, -3.6, LINE_WALL4, 'jump', JUMP_AT, JUMP_RADIUS),
    /* 3 - VENTS ---------------------------------------------------- */
    node(106.2, -3.6, LINE_WALL4),
    node(114, -3.6, LINE_WALL4, 'slide', 3.0, 2.4),
    node(124, -3.6, LINE_WALL4, 'slide', 3.0, 2.4),
    node(133, -3.6, LINE_WALL4, 'slide', 3.0, 2.4),
    node(140, -3.6, LINE_WALL4, 'jump', JUMP_AT, JUMP_RADIUS),
    /* 4 - THE SPAN ------------------------------------------------- */
    node(146.2, -3.6, LINE_WALL4),
    node(151, -2.2, LINE_WALL4),
    node(154.5, -1.2, LINE_WALL4),
    node(158, -1.2, LINE_WALL4, 'jump', JUMP_AT, JUMP_RADIUS),
    node(160.5, -0.6, LINE_WALL4, undefined, undefined, 2.0),
    node(169, -0.3, LINE_WALL4, 'wallrun', 3.0, 2.5),
    node(173, -2.2, 9.0, undefined, undefined, 4.0),
    node(179, -2.2, 12),
    node(183, -2.2, 17),
    node(186, -2.2, 24),
    node(186, -2.2, 30, 'jump', JUMP_AT, JUMP_RADIUS),
    /* 4 to 5 - THE TURN -------------------------------------------- */
    node(186, -2.8, 36.8),
    node(190, -2.8, 44),
    node(190, -2.8, 50, 'jump', JUMP_AT, JUMP_RADIUS),
    node(190, -3.4, 57.2),
    node(190, -3.4, 62.6, 'jump', JUMP_AT, JUMP_RADIUS),
    node(190, -1.4, 65.5, 'mantle', 3.5, 3.0),
    /* 5 - THE COMBINATION ------------------------------------------ */
    node(190, -1.4, 70),
    node(192, -1.4, 73),
    node(187, -1.4, LINE_COMBO),
    node(183.5, -1.4, LINE_COMBO, 'vault', 2.6, 1.8),
    node(178, -1.4, LINE_COMBO, 'jump', JUMP_AT, JUMP_RADIUS),
    node(171.4, -2.0, LINE_COMBO),
    node(164, -2.0, LINE_COMBO, 'slide', 3.0, 2.4),
    node(153, -2.0, LINE_COMBO, 'jump', JUMP_AT, JUMP_RADIUS),
    node(150.5, -1.5, LINE_COMBO, undefined, undefined, 2.0),
    node(144, -1.2, LINE_COMBO, 'wallrun', 3.0, 2.5),
    node(138.5, -1.0, 74.5, undefined, undefined, 3.5),
    node(134, -1.0, 74),
    node(130, -1.0, 74, 'jump', JUMP_AT, JUMP_RADIUS),
    node(122.8, -1.6, 74),
    node(112, -1.6, 74),
    node(103, -1.6, 74),
    /* 6 - FINAL SPRINT --------------------------------------------- */
    node(94, -1.6, 78),
    node(90, -1.6, LINE_FINAL),
    node(84, -1.6, LINE_FINAL, 'jump', JUMP_AT, JUMP_RADIUS),
    node(77.2, -3.2, LINE_FINAL),
    node(70, -3.2, LINE_FINAL),
    node(62, -3.2, LINE_FINAL, 'jump', JUMP_AT, JUMP_RADIUS),
    node(54.2, -4.6, LINE_FINAL),
    node(52, -4.6, LINE_FINAL),
    node(43, -1.6, LINE_FINAL),
    node(40, -1.6, LINE_FINAL, 'jump', JUMP_AT, JUMP_RADIUS),
    node(33.8, -1.6, LINE_FINAL),
    node(32, -1.6, LINE_FINAL),
    node(23, 1.4, LINE_FINAL),
    node(20, 1.4, LINE_FINAL, 'jump', JUMP_AT, JUMP_RADIUS),
    node(13.8, 1.4, LINE_FINAL),
    node(4.5, 3.8, LINE_FINAL),
    node(2.6, 3.8, LINE_FINAL, 'jump', JUMP_AT, JUMP_RADIUS),
    /* 6 continued - the long run-in -------------------------------- */
    node(-3.8, 2.0, LINE_FINAL),
    node(-12, 2.0, LINE_FINAL),
    node(-20, 2.0, LINE_FINAL),
    node(-26, 2.0, LINE_FINAL, 'jump', JUMP_AT, JUMP_RADIUS),
    node(-31.8, 0.4, LINE_FINAL),
    node(-40, 0.4, LINE_FINAL),
    node(-47.5, 0.4, LINE_FINAL),
    node(-53, 0.4, LINE_FINAL, 'jump', JUMP_AT, JUMP_RADIUS),
    // The last corner: a four-node arc from -X onto +Z, generous radii so the
    // line stays smooth at full sprint.
    node(-58.8, -1.2, LINE_FINAL),
    node(-64, -1.2, 84, undefined, undefined, 3.0),
    node(-68, -1.2, 89, undefined, undefined, 3.0),
    node(LINE_FINAL_S, -1.2, 96),
    node(LINE_FINAL_S, -1.2, 106, 'jump', JUMP_AT, JUMP_RADIUS),
    node(LINE_FINAL_S, -2.8, 111.8),
    node(LINE_FINAL_S, -2.8, 120),
    node(LINE_FINAL_S, -2.8, 128),
    node(LINE_FINAL_S, -2.8, 135),
    node(LINE_FINAL_S, -2.8, 142, 'jump', JUMP_AT, JUMP_RADIUS),
    node(LINE_FINAL_S, -4.4, 147.8),
    node(LINE_FINAL_S, -4.4, 155),
    node(LINE_FINAL_S, -4.4, 162),
    node(LINE_FINAL_S, -4.4, 168.2),
    node(LINE_FINAL_S, -1.4, 177.5),
    node(LINE_FINAL_S, -1.4, 179.4, 'jump', JUMP_AT, JUMP_RADIUS),
    node(LINE_FINAL_S, 0.6, 183.5, 'mantle', 3.5, 3.0),
    node(LINE_FINAL_S, 0.6, 186, undefined, undefined, 3.0),
  ];
}

/* ------------------------------------------------------------------ */
/* Assembly                                                             */
/* ------------------------------------------------------------------ */

function composeLevel(): LevelDef {
  const brushes: Brush[] = [];
  // One seeded stream for the whole level: the dressing is identical on every
  // run, so screenshots and the headless completability test are reproducible.
  const rng = makeRng(0x50f7a21);

  buildDeck(brushes, rng);
  buildFirst(brushes, rng);
  buildSkylineLeap(brushes, rng);
  buildVents(brushes, rng);
  buildSpan(brushes, rng);
  buildTurn(brushes, rng);
  buildCombination(brushes, rng);
  buildFinalSprint(brushes, rng);
  buildFinishTower(brushes, rng);

  return {
    name: 'ROOFTOP FLOW',
    brushes,
    checkpoints: buildCheckpoints(),
    finish: {
      // Spans the full width of the finish gate and reaches well above it, so
      // there is no way to cross the line without triggering it. The depth is
      // kept to just over a body length: the run arrives travelling +Z at up
      // to 11 m/s, which is 0.09 m per physics step, so 2.6 m cannot be
      // tunnelled through - while a deeper box would stop the clock metres
      // before the player actually reaches the gate.
      trigger: [LINE_FINAL_S, R_FINISH.top + 3.2, 186],
      triggerSize: [16, 7.5, 2.6],
      deckY: R_FINISH.top,
    },
    hints: buildHints(),
    route: buildRoute(),
    menuCamera: {
      pos: [-66, 15.0, -34],
      target: [26, -2, 7],
    },
    bounds: {
      min: [-88, -16, -24],
      max: [208, 22, 206],
    },
  };
}

/** The level, built once at module load. */
export const LEVEL: LevelDef = composeLevel();

/** Convenience: a freshly built copy, used when the level is reloaded. */
export function buildLevel(): LevelDef {
  return composeLevel();
}
