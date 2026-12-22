import * as THREE from 'three';

/**
 * One description of the air, shared by the sky, the haze on distant buildings
 * and the reflections in glass, so that all three always agree.
 */

/** Points from the ground to the sun: behind and to the left as the runner sets off. */
export const SUN_DIRECTION = new THREE.Vector3(-0.56, 0.74, 0.42).normalize();

/** Uniforms every material that uses `ATMOSPHERE_GLSL` has to include. */
export const atmosphereUniforms = {
  uSunDirection: { value: SUN_DIRECTION },
  /** Baked clouds: red = cover, green = how brightly lit, blue = air in front. See `Clouds.ts`. */
  uClouds: { value: null as THREE.Texture | null },
};

/** The dome texture spends most of its rows near the horizon, where the clouds are. */
export const CLOUD_MAP_GLSL = /* glsl */ `
vec2 cloudUv(vec3 dir) {
  float elevation = asin(clamp(dir.y, -1.0, 1.0)) / 1.5707963;
  return vec2(atan(dir.z, dir.x) / 6.2831853 + 0.5, sqrt(clamp(elevation, 0.0, 1.0)));
}
`;

export const ATMOSPHERE_GLSL = /* glsl */ `
uniform vec3 uSunDirection;
uniform sampler2D uClouds;

const vec3 SKY_ZENITH = vec3(0.020, 0.135, 0.520);
const vec3 SKY_MIDDLE = vec3(0.080, 0.340, 0.860);
const vec3 SKY_LOW = vec3(0.330, 0.620, 0.950);
const vec3 SKY_HORIZON = vec3(0.700, 0.860, 0.980);
const vec3 HAZE_COLOR = vec3(0.480, 0.705, 0.920);

${CLOUD_MAP_GLSL}

/** Clear sky, in linear light. */
vec3 clearSky(vec3 dir) {
  float up = clamp(dir.y, 0.0, 1.0);
  vec3 color = mix(SKY_HORIZON, SKY_LOW, smoothstep(0.0, 0.13, up));
  color = mix(color, SKY_MIDDLE, smoothstep(0.07, 0.40, up));
  color = mix(color, SKY_ZENITH, smoothstep(0.28, 1.0, up));
  float toSun = max(dot(dir, uSunDirection), 0.0);
  color += vec3(1.0, 0.93, 0.80) * (0.16 * pow(toSun, 5.0) + 0.42 * pow(toSun, 28.0));
  return color;
}

/** Sky with clouds. A higher level of detail number gives a blurrier sky, for reflections. */
vec3 skyWithClouds(vec3 dir, float lod) {
  vec3 color = clearSky(dir);
  vec3 cloud = textureLod(uClouds, cloudUv(dir), lod).rgb;
  float toSun = max(dot(dir, uSunDirection), 0.0);
  vec3 shade = vec3(0.400, 0.560, 0.780);
  vec3 lit = vec3(1.20, 1.19, 1.16) + vec3(0.50, 0.42, 0.28) * pow(toSun, 6.0);
  vec3 cloudColor = mix(shade, lit, smoothstep(0.05, 0.95, cloud.g));
  cloudColor = mix(cloudColor, SKY_HORIZON, cloud.b * 0.85);
  return mix(color, cloudColor, cloud.r);
}

/** Blends a lit surface towards the haze with distance, thicker low down in the streets. */
vec3 applyHaze(vec3 color, vec3 worldPosition, vec3 eye) {
  vec3 ray = worldPosition - eye;
  float distanceTo = length(ray);
  float low = clamp((-worldPosition.y - 8.0) / 90.0, 0.0, 1.0);
  float density = 0.00098 * (1.0 + 1.5 * low);
  float amount = 1.0 - exp(-pow(distanceTo * density, 1.22));
  vec3 dir = ray / max(distanceTo, 0.001);
  float toSun = max(dot(dir, uSunDirection), 0.0);
  vec3 haze = mix(HAZE_COLOR, SKY_HORIZON, clamp(dir.y * 3.0 + 0.35, 0.0, 1.0));
  // Down in the streets the air is in shadow, so it goes deep blue rather than white.
  haze = mix(haze, vec3(0.105, 0.270, 0.470), low * clamp(-dir.y * 1.6, 0.0, 0.85));
  haze += vec3(0.30, 0.25, 0.16) * pow(toSun, 4.0);
  return mix(color, haze, amount);
}
`;
