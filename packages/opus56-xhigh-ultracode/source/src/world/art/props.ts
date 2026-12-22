import { equipmentBuilders } from './props-equipment';
import { markingBuilders } from './props-markings';
import { routeBuilders } from './props-route';
import { structureBuilders } from './props-structures';
import type { PieceBuilders } from './types';

/** Everything that stands on the roofs: route objects, technical equipment, markings, flags, gates. */
export const propBuilders: PieceBuilders = {
  ...routeBuilders,
  ...structureBuilders,
  ...markingBuilders,
  ...equipmentBuilders,
};
