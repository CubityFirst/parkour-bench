/** Steady breeze over the city, as a unit vector on the ground. Every flag follows it, whatever way its roof is turned. */
export const WIND = { x: 0.94, z: -0.34 } as const;

/** Rotation about +Y that turns a flag modelled along local +X into the wind. */
export const WIND_YAW = Math.atan2(-WIND.z, WIND.x);
