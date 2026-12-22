import { building } from './architecture-building';
import { door, ledge, parapet, railing, skylight, stairhead } from './architecture-parts';
import { bridge, platform } from './architecture-steel';
import type { PieceBuilders } from './types';

/**
 * Buildings, roof edges, huts, decks and bridges.
 *
 *  architecture-trim       the trim sheet: all small surfaces in one texture and material
 *  architecture-sketch     local-space drawing board that feeds the merged geometry
 *  architecture-footprint  joins split buildings, finds visible walls and free roof area
 *  architecture-facade     walls: bay grid, relief, roof edge, loggias, shafts, balconies, signs
 *  architecture-roof       membrane and dressing of walkable and unreachable roofs
 *  architecture-building   composition of the above per building
 *  architecture-parts      parapets, huts, doors, upper storey, skylights, railings
 *  architecture-steel      cantilevered decks and the truss bridges
 */
export const architectureBuilders: PieceBuilders = {
  building,
  parapet,
  stairhead,
  door,
  ledge,
  platform,
  bridge,
  skylight,
  railing,
};
