import * as THREE from 'three';

/** Unit vector from the ground towards the sun (west-south-west, 41 degrees up). */
export const SUN_DIRECTION = new THREE.Vector3(-0.62, 0.66, 0.42).normalize();

/** Haze colour far away; the sky dome uses the same colour at the horizon. */
export const FOG_COLOR = new THREE.Color().setRGB(0.25, 0.6, 0.98);

/** Lighting the materials were balanced for (ACES tone mapping, exposure 1). */
export const SUN_LIGHT = { color: new THREE.Color().setRGB(1, 0.955, 0.88), intensity: 5.9 } as const;
export const SKY_LIGHT = {
  sky: new THREE.Color().setRGB(0.34, 0.6, 1),
  ground: new THREE.Color().setRGB(0.42, 0.55, 0.74),
  intensity: 1.15,
  environmentIntensity: 0.42,
} as const;

export function createFog(): THREE.FogExp2 {
  return new THREE.FogExp2(FOG_COLOR.getHex(), 0.00145);
}

/**
 * Haze colour for a view direction: brighter and warmer looking towards the
 * sun, so towers dissolve into the glare on that side of the city.
 */
export const HAZE_GLSL = /* glsl */ `
  vec3 hazeTowards(vec3 haze, vec3 direction, vec3 sunDirection) {
    float glare = max(dot(normalize(vec3(direction.x, 0.0, direction.z) + 1e-5),
      normalize(vec3(sunDirection.x, 0.0, sunDirection.z))), 0.0);
    return haze * mix(vec3(1.0), vec3(2.5, 1.45, 1.05), pow(glare, 4.0));
  }
`;
