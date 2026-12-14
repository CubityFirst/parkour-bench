import * as THREE from 'three';

/**
 * Shared material library. Every static mesh in the game (level + background city)
 * uses one of these, so the whole city renders with a handful of shader programs.
 *
 * All patterns are procedural and computed in WORLD SPACE inside the shaders
 * (MeshStandardMaterial + onBeforeCompile), so geometry needs no special UVs and the
 * look is independent of object scale. This works for plain meshes and InstancedMesh alike.
 *
 *  - facade / facadeGlass: window bands and mullions come from world position + world normal.
 *    Faces pointing up render as plain light-gray roof, faces pointing down as plain gray soffit,
 *    so a single box is a complete building. Floors are 3.6 m measured from street level (y = 0),
 *    which keeps window rows aligned between neighbouring buildings.
 *  - roof / roofAlt / concrete: very low contrast world-space concrete noise; roofs add faint tile seams.
 *  - InstancedMesh.instanceColor (if present) tints a material per instance (used by the city).
 *
 * Every library material also applies the shared atmosphere: distance fog (scene.fog, evaluated with
 * the true camera distance and before tone mapping) plus extra haze in the low street canyons, and a
 * per-material scale of the scene.environment lighting.
 */
export interface MaterialLibrary {
  /** Bright white rooftop concrete (top faces of buildings, walkable surfaces). */
  roof: THREE.MeshStandardMaterial;
  /** Slightly darker light-gray roof variant (tar/gravel patches, walkways) for variety. */
  roofAlt: THREE.MeshStandardMaterial;
  /** White office facade with horizontal window bands (building side faces). */
  facade: THREE.MeshStandardMaterial;
  /** Blue-tinted reflective glass curtain wall (glass skyscraper side faces). */
  facadeGlass: THREE.MeshStandardMaterial;
  /** Light gray concrete: parapets, ledges, stair housings, plinths. */
  concrete: THREE.MeshStandardMaterial;
  /** Mid gray painted metal: railings, beams, unit casings, posts. */
  trim: THREE.MeshStandardMaterial;
  /** Dark charcoal: grates, vent openings, door frames, cable trays. */
  dark: THREE.MeshStandardMaterial;
  /** Runner-vision red: traversal elements (vault blocks, wall-run panels, pipes, ramps, doors). */
  red: THREE.MeshStandardMaterial;
  /** Brighter, slightly emissive red for checkpoints, finish markers and edge stripes (blooms in high quality). */
  redGlow: THREE.MeshStandardMaterial;
  /** Clean painted white metal: AC units, panels, signs. */
  white: THREE.MeshStandardMaterial;
  /** Transparent tinted skylight / balustrade glass. */
  glass: THREE.MeshStandardMaterial;
  /** Sparse warm accent (orange) for billboards/flags in the background. */
  orange: THREE.MeshStandardMaterial;
}

export type MaterialKey = keyof MaterialLibrary;

/**
 * Uniforms shared by every world material (and mirrored by the sky shader).
 * Environment writes them once at construction; they are plain uniform objects so
 * every compiled program sees updates without recompiling.
 */
export const atmosphereUniforms = {
  /** Unit vector pointing from the scene toward the sun (world space). */
  rlSunDirection: { value: new THREE.Vector3(0.413, 0.766, 0.492).normalize() },
  /** Extra (linear) haze colour added when looking toward the sun. */
  rlHazeSunColor: { value: new THREE.Color().setRGB(0.3, 0.24, 0.15, THREE.LinearSRGBColorSpace) },
  /** Street haze: x = density per meter, y = height falloff (m), z = max opacity, w = base height (m). */
  rlHeightFog: { value: new THREE.Vector4(0.0032, 26, 0.5, 0) },
};

/** Which procedural surface a material renders. Materials of the same kind share one program. */
type SurfaceKind = 'facade' | 'glassFacade' | 'concrete' | 'plain' | 'glow';

interface SurfaceSetup {
  kind: SurfaceKind;
  /** Multiplier for diffuse image-based lighting from scene.environment. */
  envDiffuse: number;
  /** Multiplier for specular reflections of scene.environment. */
  envSpecular: number;
  /** Kind specific uniforms. */
  uniforms?: Record<string, THREE.IUniform>;
}

