/**
 * Colours shared by the sky, the lights and the haze, so the far city fades into the same blue the sky
 * shows at the horizon. Hex values are sRGB; three converts them to the linear working space.
 */
import * as THREE from 'three';

export const PALETTE = {
  skyZenith: new THREE.Color('#1560c4'),
  skyMid: new THREE.Color('#429bee'),
  skyHorizon: new THREE.Color('#cde5fb'),
  /** What the environment map shows below the horizon: bounce light off a pale city. */
  skyGround: new THREE.Color('#bdc7d4'),
  sun: new THREE.Color('#ffefc6'),
  cloudLight: new THREE.Color('#ffffff'),
  cloudShade: new THREE.Color('#a9c3e8'),
  hemiSky: new THREE.Color('#e2ebfb'),
  hemiGround: new THREE.Color('#c4c6cc'),
} as const;
