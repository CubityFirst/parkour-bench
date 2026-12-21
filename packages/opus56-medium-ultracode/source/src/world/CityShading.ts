import { type Color, DataTexture, FloatType, type IUniform, RedFormat, type Texture, Vector4, type WebGLProgramParametersWithUniforms } from 'three';
import { PALETTE } from './Palette';
import { displayColour } from './SkyShader';

/**
 * Shader pieces shared by everything in the city: long-range sun shadows,
 * cooler light towards the street, and haze with some colour in it.
 */

/** Stands in until a city exists: nothing is in shadow. */
const noSkyline = new DataTexture(new Float32Array([-10000]), 1, 1, RedFormat, FloatType);
noSkyline.needsUpdate = true;

interface CityUniforms {
  /** Per ground position: the height below which the sun is blocked. */
  citySkyline: IUniform<Texture>;
  /** Origin x, origin z, 1 / width, 1 / depth of that map. */
  citySkylineArea: IUniform<Vector4>;
  cityAir: IUniform<Color>;
  cityTime: IUniform<number>;
}

/** One set of uniform objects, so a change reaches every city material at once. */
export const cityUniforms: CityUniforms = {
  citySkyline: { value: noSkyline },
  citySkylineArea: { value: new Vector4(0, 0, 1, 1) },
  // Fog is mixed after tone mapping, so this has to be a display colour too.
  cityAir: { value: displayColour(PALETTE.air) },
  cityTime: { value: 0 },
};

export function setSkyline(texture: Texture | null, area = new Vector4(0, 0, 1, 1)): void {
  cityUniforms.citySkyline.value = texture ?? noSkyline;
  cityUniforms.citySkylineArea.value.copy(area);
}

const VERTEX_PARS = /* glsl */ `#include <common>
  varying vec3 vCityPos;
  varying vec3 vCityNormal;`;

const VERTEX_MAIN = /* glsl */ `#include <project_vertex>
  vec4 cityPos = vec4(transformed, 1.0);
  vec3 cityNormal = objectNormal;
  #ifdef USE_INSTANCING
    cityPos = instanceMatrix * cityPos;
    // Instances are stretched, so undo the scale to keep normals true.
    mat3 cityTurn = mat3(instanceMatrix);
    vec3 cityScale = vec3(dot(cityTurn[0], cityTurn[0]), dot(cityTurn[1], cityTurn[1]), dot(cityTurn[2], cityTurn[2]));
    cityNormal = cityTurn * (cityNormal / max(cityScale, vec3(1e-8)));
  #endif
  vCityPos = (modelMatrix * cityPos).xyz;
  vCityNormal = normalize(mat3(modelMatrix) * cityNormal);`;

const FRAGMENT_PARS = /* glsl */ `#include <common>
  uniform sampler2D citySkyline;
  uniform vec4 citySkylineArea;
  uniform vec3 cityAir;
  varying vec3 vCityPos;
  varying vec3 vCityNormal;

  float citySunlight() {
    // Look just outside the wall, or every building would shade itself.
    vec2 at = (vCityPos.xz + vCityNormal.xz * 2.0 - citySkylineArea.xy) * citySkylineArea.zw;
    if (any(lessThan(at, vec2(0.0))) || any(greaterThan(at, vec2(1.0)))) return 1.0;
    // Compare with the four nearest cells, then blend the answers. Blending the
    // heights first would give every shadow edge a staircase outline.
    ivec2 last = textureSize(citySkyline, 0) - 1;
    vec2 cell = at * vec2(last + 1) - 0.5;
    ivec2 low = ivec2(floor(cell));
    vec2 blend = cell - vec2(low);
    vec4 blockedBelow = vec4(
      texelFetch(citySkyline, clamp(low, ivec2(0), last), 0).r,
      texelFetch(citySkyline, clamp(low + ivec2(1, 0), ivec2(0), last), 0).r,
      texelFetch(citySkyline, clamp(low + ivec2(0, 1), ivec2(0), last), 0).r,
      texelFetch(citySkyline, clamp(low + ivec2(1, 1), ivec2(0), last), 0).r);
    vec4 lit = smoothstep(blockedBelow - 1.6, blockedBelow - 0.3, vec4(vCityPos.y));
    vec2 rows = mix(lit.xz, lit.yw, blend.x);
    return mix(rows.x, rows.y, blend.y);
  }

  /** Little sky reaches the street: this grounds the towers for free. */
  vec3 cityStreetShade() {
    return mix(vec3(0.72, 0.8, 0.9), vec3(1.0), smoothstep(-92.0, -20.0, vCityPos.y));
  }`;

/** Needs the ReflectedLight struct, which three declares after <common>. */
const FRAGMENT_SUN_PARS = /* glsl */ `#include <lights_physical_pars_fragment>
  void applyCitySunlight(inout ReflectedLight light) {
    float sunlight = citySunlight();
    light.directDiffuse *= sunlight;
    light.directSpecular *= sunlight;
  }`;

const SUN = /* glsl */ `#include <lights_fragment_end>
  applyCitySunlight(reflectedLight);`;

const STREET_SHADE = /* glsl */ `#include <color_fragment>
  diffuseColor.rgb *= cityStreetShade();`;

const HAZE = /* glsl */ `
  #ifdef USE_FOG
    float cityHaze = smoothstep(fogNear, fogFar, distance(vCityPos, cameraPosition));
    vec3 cityHazeColour = mix(cityAir, fogColor, smoothstep(0.1, 0.8, cityHaze));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, cityHazeColour, cityHaze * 0.94);
    // Air gathers between the buildings, so the street looks as far down as it is.
    gl_FragColor.rgb = mix(gl_FragColor.rgb, cityAir, 0.34 * smoothstep(-25.0, -95.0, vCityPos.y));
  #endif`;

/**
 * Call from a standard material's onBeforeCompile. A material that rewrites how
 * colour or light is applied passes its own chunks, built from the same functions.
 */
export function applyCityShading(shader: WebGLProgramParametersWithUniforms, chunks: { colour?: string; light?: string } = {}): void {
  Object.assign(shader.uniforms, cityUniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', VERTEX_PARS)
    .replace('#include <project_vertex>', VERTEX_MAIN);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', FRAGMENT_PARS)
    .replace('#include <lights_physical_pars_fragment>', FRAGMENT_SUN_PARS)
    .replace('#include <color_fragment>', chunks.colour ?? STREET_SHADE)
    .replace('#include <lights_fragment_end>', chunks.light ?? SUN)
    .replace('#include <fog_fragment>', HAZE);
}