/** Options for {@link applyWorldLook}. */
export interface WorldLookOptions {
  /** Diffuse environment lighting multiplier (library default 0.35). */
  envDiffuse?: number;
  /** Specular environment reflection multiplier (library default 1). */
  envSpecular?: number;
  /** Flag the surface for bloom like `redGlow` (high quality only). */
  glow?: boolean;
}

// ---------------------------------------------------------------------------------------------
// GLSL snippets
// ---------------------------------------------------------------------------------------------

/** Declarations shared by the vertex and fragment stage. */
const GLSL_COMMON = /* glsl */ `
varying vec3 vRlWorldPos;
varying vec3 vRlWorldNormal;
// flat: the seed is constant per building; plain interpolation adds per-pixel rounding jitter that
// the window hashes amplify into speckled panes.
flat varying float vRlSeed;

// Hash without sine (Dave Hoskins): well distributed and stable for large world coordinates.
float rlHash12( vec2 p ) {
	vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
	p3 += dot( p3, p3.yzx + 33.33 );
	return fract( ( p3.x + p3.y ) * p3.z );
}
`;

/**
 * Injected right after <worldpos_vertex>. That chunk only computes `worldPosition` when shadows or
 * env maps are active, so the same math is repeated unconditionally here (batching + instancing +
 * model matrix), which makes the patterns work for InstancedMesh buildings too.
 */
const GLSL_VERTEX_WORLD = /* glsl */ `
	{
		vec4 rlWorld = vec4( transformed, 1.0 );
		#ifdef USE_BATCHING
			rlWorld = batchingMatrix * rlWorld;
		#endif
		#ifdef USE_INSTANCING
			rlWorld = instanceMatrix * rlWorld;
		#endif
		rlWorld = modelMatrix * rlWorld;
		vRlWorldPos = rlWorld.xyz;
		// transformedNormal is the view-space normal (instance scale already compensated by three).
		// v * M multiplies with the transpose, i.e. applies the inverse view rotation -> world space.
		vRlWorldNormal = ( vec4( transformedNormal, 0.0 ) * viewMatrix ).xyz;
		// Per building seed from the object / instance origin (stable while the object is static).
		vec3 rlOrigin = modelMatrix[ 3 ].xyz;
		#ifdef USE_INSTANCING
			rlOrigin += mat3( modelMatrix ) * instanceMatrix[ 3 ].xyz;
		#endif
		vRlSeed = rlHash12( floor( rlOrigin.xz * 0.5 ) * 0.731 + vec2( 13.1, 7.7 ) );
	}
`;

/** Fragment helpers and the uniforms every library material has. */
const GLSL_FRAGMENT_PARS = /* glsl */ `
uniform float rlEnvDiffuse;
uniform float rlEnvSpecular;
uniform vec3 rlSunDirection;
uniform vec3 rlHazeSunColor;
uniform vec4 rlHeightFog;

// Smooth value noise in [0, 1].
float rlNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	vec2 u = f * f * ( 3.0 - 2.0 * f );
	float a = rlHash12( i );
	float b = rlHash12( i + vec2( 1.0, 0.0 ) );
	float c = rlHash12( i + vec2( 0.0, 1.0 ) );
	float d = rlHash12( i + vec2( 1.0, 1.0 ) );
	return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y );
}

// Integral from 0 to x of a pulse train that is 1 on [a, b) of every period and 0 elsewhere.
float rlPulseIntegral( float x, float period, float a, float b ) {
	float cell = floor( x / period );
	return cell * ( b - a ) + clamp( x - cell * period - a, 0.0, b - a );
}

// Box-filtered pulse train: average coverage of the [a, b) stripes over a pixel footprint of width w
// centred on x. Once the footprint exceeds a period the result converges to (b - a) / period, so
// distant facades fade to their average colour instead of shimmering (analytic anti-aliasing).
float rlPulse( float x, float period, float a, float b, float w ) {
	w = max( w, 1e-4 );
	// Work relative to the current cell to keep the numbers small (float precision far from origin).
	float local = x - floor( x / period ) * period;
	return ( rlPulseIntegral( local + 0.5 * w, period, a, b ) - rlPulseIntegral( local - 0.5 * w, period, a, b ) ) / w;
}
`;

