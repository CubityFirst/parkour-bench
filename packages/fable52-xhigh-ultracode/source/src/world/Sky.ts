/**
 * Procedural golden-hour sky: gradient dome with a sun disc and glow, wispy drifting
 * clouds, and a small environment map for reflections (the same sky without the sun disc,
 * which the directional light stands for, with a skyline in the haze and the roofs of the
 * city below the horizon: what a glass facade would mirror).
 *
 * Colour pipeline. The sky is authored display-referred: the fragment shader composes the
 * colour we want to SEE (straight from the palette) and then runs it through the inverse of
 * three's ACES filmic curve, so what it outputs is scene radiance. The renderer's own tone
 * mapping turns that back into the authored colour, which means the sky looks the same
 * whether tone mapping happens in the material (drawing to the canvas) or later in a
 * post-processing pass, it follows the renderer exposure like everything else, and the
 * environment map receives real HDR radiance. It assumes ACESFilmicToneMapping, exposure 1.
 *
 * The band at the horizon is blended to the haze colour exactly the way three applies scene
 * fog (after tone mapping, in output space), so fogged-out geometry and sky meet seamlessly.
 */
import {
  BackSide,
  BoxGeometry,
  Color,
  ColorManagement,
  Matrix3,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Camera,
  type Object3D,
  type Texture,
  type WebGLCubeRenderTarget,
  type WebGLRenderer,
} from 'three';
import { PALETTE } from './Palette';

/**
 * Where the sun stands: about 33 degrees up, behind and to the right of the opening stretch
 * of the route (which runs toward -Z), so shadows fall forward-left across the roofs. The
 * route is a loop: on the stretch that heads back toward +Z the sun is high to the front-left,
 * above the frame at a level gaze.
 */
export const DEFAULT_SUN_DIRECTION: Readonly<Vector3> = new Vector3(0.45, 0.55, 0.7).normalize();

/**
 * Where in the noise field the cirrus is sampled. Chosen by eye from a sheet of candidates:
 * a few feathered fields in every heading of the route, none of them filling the view, and
 * in the opening view a single veil high in the corner of the frame.
 */
const CLOUD_OFFSET = new Vector2(23.96, 11.72);

/**
 * The heading the high wind blows along, in radians from -Z (the way the run starts) toward
 * +X. The fibres of the cirrus lie along it, and like all parallel lines overhead they close
 * in on two points of the horizon: where the wind comes from and where it goes. Seen near the
 * middle of a frame those points are the root of a fan of streaks, a plume standing behind
 * whatever is on the skyline there. At 60 degrees both are outside the frame of the opening
 * view and of the legs that run back; the legs across the wind look 30 degrees past them.
 */
export const CIRRUS_WIND_HEADING = Math.PI / 3;

/** GLSL for the matrix that turns the cloud deck so that its first axis runs along the wind. */
function glslWindRotation(heading: number): string {
  const sin = Math.sin(heading);
  const cos = Math.cos(heading);
  // Column by column: deck (x, z) becomes (along the wind, across it), the wind pointing at (sin, -cos).
  return `mat2(${[sin, cos, -cos, sin].map((value) => value.toFixed(7)).join(', ')})`;
}

const CIRRUS_WIND_ROTATION = glslWindRotation(CIRRUS_WIND_HEADING);

/** Tone of the city below the horizon as seen in reflections (sunlit stone over dark streets). */
const REFLECTED_GROUND = new Color(PALETTE.sandstone).lerp(new Color(PALETTE.street), 0.55);
/** Tone of sunlit roofs and walls in reflections. */
const REFLECTED_ROOFS = new Color(PALETTE.roof);

/** Formats a matrix as a GLSL mat3 constructor (which takes its values column by column). */
function glslMat3(matrix: Matrix3): string {
  return `mat3(${matrix.elements.map((value) => value.toFixed(7)).join(', ')})`;
}

// The two matrices of three's ACESFilmicToneMapping (see tonemapping_pars_fragment), inverted.
const ACES_INPUT_INVERSE = glslMat3(
  new Matrix3().set(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777).invert(),
);
const ACES_OUTPUT_INVERSE = glslMat3(
  new Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602).invert(),
);

