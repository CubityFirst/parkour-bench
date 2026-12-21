import { ShaderChunk, Vector3 } from 'three';

/** Direction towards the sun: high in the north-west. */
export const SUN_DIRECTION = new Vector3(-0.56, 0.7, -0.44).normalize();

const vec3 = (v: Vector3): string => `vec3(${v.x.toFixed(5)}, ${v.y.toFixed(5)}, ${v.z.toFixed(5)})`;

/**
 * Colour of the clear sky in a direction. The sky dome, the haze over distant
 * buildings and the reflections in glass all call this, so they always agree.
 */
export const SKY_GLSL = /* glsl */ `
  const vec3 SUN_DIRECTION = ${vec3(SUN_DIRECTION)};

  vec3 clearSky(vec3 dir) {
    float up = max(dir.y, 0.0);
    vec3 color = mix(vec3(0.60, 0.80, 0.94), vec3(0.17, 0.46, 0.88), 1.0 - exp(-up * 6.5));
    color = mix(color, vec3(0.025, 0.17, 0.62), smoothstep(0.12, 0.95, up));
    float towardsSun = max(dot(dir, SUN_DIRECTION), 0.0);
    color += vec3(1.0, 0.92, 0.78) * (0.16 * pow(towardsSun, 5.0) + 0.42 * pow(towardsSun, 48.0));
    return color;
  }

  /** Haze in front of something 'offset' away from the eye, at height 'y'. */
  float hazeAmount(float distanceToEye, float y) {
    float low = 1.0 - smoothstep(-120.0, -24.0, y);
    return 1.0 - exp(-distanceToEye * (0.00062 + 0.0019 * low));
  }

  vec3 hazeColor(vec3 dir, float y) {
    vec3 flat_ = normalize(vec3(dir.x, 0.045, dir.z));
    vec3 color = clearSky(flat_) * vec3(0.90, 0.97, 1.0);
    // Down between the buildings the air turns a deeper blue.
    return mix(color, vec3(0.20, 0.38, 0.62), 0.72 * (1.0 - smoothstep(-112.0, -16.0, y)));
  }
`;

const FOG_PARS_VERTEX = /* glsl */ `
#ifdef USE_FOG
  varying vec3 vEyeOffset;
#endif
`;

const FOG_VERTEX = /* glsl */ `
#ifdef USE_FOG
  // World-space vector from the eye to this vertex, also right for instances.
  vEyeOffset = transpose(mat3(viewMatrix)) * mvPosition.xyz;
#endif
`;

const FOG_PARS_FRAGMENT = /* glsl */ `
#ifdef USE_FOG
  varying vec3 vEyeOffset;
  /** Share of the haze a surface shrugs off, so red stays red far away. */
  float clearAir = 0.0;
  ${SKY_GLSL}
#endif
`;

const FOG_FRAGMENT = /* glsl */ `
#ifdef USE_FOG
  {
    float eyeDistance = length(vEyeOffset);
    float worldY = cameraPosition.y + vEyeOffset.y;
    float haze = hazeAmount(eyeDistance, worldY) * (1.0 - clearAir);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(vEyeOffset / eyeDistance, worldY), haze);
  }
#endif
`;

/**
 * The sun is described by two directional lights that differ only in their
 * shadow maps: a sharp one that follows the player and a wide one that is
 * drawn once for the whole city. This picks the right one per pixel.
 */
const SUN_SHADOW = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1

  float softShadow(sampler2DShadow map, vec3 at, float size) {
    // Nine bilinear comparisons weighted as a 5x5 tent: smooth, noise-free edges.
    vec2 texel = at.xy * size + 0.5;
    vec2 base = floor(texel);
    vec2 f = texel - base;
    base -= 0.5;
    vec2 w0 = 4.0 - 3.0 * f;
    vec2 w2 = 1.0 + 3.0 * f;
    vec2 p0 = (base + (3.0 - 2.0 * f) / w0 - 2.0) / size;
    vec2 p1 = (base + (3.0 + f) / 7.0) / size;
    vec2 p2 = (base + f / w2 + 2.0) / size;
    vec3 low = vec3(
      texture(map, vec3(p0.x, p0.y, at.z)), texture(map, vec3(p1.x, p0.y, at.z)), texture(map, vec3(p2.x, p0.y, at.z)));
    vec3 middle = vec3(
      texture(map, vec3(p0.x, p1.y, at.z)), texture(map, vec3(p1.x, p1.y, at.z)), texture(map, vec3(p2.x, p1.y, at.z)));
    vec3 high = vec3(
      texture(map, vec3(p0.x, p2.y, at.z)), texture(map, vec3(p1.x, p2.y, at.z)), texture(map, vec3(p2.x, p2.y, at.z)));
    vec3 across = vec3(w0.x, 7.0, w2.x);
    return (w0.y * dot(low, across) + 7.0 * dot(middle, across) + w2.y * dot(high, across)) / 144.0;
  }

  /** With FIXED_SHADOWS_ONLY set, things that move throw no shadow here. */
  float sunShadow() {
    vec3 near = vDirectionalShadowCoord[ 0 ].xyz;
    vec2 border = abs(near.xy * 2.0 - 1.0);
    float leaving = smoothstep(0.84, 0.97, max(border.x, border.y));
    // Where one pixel spans many texels, on floors seen at a shallow angle,
    // the sharp map would only flicker. The wide one is already averaged.
    vec2 spread = fwidth(near.xy) * directionalLightShadows[ 0 ].shadowMapSize;
    leaving = max(leaving, smoothstep(5.0, 13.0, max(spread.x, spread.y)));
    #ifdef FIXED_SHADOWS_ONLY
      leaving = 1.0;
    #endif
    float lit = 0.0;
    if (leaving < 1.0) {
      near.z += directionalLightShadows[ 0 ].shadowBias;
      lit += (1.0 - leaving) *
        softShadow(directionalShadowMap[ 0 ], near, directionalLightShadows[ 0 ].shadowMapSize.x);
    }
    if (leaving > 0.0) {
      vec3 far = vDirectionalShadowCoord[ 1 ].xyz;
      vec2 outside = abs(far.xy * 2.0 - 1.0);
      far.z += directionalLightShadows[ 1 ].shadowBias;
      lit += leaving * (max(outside.x, outside.y) > 0.995
        ? 1.0
        : softShadow(directionalShadowMap[ 1 ], far, directionalLightShadows[ 1 ].shadowMapSize.x));
    }
    return lit;
  }

#endif
`;

const SUN_LIGHT = /* glsl */ `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )

  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
    directLight.color *= receiveShadow ? sunShadow() : 1.0;
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

#endif
`;

let installed = false;

/**
 * Replaces three.js's fog and directional light shader chunks. Must run before
 * the first material is compiled.
 */
export function installAtmosphere(): void {
  if (installed) return;
  installed = true;
  ShaderChunk.fog_pars_vertex = FOG_PARS_VERTEX;
  ShaderChunk.fog_vertex = FOG_VERTEX;
  ShaderChunk.fog_pars_fragment = FOG_PARS_FRAGMENT;
  ShaderChunk.fog_fragment = FOG_FRAGMENT;
  ShaderChunk.shadowmap_pars_fragment += SUN_SHADOW;

  // The stock loop over directional lights, however the build formats it.
  const loop = /#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/;
  const lights = ShaderChunk.lights_fragment_begin;
  if (!loop.test(lights)) throw new Error('three.js light shader has changed; sun light patch needs updating');
  ShaderChunk.lights_fragment_begin = lights.replace(loop, () => SUN_LIGHT);
}