const KIND_PARS: Record<SurfaceKind, string> = {
  facade: /* glsl */ `
uniform float rlFloorHeight;
uniform vec3 rlWindowColor;
uniform float rlWindowRoughness;
uniform float rlWindowMetalness;
uniform vec3 rlBlindColor;
uniform vec3 rlRoofColor;
uniform vec3 rlSoffitColor;
`,
  glassFacade: /* glsl */ `
uniform float rlFloorHeight;
uniform vec3 rlFrameColor;
uniform vec3 rlSpandrelTint;
uniform vec3 rlRoofColor;
uniform vec3 rlSoffitColor;
`,
  concrete: /* glsl */ `
uniform vec3 rlNoiseAmp;
uniform float rlTileSize;
uniform float rlSeamWidth;
uniform float rlSeamStrength;
`,
  plain: '',
  glow: '',
};

/** Shared preamble for the facade kinds: world-space facade coordinates and their pixel footprint. */
const GLSL_FACADE_COORDS = /* glsl */ `
		vec3 rlN = normalize( vRlWorldNormal );
		// Horizontal facing direction of the face; u runs along the face, y up the face.
		vec2 rlFacing = rlN.xz / max( length( rlN.xz ), 1e-4 );
		vec3 rlTangent = vec3( - rlFacing.y, 0.0, rlFacing.x );
		float rlU = dot( vRlWorldPos.xz, rlTangent.xz );
		float rlY = vRlWorldPos.y;
		float rlWu = fwidth( rlU ) + 1e-4;
		float rlWy = fwidth( rlY ) + 1e-4;
		// Horizontal faces: plain roof on top, plain soffit below.
		float rlUp = step( 0.5, rlN.y );
		float rlDown = step( 0.5, - rlN.y );
		float rlFlat = rlUp + rlDown;
`;

/** Applies the roof / soffit override computed in GLSL_FACADE_COORDS. */
const GLSL_FACADE_FLAT_FACES = /* glsl */ `
		rlColor = mix( rlColor, rlRoofColor, rlUp );
		rlColor = mix( rlColor, rlSoffitColor, rlDown );
		rlRoughness = mix( rlRoughness, 0.9, rlFlat );
		rlMetalness = mix( rlMetalness, 0.0, rlFlat );
		rlSpecMask = mix( rlSpecMask, 0.5, rlFlat );
		rlTilt *= 1.0 - rlFlat;
		diffuseColor.rgb = rlColor;
`;