const VERTEX_SHADER = /* glsl */ `
varying vec3 vDirection;

void main() {
  vDirection = position;
  // Rotation only: the dome stays centred on whichever camera draws it, with no per-frame bookkeeping.
  vec4 clipPosition = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  // z = w pins the dome to the far plane, so its size never has to match the camera range.
  gl_Position = clipPosition.xyww;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uSunDirection;
uniform float uTime;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSunGlow;
uniform vec3 uCloud;
uniform vec3 uHaze;
uniform vec2 uCloudOffset;
#ifdef SKY_ENVIRONMENT
uniform vec3 uGround;
uniform vec3 uRoofs;
#endif

varying vec3 vDirection;

#include <common>
#include <dithering_pars_fragment>

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 t = fract(p);
  t = t * t * (3.0 - 2.0 * t);
  return mix(
    mix(hash21(cell), hash21(cell + vec2(1.0, 0.0)), t.x),
    mix(hash21(cell + vec2(0.0, 1.0)), hash21(cell + vec2(1.0, 1.0)), t.x),
    t.y
  );
}

// Four octaves, each rotated so the lattice never lines up with itself. Returns 0..1.
float fbm(vec2 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int octave = 0; octave < 4; octave++) {
    sum += amplitude * valueNoise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3;
    amplitude *= 0.5;
  }
  return sum / 0.9375;
}

#ifdef SKY_ENVIRONMENT
// The city as a mirror sees it. Glass needs something to reflect: a plain sky gradient turns a
// curtain wall into a painted panel, most of all at arm's length during a wall run.

// How much of a direction is covered by a ring of buildings, 'columns' of them around the
// horizon, a quarter of the plots empty, tops between 'low' and 'high' (tangent of elevation).
float skylineRing(vec3 dir, float columns, float low, float high, float seed) {
  float column = floor((atan(dir.z, dir.x) / 6.2831853 + 0.5) * columns);
  float tall = hash21(vec2(column, seed));
  float built = step(0.25, hash21(vec2(column, seed + 7.0)));
  float top = mix(low, high, tall * tall) * built;
  float elevation = dir.y / max(length(dir.xz), 1e-4);
  return 1.0 - smoothstep(top - 0.004, top + 0.004, elevation);
}

// Pale roofs between dark streets, seen from above. 'depth' is the sine of the angle below the horizon.
float roofBlocks(vec3 dir, float depth) {
  vec2 plan = 1.6 * dir.xz / max(depth, 0.02);
  vec2 inBlock = abs(fract(plan) - 0.5);
  // Soft edges: the map is only a few hundred texels across, and hard ones would show its grid.
  float roof = step(0.3, hash21(floor(plan) + 40.0)) * (1.0 - smoothstep(0.3, 0.42, max(inBlock.x, inBlock.y)));
  // Toward the horizon the blocks shrink below a texel: fade them into the plain tone instead.
  return roof * smoothstep(0.07, 0.3, depth);
}
#endif

// Inverse of three's ACESFilmicToneMapping at exposure 1: the scene radiance that will be
// tone mapped back to exactly this display colour.
vec3 displayToScene(vec3 color) {
  // Stay just below the curve's white point, where the inverse runs off to infinity.
  vec3 y = clamp(${ACES_OUTPUT_INVERSE} * color, 0.0, 0.995);
  // RRTAndODTFit(v) = y rearranged into a quadratic a*v^2 + b*v + c = 0 (positive root).
  vec3 a = 1.0 - 0.983729 * y;
  vec3 b = 0.0245786 - 0.4329510 * y;
  vec3 c = -(0.000090537 + 0.238081 * y);
  vec3 v = (-b + sqrt(b * b - 4.0 * a * c)) / (2.0 * a);
  return max(${ACES_INPUT_INVERSE} * v, 0.0) * 0.6;
}

void main() {
  vec3 dir = normalize(vDirection);
  float height = max(dir.y, 0.0); // sine of the elevation above the horizon
  float sunCos = dot(dir, uSunDirection);
  float towardSun = max(sunCos, 0.0);
  vec2 sunBearing = normalize(uSunDirection.xz);
  // 1 when facing the sun's compass bearing, 0 with the sun at our back.
  float sunSide = 0.5 + 0.5 * dot(normalize(dir.xz + vec2(1e-5)), sunBearing);

  // Clear blue overhead easing to pale blue, then a peach band that hugs the horizon.
  // The band is taller, stronger and brighter on the sun's side of the sky.
  vec3 color = mix(uMid, uZenith, smoothstep(0.0, 0.62, height));
  float band = exp(-height * mix(9.0, 4.5, sunSide));
  color = mix(color, uHorizon, band * mix(0.62, 1.0, sunSide));
  color *= 1.0 + 0.12 * band * sunSide * sunSide;

  // The glow around the sun. Its wide part is laid over the sky as light (a screen), never mixed
  // into it: halfway between sky blue and sun gold lies a flat grey, and a wide mixed-in bloom
  // spread that grey over a third of the frame on the legs that run toward the sun. Only the
  // last few degrees around the disc turn gold.
  vec3 glow = mix(uHorizon, uSunGlow, 0.45);
  color = 1.0 - (1.0 - color) * (1.0 - glow * 0.16 * pow(towardSun, 20.0));
  color = mix(color, glow, 0.36 * pow(towardSun, 60.0));

  if (dir.y > 0.0) {
    // High cirrus only: thin, translucent, feathered. Flatten the view ray onto a cloud deck;
    // the generous offset keeps the deck from squashing into stripes toward the horizon.
    vec2 deck = dir.xz / (dir.y + 0.34);
    vec2 drift = uTime * vec2(0.0034, 0.0012);
    // The first axis of the flow runs along the wind (see CIRRUS_WIND_HEADING).
    vec2 flow = ${CIRRUS_WIND_ROTATION} * deck + drift + uCloudOffset;
    // A slow, wide meander bends the flow: no fibre is a straight line, and none curls into
    // an arc either.
    vec2 meander = vec2(valueNoise(flow * 0.5 + 3.7), valueNoise(flow * 0.5 + 19.1)) - 0.5;
    vec2 combed = flow + 1.1 * meander;

    // Soft tufts, combed into fibres by a finer and more stretched noise, and present only in
    // scattered fields: most of the sky stays clear.
    float tufts = fbm(combed * vec2(0.8, 1.7));
    float fibres = fbm(combed * vec2(1.6, 6.5) + 31.7);
    float fields = smoothstep(0.38, 0.7, valueNoise(flow * 0.7 + 9.1));
    float cirrus = smoothstep(0.46, 0.86, tufts + 0.34 * (fibres - 0.5)) * fields;
    cirrus *= mix(0.5, 1.0, smoothstep(0.3, 0.7, fibres));
    // Every lane of fibres thins out and thickens at places of its own, so a field is made of
    // strokes of all lengths: a sheaf of streaks that all start and end together is a plume.
    cirrus *= mix(0.25, 1.0, smoothstep(0.24, 0.56, valueNoise(combed * vec2(0.85, 4.6) + 57.3)));

    // Clouds have thinned to nothing well above the skyline (a streak that rises from behind
    // a tower reads as its smoke), and they stay out of the glare.
    float fade = smoothstep(0.06, 0.46, dir.y) * (1.0 - 0.75 * pow(towardSun, 5.0));
    // Display colours stay below white: cream overhead, picking up the peach of the horizon
    // lower down and the glow of the sun on its side of the sky.
    vec3 lit = mix(uCloud, uHorizon, 0.4 * (1.0 - smoothstep(0.1, 0.6, dir.y)));
    lit = mix(lit, uSunGlow, 0.5 * towardSun);
    color = mix(color, lit, 0.55 * cirrus * fade);
  }

  #ifndef SKY_ENVIRONMENT
    // The sun itself: a tight halo and the disc. Left out of the environment map, where the
    // directional light already stands for it (it would light shadows and double highlights).
    float halo = 0.42 * pow(towardSun, 700.0) + 1.0 * pow(towardSun, 5000.0);
    float disc = smoothstep(0.99982, 0.99994, sunCos);
    color += uSunGlow * (halo + 4.0 * disc);
  #endif

  // How much of the horizon haze covers this direction (all of it at and below the horizon).
  float haze = 1.0 - smoothstep(0.0, 0.075, dir.y);

  #ifdef SKY_ENVIRONMENT
    // Haze first, then two rings of skyline standing in it: a low pale one far out, and a
    // taller one nearer by that is ivory where the sun strikes it and dusky against the light.
    color = mix(color, uHaze, haze);
    color = mix(color, mix(uHaze, uGround, 0.3), skylineRing(dir, 110.0, 0.015, 0.11, 3.0));
    vec3 nearTone = mix(mix(uRoofs, uHaze, 0.35), mix(uGround, uHaze, 0.25), smoothstep(0.25, 0.75, sunSide));
    color = mix(color, nearTone, skylineRing(dir, 46.0, 0.03, 0.3, 11.0));
    // Below the horizon: the roofs of the city, never black.
    vec3 below = mix(uGround, uRoofs, 0.55 * roofBlocks(dir, -dir.y));
    color = mix(color, below, smoothstep(0.0, 0.05, -dir.y));
  #endif

  gl_FragColor = vec4(displayToScene(color), 1.0);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>

  #ifndef SKY_ENVIRONMENT
    // Same place in the pipeline as three's fog_fragment, so the far end of the fogged city and
    // the bottom of the sky are the same colour whatever the render target is.
    gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, haze);
  #endif

  #include <dithering_fragment>
}
`;

