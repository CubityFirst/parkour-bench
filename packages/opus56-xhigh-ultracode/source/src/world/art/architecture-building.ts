import { accentColor } from '../../render/palette';
import type { FacadeStyle, LevelDefinition } from '../types';
import { drawHiddenWall, TONE, Wall } from './architecture-facade';
import { describeMass, isOpenAir, rectIn, type Mass, type Rect, type WallEdge } from './architecture-footprint';
import { dressServiceRoof, dressWalkableRoof, roofEdgeShade, roofMembrane } from './architecture-roof';
import { Sketch } from './architecture-sketch';
import type { PieceBuilder } from './types';

/** Roofs this far below the running line are only looked at, never walked on. */
const LOOK_DOWN = 8;
/** Low extensions end this far below the main roof, well under the height where a fall is over. */
const ANNEX_DROP = 32;
const ANNEX_DEPTH = 5.2;
const WIDEST_GAP = 18;
const WHITE = { color: TONE.white };

/** A course building: outer walls with roof edge, membrane, and whatever stands on or lies in it. */
export const building: PieceBuilder = (piece, context) => {
  const { level } = context;
  const mass = describeMass(piece, level);
  if (!mass) return;
  const sketch = Sketch.on(context, { ...piece, y: 0 });
  const style = piece.facade ?? 'ribbon';
  const accent = accentColor(piece.accent);

  const shallow = mass.edges.some((edge) => edge.footing !== null);
  mass.edges.forEach((edge, i) => {
    const at = sketch.at(edge.x, 0, edge.z, edge.turn);
    if (edge.hidden) {
      drawHiddenWall(at, edge.length, mass.top);
      return;
    }
    const wall = new Wall({ ...edge, sketch: at, height: mass.top, style, accent, shallow, seed: piece.section * 100 + piece.variant * 10 + i });
    composeWall(wall, edge, style, piece.variant);
    wall.draw();
    if (edge.side === 's') addAnnex(at, mass, edge, style, accent, level);
  });

  roofMembrane(sketch, mass.rects, mass.top);
  roofEdgeShade(sketch, mass);
  if (isWalkable(mass, level)) {
    dressWalkableRoof(sketch, mass, level);
  } else {
    const tower = !level.path.some((p) => p.y > mass.top);
    const sign = tower && piece.accent === 'orange' ? 1 : undefined;
    dressServiceRoof(sketch, clearOfPosts(mass, level), mass.top, piece.variant + 17, { accent, tower, sign });
  }
  sketch.commit();
};

/** The wider part of a service roof next to the posts that stand on it. */
function clearOfPosts(mass: Mass, level: LevelDefinition): Rect {
  const roof = mass.rects[0];
  const posts = level.pieces
    .filter((p) => p.kind === 'post' && Math.abs(p.y - mass.top) < 0.01)
    .map((p) => rectIn(mass.lead, p))
    .filter((r) => r.x1 > roof.x0 && r.x0 < roof.x1 && r.z1 > roof.z0 && r.z0 < roof.z1);
  if (posts.length === 0) return roof;
  const left = Math.min(...posts.map((r) => r.x0));
  const right = Math.max(...posts.map((r) => r.x1));
  return left - roof.x0 > roof.x1 - right ? { ...roof, x1: left - 0.4 } : { ...roof, x0: right + 0.4 };
}

/** The runner comes past at about this height, so everything on top has to stay flat. */
function isWalkable(mass: Mass, level: LevelDefinition): boolean {
  const reach = Math.hypot(mass.lead.w, mass.lead.d);
  return level.path.some(
    (p) => Math.abs(p.y - mass.top) < LOOK_DOWN * 0.5 && Math.hypot(p.x - mass.lead.x, p.z - mass.lead.z) < reach,
  );
}

/**
 * Places features on the bay grid. The entry side ('s') is what the runner sees while flying towards
 * the roof, so it gets the accent storey right under the roof edge; flanks and rears carry the
 * technical side of the building.
 */