/** Per-kind surface code. Runs before <color_fragment>, so instance colours still tint the result. */
const KIND_SURFACE: Record<SurfaceKind, string> = {
  // White office block: ribbon windows (~1.9 m tall bands every 3.6 m floor) with thin mullions.
  facade: /* glsl */ `
	{
		${GLSL_FACADE_COORDS}
		// Per-building rhythm variations derived from the building seed.
		float rlS2 = fract( vRlSeed * 7.13 + 0.21 );
		float rlS3 = fract( vRlSeed * 13.71 + 0.47 );
		float rlPanel = mix( 1.5, 2.1, vRlSeed );
		float rlBandLo = mix( 0.8, 1.05, rlS2 );
		float rlBandHi = rlBandLo + mix( 1.75, 2.0, rlS3 );

		float rlBand = rlPulse( rlY, rlFloorHeight, rlBandLo, rlBandHi, rlWy );
		float rlMullion = rlPulse( rlU + 0.06, rlPanel, 0.0, 0.12, rlWu );
		// Half of the buildings break the ribbon with wider solid piers every 3-5 panes.
		float rlPiers = step( 0.5, rlS2 ) * rlPulse( rlU, rlPanel * floor( mix( 3.0, 5.99, rlS3 ) ), 0.0, 0.6, rlWu );
		float rlGlass = rlBand * ( 1.0 - rlMullion ) * ( 1.0 - rlPiers );

		// 1 while a pane spans several pixels, 0 once panes are sub-pixel: fades per-pane randomness
		// with distance so far facades never sparkle.
		float rlDetail = 1.0 - smoothstep( 0.08, 0.3, max( rlWu / rlPanel, rlWy / rlFloorHeight ) );
		vec2 rlCell = vec2( floor( rlU / rlPanel ), floor( rlY / rlFloorHeight ) );
		float rlH1 = rlHash12( rlCell + vRlSeed * 97.0 );
		float rlH2 = rlHash12( rlCell.yx * 1.37 + vRlSeed * 41.0 + 3.7 );

		vec3 rlWindow = rlWindowColor * mix( 1.0, mix( 0.7, 1.35, rlH1 ), rlDetail );
		// Darker strip under each window head: the shadow of the recess.
		rlWindow *= 1.0 - 0.45 * rlPulse( rlY, rlFloorHeight, rlBandHi - 0.16, rlBandHi, rlWy );
		// A few panes have pale blinds lowered part-way.
		float rlLocalY = rlY - rlCell.y * rlFloorHeight;
		float rlBlindEdge = rlBandHi - ( rlBandHi - rlBandLo ) * mix( 0.2, 0.85, rlH2 );
		float rlBlind = step( 0.82, rlH1 ) * rlDetail * smoothstep( rlBlindEdge - rlWy, rlBlindEdge + rlWy, rlLocalY );
		rlWindow = mix( rlWindow, rlBlindColor, rlBlind );

		// Street level lobby: one tall band of darker shopfront glazing, slightly darker wall.
		float rlLobby = 1.0 - smoothstep( 4.3 - rlWy, 4.3 + rlWy, rlY );
		float rlShopfront = rlPulse( rlY, 1000.0, 0.4, 3.9, rlWy ) * ( 1.0 - rlPulse( rlU, 3.2, 0.0, 0.16, rlWu ) );
		rlGlass = mix( rlGlass, rlShopfront, rlLobby );
		rlWindow = mix( rlWindow, rlWindowColor * 0.6, rlLobby );
		vec3 rlWall = diffuse * ( 1.0 - 0.12 * rlLobby );

		// Glass panes are smooth and partly metallic so they reflect the sky; walls stay matte.
		float rlPane = rlGlass * ( 1.0 - rlBlind );
		vec3 rlColor = mix( rlWall, rlWindow, rlGlass );
		rlRoughness = mix( roughness, rlWindowRoughness * mix( 1.0, 0.6 + 0.8 * rlH2, rlDetail ), rlPane );
		rlMetalness = mix( metalness, rlWindowMetalness, rlPane );
		rlSpecMask = mix( 0.6, 1.0, rlPane );
		// Tiny per-pane tilt so neighbouring panes reflect slightly different parts of the sky.
		rlTilt = ( rlTangent * ( rlH2 - 0.5 ) * 0.05 + vec3( 0.0, ( rlH1 - 0.5 ) * 0.06, 0.0 ) ) * rlPane * rlDetail;
		${GLSL_FACADE_FLAT_FACES}
	}
`,
  // Blue reflective curtain wall: transoms at every floor, opaque spandrel band, mullions every ~1.5 m.
  glassFacade: /* glsl */ `
	{
		${GLSL_FACADE_COORDS}
		float rlPanel = mix( 1.35, 1.8, vRlSeed );
		float rlSpandrelTop = mix( 0.75, 1.15, fract( vRlSeed * 5.31 + 0.13 ) );
		float rlTransom = rlPulse( rlY, rlFloorHeight, 0.0, 0.1, rlWy );
		float rlSpandrel = rlPulse( rlY, rlFloorHeight, 0.1, rlSpandrelTop, rlWy );
		float rlMullion = rlPulse( rlU, rlPanel, 0.0, 0.08, rlWu );
		float rlFrame = 1.0 - ( 1.0 - rlTransom ) * ( 1.0 - rlMullion );

		float rlDetail = 1.0 - smoothstep( 0.08, 0.3, max( rlWu / rlPanel, rlWy / rlFloorHeight ) );
		vec2 rlCell = vec2( floor( rlU / rlPanel ), floor( rlY / rlFloorHeight ) );
		float rlH1 = rlHash12( rlCell + vRlSeed * 53.0 );
		float rlH2 = rlHash12( rlCell * 1.71 + vRlSeed * 29.0 + 5.1 );
		// Coarser patches (4 panels x 3 floors) share a coating batch: subtle large-scale variation that
		// survives at distance.
		float rlPatch = rlHash12( floor( rlCell / vec2( 4.0, 3.0 ) ) + vRlSeed * 13.0 );

		vec3 rlGlassColor = diffuse * mix( 1.0, mix( 0.85, 1.12, rlH1 ), rlDetail ) * mix( 0.92, 1.08, rlPatch );
		vec3 rlColor = mix( rlGlassColor, diffuse * rlSpandrelTint, rlSpandrel );
		rlColor = mix( rlColor, rlFrameColor, rlFrame );
		float rlPane = 1.0 - rlFrame;
		rlRoughness = mix( 0.38, roughness * mix( 1.0, 0.5 + rlH2, rlDetail ), rlPane );
		rlMetalness = mix( 0.55, metalness, rlPane );
		rlSpecMask = mix( 0.6, 1.0, rlPane );
		rlTilt = ( rlTangent * ( rlH2 - 0.5 ) * 0.04 + vec3( 0.0, ( rlH1 - 0.5 ) * 0.07, 0.0 ) ) * rlPane * rlDetail;
		${GLSL_FACADE_FLAT_FACES}
	}
`,
  // Concrete: three octaves of very low contrast value noise + optional tile seams on upward faces.
  concrete: /* glsl */ `
	{
		vec3 rlN = normalize( vRlWorldNormal );
		vec3 rlA = abs( rlN );
		// Planar projection along the dominant axis (world meters).
		vec2 rlUV = rlA.y > 0.5 ? vRlWorldPos.xz : ( rlA.x > rlA.z ? vRlWorldPos.zy : vRlWorldPos.xy );
		float rlW = max( fwidth( rlUV.x ), fwidth( rlUV.y ) ) + 1e-4;
		// Each octave fades to its mean once its cells shrink to a couple of pixels (no sparkle).
		float rlN1 = mix( 0.5, rlNoise( rlUV * 2.3 ), 1.0 - smoothstep( 0.15, 0.6, rlW * 2.3 ) );
		float rlN2 = mix( 0.5, rlNoise( rlUV * 0.41 + 17.0 ), 1.0 - smoothstep( 0.15, 0.6, rlW * 0.41 ) );
		float rlN3 = rlNoise( rlUV * 0.07 + 41.0 );
		float rlVar = ( rlN1 - 0.5 ) * rlNoiseAmp.x + ( rlN2 - 0.5 ) * rlNoiseAmp.y + ( rlN3 - 0.5 ) * rlNoiseAmp.z;
		float rlSeamU = rlPulse( rlUV.x + 0.5 * rlSeamWidth, rlTileSize, 0.0, rlSeamWidth, rlW );
		float rlSeamV = rlPulse( rlUV.y + 0.5 * rlSeamWidth, rlTileSize, 0.0, rlSeamWidth, rlW );
		float rlSeam = ( 1.0 - ( 1.0 - rlSeamU ) * ( 1.0 - rlSeamV ) ) * step( 0.5, rlN.y ) * rlSeamStrength;
		diffuseColor.rgb = diffuse * ( 1.0 + rlVar ) * ( 1.0 - rlSeam );
		rlRoughness = clamp( roughness - rlVar * 0.8 + rlSeam * 0.2, 0.04, 1.0 );
	}
`,
  plain: '',
  glow: '',
};