function createSkyMaterial(sunDirection: Vector3, forEnvironment: boolean): ShaderMaterial {
  return new ShaderMaterial({
    name: forEnvironment ? 'sky-environment' : 'sky',
    defines: forEnvironment ? { SKY_ENVIRONMENT: '' } : {},
    uniforms: {
      uSunDirection: { value: sunDirection },
      uTime: { value: 0 },
      uZenith: { value: new Color(PALETTE.skyZenith) },
      uMid: { value: new Color(PALETTE.skyMid) },
      uHorizon: { value: new Color(PALETTE.skyHorizon) },
      uSunGlow: { value: new Color(PALETTE.sunGlow) },
      uCloud: { value: new Color(PALETTE.cloud) },
      uHaze: { value: new Color(PALETTE.haze) },
      uCloudOffset: { value: CLOUD_OFFSET },
      uGround: { value: REFLECTED_GROUND },
      uRoofs: { value: REFLECTED_ROOFS },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: BackSide,
    depthTest: false,
    depthWrite: false,
    fog: false,
    // The gradient is smooth enough to band on an 8-bit canvas without it.
    dithering: !forEnvironment,
  });
}

export class Sky {
  /** Sky dome, sun and clouds. Add to the scene. Not affected by fog. */
  readonly object: Object3D;
  /** Unit vector pointing from the world toward the sun. */
  readonly sunDirection = DEFAULT_SUN_DIRECTION.clone();

  // Only the direction of each fragment matters, so a cube carries the view rays as well as a sphere would.
  private readonly geometry = new BoxGeometry(2, 2, 2);
  private readonly material = createSkyMaterial(this.sunDirection, false);
  private readonly environmentTargets: WebGLCubeRenderTarget[] = [];

  constructor() {
    const dome = new Mesh(this.geometry, this.material);
    dome.name = 'sky';
    dome.frustumCulled = false;
    // Drawn before everything else, like a scene background: the rest of the frame paints over it.
    dome.renderOrder = -1000;
    dome.matrixAutoUpdate = false;

    const haze = new Color(PALETTE.haze);
    const hazeUniform = this.material.uniforms.uHaze.value as Color;
    dome.onBeforeRender = (renderer) => {
      // Mirrors what three does for fog colours: output space on the canvas, working space in a render target.
      const colorSpace =
        renderer.getRenderTarget() === null ? renderer.outputColorSpace : ColorManagement.workingColorSpace;
      haze.getRGB(hazeUniform, colorSpace);
    };
    this.object = dome;
  }

  /**
   * Renders the sky into a prefiltered environment map (for glass and metal reflections).
   * The texture belongs to the sky and is released by `dispose()`.
   */
  createEnvironment(renderer: WebGLRenderer): Texture {
    const material = createSkyMaterial(this.sunDirection, true);
    material.uniforms.uTime.value = this.material.uniforms.uTime.value;
    const scene = new Scene();
    scene.add(new Mesh(this.geometry, material));

    const generator = new PMREMGenerator(renderer);
    const target = generator.fromScene(scene, 0, 0.1, 10);
    generator.dispose();
    material.dispose();

    this.environmentTargets.push(target);
    return target.texture;
  }

  /**
   * Drifts the clouds. The dome needs no repositioning: its vertex shader ignores the camera
   * translation, so it is centred on the eye for every camera that draws it.
   */
  update(dt: number, _camera: Camera): void {
    this.material.uniforms.uTime.value += dt;
  }

  dispose(): void {
    this.object.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
    for (const target of this.environmentTargets) target.dispose();
    this.environmentTargets.length = 0;
  }
}