function composeWall(wall: Wall, edge: WallEdge, style: FacadeStyle, variant: number): void {
  const { bays, rows, random } = wall;
  if (bays === 0) return;
  const last = bays - 1;
  const half = edge.length / 2;

  // Every corner gets one rain pipe: on the wall that starts there.
  const cornerPipe = -half + 0.24;

  if (edge.side === 's') {
    switch (style) {
      case 'ribbon':
        wall.loggia(0, bays, 0);
        wall.shaft(variant % 2 ? last : 0, 2, rows);
        wall.balconies(variant % 2 ? 0 : last, 3, 11, false);
        break;
      case 'grid':
        wall.loggia(variant % 2 ? 0 : bays - 3, variant % 2 ? 3 : bays, 0);
        scatterInfill(wall, 0.24, 1, 12);
        wall.downpipe(cornerPipe);
        break;
      case 'panel':
        wall.loggia(0, bays, 0);
        wall.signboard(0, wall.lineY(1) - 1.1, bays > 3 ? 6 : 4.6, variant);
        wall.balconies(0, 1, 11, true);
        wall.balconies(last, 1, 11, true);
        break;
      case 'curtainDark':
        for (let bay = 0; bay < bays; bay++) wall.infill(bay, 1);
        wall.shaft(variant % 2 ? 0 : last, 2, rows, WHITE);
        break;
      case 'curtainBlue':
        wall.shaft(0, 0, rows, WHITE);
        for (let bay = 1; bay < bays; bay++) wall.infill(bay, 0);
        scatterInfill(wall, 0.1, 1, 14);
        break;
      case 'louvre':
        break;
    }
    return;
  }

  // Flanks and rear.
  const masonry = style === 'grid' || style === 'panel' || style === 'ribbon';
  if (masonry && edge.length > 6) wall.downpipe(cornerPipe);
  if (edge.side !== 'n') {
    const core = Math.floor(random() * bays);
    wall.shaft(core, style === 'panel' ? 1 : 0, rows, variant % 3 === 0 ? WHITE : wall.accent);
    if (edge.length > 14) wall.signboard((random() - 0.5) * (edge.length - 10), wall.lineY(2) - 0.6, 6.4, variant + 1);
    if (style !== 'curtainBlue') wall.riser(wall.bayX(Math.floor(random() * bays)), 0, 5 + Math.floor(random() * 6));
  }
  if (masonry) {
    if (bays > 3) {
      const first = Math.floor(random() * (bays - 2));
      wall.loggia(first, first + 2, 1);
    }
    wall.splitUnits(Math.round(bays * 1.6), 1, 10);
  }
}

function scatterInfill(wall: Wall, density: number, row0: number, row1: number): void {
  for (let row = row0; row < Math.min(row1, wall.rows); row++) {
    for (let bay = 0; bay < wall.bays; bay++) if (wall.random() < density) wall.infill(bay, row);
  }
}

/**
 * Lower extension in front of an entry wall. It gives the gaps a readable depth: a roof with
 * equipment halfway down instead of a bare shaft to the street.
 */
function addAnnex(at: Sketch, mass: Mass, edge: WallEdge, style: FacadeStyle, accent: number, level: LevelDefinition): void {
  const { lead } = mass;
  if (edge.footing || edge.length < 10) return;
  const width = edge.length - 3;
  const ahead = (from: number, to: number): Rect => ({
    x0: edge.x - width / 2,
    x1: edge.x + width / 2,
    z0: edge.z + from,
    z1: edge.z + to,
  });
  // Only between two buildings of the course: anything wider is a street or the canal.
  if (!isOpenAir(level, lead, ahead(0.6, ANNEX_DEPTH + 3)) || isOpenAir(level, lead, ahead(0.6, WIDEST_GAP))) return;
  const height = mass.top - ANNEX_DROP - (lead.variant % 3) * 3.5;
  const side = { height, style, accent, parapet: false, footing: null, shallow: false, panels: [], leftConvex: true, rightConvex: true };
  const seed = lead.section * 700 + lead.variant;
  new Wall({ ...side, sketch: at.at(0, 0, ANNEX_DEPTH), length: width, seed }).draw();
  new Wall({ ...side, sketch: at.at(width / 2, 0, ANNEX_DEPTH / 2, Math.PI / 2), length: ANNEX_DEPTH, seed, rightConvex: false }).draw();
  new Wall({ ...side, sketch: at.at(-width / 2, 0, ANNEX_DEPTH / 2, -Math.PI / 2), length: ANNEX_DEPTH, seed, leftConvex: false }).draw();
  const area = { x0: -width / 2, x1: width / 2, z0: 0, z1: ANNEX_DEPTH };
  roofMembrane(at, [area], height);
  at.contact([-width / 2, height + 0.01, 0], [width, 0, 0], [0, 0, 1.2], 0.8);
  dressServiceRoof(at, area, height, seed, { accent });
}