/** Local defaults the surface code may override; consumed by later injections. */
const GLSL_SURFACE_DEFAULTS = /* glsl */ `
	float rlRoughness = roughness;
	float rlMetalness = metalness;
	float rlSpecMask = 1.0;
	vec3 rlTilt = vec3( 0.0 );
`;

const GLSL_APPLY_ROUGH_METAL = /* glsl */ `
	roughnessFactor = rlRoughness;
	metalnessFactor = rlMetalness;
`;

/** Perturbs the shading normal by the per-pane world-space tilt. */
const GLSL_APPLY_TILT = /* glsl */ `
	normal = normalize( normal + ( viewMatrix * vec4( rlTilt, 0.0 ) ).xyz );
`;

/** Per-material environment scaling (scene.environment is shared by all materials). */
const GLSL_ENV_SCALE = /* glsl */ `
	#if defined( RE_IndirectDiffuse )
		iblIrradiance *= rlEnvDiffuse;
	#endif
	#if defined( RE_IndirectSpecular )
		radiance *= rlEnvSpecular * rlSpecMask;
	#endif
`;

/**
 * Atmosphere: replaces three's fog. Uses the true eye distance (no change when the camera turns),
 * adds street-level haze that falls off exponentially with height, brightens the haze toward the sun
 * and runs BEFORE tone mapping, so it matches the sky dome in both render paths.
 */
