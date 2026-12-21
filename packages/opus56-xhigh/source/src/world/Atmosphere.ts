import { Color, Matrix4, ShaderChunk, Vector2, Vector3 } from 'three';
import type { Texture } from 'three';

/** Direction towards the sun: west, a little south, well up. */
export const SUN_DIRECTION = new Vector3(-0.66, 0.6, 0.36).normalize();
export const SUN_COLOR = new Color(1, 0.945, 0.86);

/** Sky colour without clouds. The sky, the haze and reflections all share it. */
export const SKY_GLSL = /* glsl */`
vec3 clearSky(vec3 dir, vec3 sun) {
  float h = max(dir.y, 0.0);
  vec3 zenith = vec3(0.016, 0.115, 0.470);
  vec3 middle = vec3(0.060, 0.310, 0.860);
  vec3 horizon = vec3(0.400, 0.690, 0.960);
  vec3 c = mix(horizon, middle, 1.0 - exp(-h * 5.2));
  c = mix(c, zenith, smoothstep(0.12, 0.95, h));
  float s = max(dot(dir, sun), 0.0);
  c += vec3(1.0, 0.90, 0.74) * (0.30 * pow(s, 6.0) + 0.55 * pow(s, 40.0));
  return c;
}
vec3 hazeTint(vec3 dir, vec3 sun) {
  vec3 flatDir = normalize(vec3(dir.x, 0.035, dir.z));
  return clearSky(flatDir, sun) * vec3(0.90, 0.95, 1.0);
}
`;

/** Uniforms shared by every lit material. */
export const shared = {
  uTime: { value: 0 },
  uSun: { value: SUN_DIRECTION },
  uGrime: { value: null as Texture | null },
  /** Static sun shadows for the course and for the whole city. */
  uCourseShadow: { value: null as Texture | null },
  uCourseMatrix: { value: new Matrix4() },
  uCityShadow: { value: null as Texture | null },
  uCityMatrix: { value: new Matrix4() },
  uFarTexel: { value: new Vector2(1 / 4096, 1 / 4096) },
};

const HAZE_PARS_VERTEX = /* glsl */`
#ifdef USE_FOG
  varying vec3 vWorldPoint;
#endif
`;

const HAZE_VERTEX = /* glsl */`
#ifdef USE_FOG
  vec4 worldPoint = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    worldPoint = instanceMatrix * worldPoint;
  #endif
  vWorldPoint = (modelMatrix * worldPoint).xyz;
#endif
`;

const HAZE_PARS_FRAGMENT = /* glsl */`
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogDensity;
  uniform vec3 uSun;
  uniform float uTime;
  uniform sampler2D uGrime;
  uniform mediump sampler2DShadow uCourseShadow;
  uniform mediump sampler2DShadow uCityShadow;
  uniform mat4 uCourseMatrix;
  uniform mat4 uCityMatrix;
  uniform vec2 uFarTexel;
  varying vec3 vWorldPoint;
  ${SKY_GLSL}

  // Distance haze, thicker towards street level.
  vec3 applyHaze(vec3 color, vec3 point) {
    vec3 ray = point - cameraPosition;
    float dist = length(ray);
    float low = 0.5 * (exp(-max(point.y + 92.0, 0.0) / 30.0) + exp(-max(cameraPosition.y + 92.0, 0.0) / 30.0));
    float amount = 1.0 - exp(-dist * fogDensity * (1.0 + 1.6 * low));
    return mix(color, hazeTint(ray / max(dist, 0.001), uSun), amount);
  }

  // How much open sky a point sees: streets are deep, roofs are open.
  float skyOpen(float y) {
    return mix(0.30, 1.0, smoothstep(-92.0, -4.0, y));
  }

  float farShadow(vec3 point, vec3 normal) {
    float lit = 1.0;
    vec3 c = (uCourseMatrix * vec4(point + normal * 0.22, 1.0)).xyz;
    vec2 e = abs(c.xy - 0.5);
    if (max(e.x, e.y) < 0.49) {
      lit = 0.25 * (
        texture(uCourseShadow, c + vec3(-0.6, -0.35, 0.0) * uFarTexel.xyx) +
        texture(uCourseShadow, c + vec3(0.6, 0.35, 0.0) * uFarTexel.xyx) +
        texture(uCourseShadow, c + vec3(-0.35, 0.6, 0.0) * uFarTexel.xyx) +
        texture(uCourseShadow, c + vec3(0.35, -0.6, 0.0) * uFarTexel.xyx));
    }
    else {
      c = (uCityMatrix * vec4(point + normal * 1.4, 1.0)).xyz;
      e = abs(c.xy - 0.5);
      if (max(e.x, e.y) < 0.495) lit = texture(uCityShadow, c);
    }
    return lit;
  }
#endif
`;

const HAZE_FRAGMENT = /* glsl */`
#ifdef USE_FOG
  gl_FragColor.rgb = applyHaze(min(gl_FragColor.rgb, vec3(12.0)), vWorldPoint);
#endif
`;

/**
 * Replaces three.js fog with the haze above, and extends its sun shadow (which
 * only covers the area round the runner) with the two static maps. Must run
 * before any material is compiled.
 */
export function installAtmosphere(): void {
  ShaderChunk.fog_pars_vertex = HAZE_PARS_VERTEX;
  ShaderChunk.fog_vertex = HAZE_VERTEX;
  ShaderChunk.fog_pars_fragment = HAZE_PARS_FRAGMENT;
  ShaderChunk.fog_fragment = HAZE_FRAGMENT;

  const lights = ShaderChunk.lights_fragment_begin;
  const start = lights.indexOf('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]');
  const end = lights.indexOf(';', start) + 1;
  if (start < 0) throw new Error('three.js shadow code has changed; update installAtmosphere()');
  const near = lights.slice(lights.indexOf('getShadow(', start), lights.lastIndexOf(' : 1.0', end));
  ShaderChunk.lights_fragment_begin = `${lights.slice(0, start)}
    if ( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) {
      vec3 shadowAt = vDirectionalShadowCoord[ i ].xyz;
      float rim = 2.0 * max( abs( shadowAt.x - 0.5 ), abs( shadowAt.y - 0.5 ) );
      float blend = smoothstep( 0.86, 0.98, rim );
      float lit = 1.0;
      if ( blend < 1.0 ) lit = ${near};
      #ifdef USE_FOG
        if ( blend > 0.0 ) {
          vec3 worldNormal = normalize( ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz );
          lit = mix( lit, farShadow( vWorldPoint, worldNormal ), blend );
        }
      #endif
      directLight.color *= lit;
    }
  ${lights.slice(end)}`;

  // Streets sit in deep canyons, so indirect light fades towards them.
  ShaderChunk.aomap_fragment += /* glsl */`
#ifdef USE_FOG
  {
    float open = skyOpen(vWorldPoint.y);
    reflectedLight.indirectDiffuse *= open * vec3(0.74, 0.92, 1.16);
    reflectedLight.indirectSpecular *= mix(0.45, 1.0, open);
  }
#endif
`;
}