const GLSL_FOG = /* glsl */ `
	#ifdef USE_FOG
	{
		vec3 rlRay = vRlWorldPos - cameraPosition;
		float rlDist = length( rlRay );
		#ifdef FOG_EXP2
			float rlFogAmount = 1.0 - exp( - fogDensity * fogDensity * rlDist * rlDist );
		#else
			float rlFogAmount = smoothstep( fogNear, fogFar, rlDist );
		#endif
		float rlLowAir = exp( - max( vRlWorldPos.y - rlHeightFog.w, 0.0 ) / rlHeightFog.y );
		float rlStreetHaze = ( 1.0 - exp( - rlDist * rlHeightFog.x ) ) * rlLowAir * rlHeightFog.z;
		rlFogAmount = 1.0 - ( 1.0 - rlFogAmount ) * ( 1.0 - rlStreetHaze );
		float rlSunward = pow( max( dot( rlRay / max( rlDist, 1e-3 ), rlSunDirection ), 0.0 ), 6.0 );
		gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor + rlHazeSunColor * rlSunward, rlFogAmount );
	}
	#endif
`;

/**
 * Glow flag for the bloom pass: opaque glowing surfaces write alpha 2 into the HDR buffer; the
 * RenderPipeline's bloom high-pass treats alpha > 1 as "always bloom" so emissive red glows without
 * having to be brighter than the sunlit white roofs (which would turn it pink under ACES).
 * Invisible when rendering straight to the (opaque) canvas.
 */
const GLSL_GLOW_FLAG = /* glsl */ `
	#ifdef OPAQUE
		gl_FragColor.a = 2.0;
	#endif
`;

// ---------------------------------------------------------------------------------------------
// Shader patching
// ---------------------------------------------------------------------------------------------

const warnedChunks = new Set<string>();

/** Surface setup of every patched material (used by cloneWorldMaterial). */
const surfaceSetups = new WeakMap<THREE.Material, SurfaceSetup>();

/** Replaces `#include <chunk>` with `code` (which may re-include the chunk). */
function patchChunk(source: string, chunk: string, code: string): string {
  const token = `#include <${chunk}>`;
  if (!source.includes(token)) {
    if (!warnedChunks.has(chunk)) {
      warnedChunks.add(chunk);
      console.warn(`[Materials] shader chunk <${chunk}> not found; effect skipped`);
    }
    return source;
  }
  // Function replacer: GLSL never gets interpreted as a `$` replacement pattern.
  return source.replace(token, () => code);
}

function buildVertexShader(source: string): string {
  let vs = patchChunk(source, 'common', `#include <common>\n${GLSL_COMMON}`);
  vs = patchChunk(vs, 'worldpos_vertex', `#include <worldpos_vertex>\n${GLSL_VERTEX_WORLD}`);
  return vs;
}

function buildFragmentShader(source: string, kind: SurfaceKind): string {
  const usesTilt = kind === 'facade' || kind === 'glassFacade';
  let fs = patchChunk(source, 'common', `#include <common>\n${GLSL_COMMON}\n${GLSL_FRAGMENT_PARS}\n${KIND_PARS[kind]}`);
  fs = patchChunk(fs, 'color_fragment', `${GLSL_SURFACE_DEFAULTS}\n${KIND_SURFACE[kind]}\n#include <color_fragment>`);
  fs = patchChunk(fs, 'metalnessmap_fragment', `#include <metalnessmap_fragment>\n${GLSL_APPLY_ROUGH_METAL}`);
  if (usesTilt) fs = patchChunk(fs, 'normal_fragment_maps', `#include <normal_fragment_maps>\n${GLSL_APPLY_TILT}`);
  fs = patchChunk(fs, 'lights_fragment_maps', `#include <lights_fragment_maps>\n${GLSL_ENV_SCALE}`);
  const glow = kind === 'glow' ? GLSL_GLOW_FLAG : '';
  fs = patchChunk(fs, 'tonemapping_fragment', `${GLSL_FOG}\n${glow}\n#include <tonemapping_fragment>`);
  fs = patchChunk(fs, 'fog_fragment', '');
  return fs;
}

/**
 * Installs the world shading on a MeshStandardMaterial. The program cache key depends only on the
 * kind (all per-material values are uniforms), so materials of one kind share a compiled program.
 */
function installSurface(material: THREE.MeshStandardMaterial, setup: SurfaceSetup): void {
  const ownUniforms: Record<string, THREE.IUniform> = {
    rlEnvDiffuse: { value: setup.envDiffuse },
    rlEnvSpecular: { value: setup.envSpecular },
    ...setup.uniforms,
  };
  surfaceSetups.set(material, setup);
  material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, atmosphereUniforms, ownUniforms);
    shader.vertexShader = buildVertexShader(shader.vertexShader);
    shader.fragmentShader = buildFragmentShader(shader.fragmentShader, setup.kind);
  };
  const cacheKey = `redline-world-${setup.kind}-v1`;
  material.customProgramCacheKey = () => cacheKey;
  // Material.copy() does not carry the hooks above, so plain clone() would silently drop the world
  // look. Override clone() on this instance to re-install it on the copy (with its own uniforms).
  material.clone = (() => cloneWithSurface(material)) as typeof material.clone;
  material.needsUpdate = true;
}

function cloneWithSurface(material: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const copy = THREE.MeshStandardMaterial.prototype.clone.call(material);
  const setup = surfaceSetups.get(material);
  if (setup) {
    installSurface(copy, { ...setup, uniforms: setup.uniforms ? THREE.UniformsUtils.clone(setup.uniforms) : undefined });
  }
  return copy;
}

// ---------------------------------------------------------------------------------------------
// Material construction
// ---------------------------------------------------------------------------------------------

/** Linear (working colour space) colour. */
function linearColor(r: number, g: number, b: number): THREE.Color {
  return new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
}

function concreteUniforms(
  noiseAmplitudes: [number, number, number],
  tileSize: number,
  seamWidth: number,
  seamStrength: number,
): Record<string, THREE.IUniform> {
  return {
    rlNoiseAmp: { value: new THREE.Vector3(...noiseAmplitudes) },
    rlTileSize: { value: tileSize },
    rlSeamWidth: { value: seamWidth },
    rlSeamStrength: { value: seamStrength },
  };
}

function standard(params: THREE.MeshStandardMaterialParameters, setup: SurfaceSetup): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial(params);
  installSurface(material, setup);
  return material;
}

/**
 * Creates the shared material library.
 * `_renderer` is kept for API compatibility: everything is procedural, no textures are created.
 */
export function createMaterials(_renderer: THREE.WebGLRenderer): MaterialLibrary {
  // Values tuned for the Environment lighting (sun 5.5, hemisphere 1.6, sky IBL, ACES exposure 1):
  // sunlit roof ~ sRGB 237, shaded roof ~ (172, 190, 215) light blue-gray, sunlit red ~ (242, 37, 31).
  return {
    roof: standard(
      { name: 'roof', color: 0xf0f1f2, roughness: 0.88, metalness: 0 },
      { kind: 'concrete', envDiffuse: 0.35, envSpecular: 0.7, uniforms: concreteUniforms([0.035, 0.045, 0.05], 3.0, 0.035, 0.16) },
    ),
    roofAlt: standard(
      { name: 'roofAlt', color: 0xd3d6da, roughness: 0.92, metalness: 0 },
      { kind: 'concrete', envDiffuse: 0.35, envSpecular: 0.6, uniforms: concreteUniforms([0.05, 0.05, 0.05], 1.5, 0.03, 0.14) },
    ),
    facade: standard(
      { name: 'facade', color: 0xeceef0, roughness: 0.8, metalness: 0 },
      {
        kind: 'facade',
        envDiffuse: 0.35,
        envSpecular: 1.0,
        uniforms: {
          rlFloorHeight: { value: 3.6 },
          rlWindowColor: { value: new THREE.Color(0x2a3a4c) },
          rlWindowRoughness: { value: 0.1 },
          rlWindowMetalness: { value: 0.4 },
          rlBlindColor: { value: linearColor(0.42, 0.42, 0.4) },
          rlRoofColor: { value: linearColor(0.72, 0.73, 0.74) },
          rlSoffitColor: { value: linearColor(0.32, 0.33, 0.35) },
        },
      },
    ),
    facadeGlass: standard(
      { name: 'facadeGlass', color: 0x86a9cf, roughness: 0.06, metalness: 0.75 },
      {
        kind: 'glassFacade',
        envDiffuse: 0.35,
        envSpecular: 1.0,
        uniforms: {
          rlFloorHeight: { value: 3.6 },
          rlFrameColor: { value: linearColor(0.5, 0.53, 0.57) },
          rlSpandrelTint: { value: linearColor(0.62, 0.68, 0.8) },
          rlRoofColor: { value: linearColor(0.55, 0.56, 0.58) },
          rlSoffitColor: { value: linearColor(0.25, 0.27, 0.3) },
        },
      },
    ),
    concrete: standard(
      { name: 'concrete', color: 0xd0d3d6, roughness: 0.9, metalness: 0 },
      { kind: 'concrete', envDiffuse: 0.35, envSpecular: 0.6, uniforms: concreteUniforms([0.04, 0.05, 0.04], 1.0, 0.0, 0.0) },
    ),
    trim: standard({ name: 'trim', color: 0x9aa1a8, roughness: 0.45, metalness: 0.55 }, { kind: 'plain', envDiffuse: 0.35, envSpecular: 1.0 }),
    dark: standard({ name: 'dark', color: 0x2b2f35, roughness: 0.65, metalness: 0.25 }, { kind: 'plain', envDiffuse: 0.35, envSpecular: 0.8 }),
    // Satin runner-vision red with a touch of self illumination so it stays vivid in shadow.
    red: standard(
      { name: 'red', color: 0xcc1d15, roughness: 0.42, metalness: 0, emissive: linearColor(0.06, 0.002, 0.001), emissiveIntensity: 1 },
      { kind: 'plain', envDiffuse: 0.35, envSpecular: 0.9 },
    ),
    // Mostly emissive: reads as glowing red in sun and shade alike; flagged for bloom.
    redGlow: standard(
      { name: 'redGlow', color: 0x5a0604, roughness: 0.35, metalness: 0, emissive: linearColor(1.0, 0.035, 0.02), emissiveIntensity: 0.8 },
      { kind: 'glow', envDiffuse: 0.35, envSpecular: 0.8 },
    ),
    white: standard({ name: 'white', color: 0xf5f6f6, roughness: 0.5, metalness: 0 }, { kind: 'plain', envDiffuse: 0.35, envSpecular: 0.9 }),
    glass: standard(
      { name: 'glass', color: 0xa8d0ec, roughness: 0.04, metalness: 0.15, transparent: true, opacity: 0.35, depthWrite: false },
      { kind: 'plain', envDiffuse: 0.25, envSpecular: 1.6 },
    ),
    orange: standard({ name: 'orange', color: 0xe86414, roughness: 0.5, metalness: 0 }, { kind: 'plain', envDiffuse: 0.35, envSpecular: 0.8 }),
  };
}

/** Disposes every material of the library (and any texture a caller may have attached). */
export function disposeMaterials(lib: MaterialLibrary): void {
  for (const mat of Object.values(lib) as THREE.MeshStandardMaterial[]) {
    for (const key of ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'emissiveMap', 'aoMap'] as const) {
      const tex = mat[key];
      if (tex) tex.dispose();
    }
    mat.dispose();
  }
}

/**
 * Street-level asphalt for the city ground plane (owned and disposed by the caller).
 * Uses polygon offset so sidewalks / plinths drawn just above it never z-fight at long range.
 */
export function createGroundMaterial(): THREE.MeshStandardMaterial {
  return standard(
    { name: 'cityGround', color: 0x5a5e64, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 },
    { kind: 'concrete', envDiffuse: 0.35, envSpecular: 0.5, uniforms: concreteUniforms([0.06, 0.08, 0.12], 1.0, 0.0, 0.0) },
  );
}

/**
 * Clones a library material WITH its procedural shading. Equivalent to `material.clone()` on library
 * materials (their clone() is overridden to keep the shading); also works on any other material.
 * Use it for per-object variations, e.g. a checkpoint whose colour changes when reached.
 */
export function cloneWorldMaterial<T extends THREE.MeshStandardMaterial>(material: T): T {
  return material.clone();
}

/**
 * Optional: gives a custom MeshStandardMaterial (e.g. first-person hands, one-off props) the same
 * atmosphere treatment as the library (fog before tone mapping, street haze, environment scaling).
 * Overrides any existing onBeforeCompile on that material.
 */
export function applyWorldLook(material: THREE.MeshStandardMaterial, options: WorldLookOptions = {}): void {
  installSurface(material, {
    kind: options.glow ? 'glow' : 'plain',
    envDiffuse: options.envDiffuse ?? 0.35,
    envSpecular: options.envSpecular ?? 1,
  });
}
