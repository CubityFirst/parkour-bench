import * as THREE from 'three';
import type { GraphicsQuality } from '../game/types';
import { atmosphereUniforms } from './Materials';

/**
 * Sky, sun, ambient light, fog and image based lighting for the rooftop city.
 *
 * Look: deep saturated blue zenith fading to a pale, bright, hazy horizon; a strong warm-white sun
 * high in the +X/+Z quadrant (shadows fall toward -X/-Z); a band of soft cumulus near the horizon;
 * distance fog in the exact horizon colour so the far skyline dissolves into the sky.
 *
 * Colour values below are LINEAR (working colour space) and tuned for ACES filmic at exposure 1:
 * sunlit white roof ~ sRGB 237, roof in shade ~ (172, 190, 215) light blue-gray.
 */

/** Sun elevation above the horizon in degrees. */
const SUN_ELEVATION_DEG = 50;
/** Sun azimuth in degrees, measured from +Z toward +X (so the sun sits in the +X/+Z quadrant). */
const SUN_AZIMUTH_DEG = 40;
const SUN_INTENSITY = 5.5;
const HEMI_INTENSITY = 1.6;

/** Half extent (m) of the orthographic shadow box around the focus point. */
const SHADOW_EXTENT = 70;
/** Distance (m) from the focus point to the shadow camera along the sun direction. */
const SHADOW_DISTANCE = 160;

const FOG_NEAR = 80;
const FOG_FAR = 2300;

/** Radius of the sky sphere; irrelevant for depth because the shader pins it to the far plane. */
const SKY_RADIUS = 10;

/** Linear colour helper. */
function linear(r: number, g: number, b: number): THREE.Color {
  return new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
}

const SKY_ZENITH = linear(0.0239, 0.1216, 0.6168); // ~ sRGB (30, 100, 206) after ACES
const SKY_MID = linear(0.0425, 0.2297, 0.9798); // ~ (78, 146, 226)
const SKY_HORIZON = linear(0.3609, 0.816, 1.9761); // ~ (196, 220, 242): also the fog colour
const ENV_GROUND = linear(0.1, 0.115, 0.14); // what reflective surfaces see below the horizon
const SUN_COLOR = linear(1.0, 0.95, 0.88);

interface ShadowSettings {
  mapSize: number;
  radius: number;
  normalBias: number;
  bias: number;
}

const SHADOW_SETTINGS: Record<GraphicsQuality, ShadowSettings> = {
  // Texel ~6.8 cm. normalBias ~1 texel removes acne on the flat sunlit roofs (sun 40 deg off normal);
  // the small depth bias (range is 320 m, so 1e-4 ~ 3 cm) handles the rest without peter-panning.
  high: { mapSize: 2048, radius: 3, normalBias: 0.06, bias: -0.0001 },
  performance: { mapSize: 1024, radius: 2, normalBias: 0.11, bias: -0.00015 },
};

const SKY_VERTEX_SHADER = /* glsl */ `
varying vec3 vSkyDir;

void main() {
	vec4 world = modelMatrix * vec4( position, 1.0 );
	vSkyDir = world.xyz - cameraPosition;
	gl_Position = projectionMatrix * viewMatrix * world;
	// Pin to the far plane so the dome is never clipped, whatever the camera near/far planes are.
	gl_Position.z = gl_Position.w * ( 1.0 - 1.0e-6 );
}
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform float uGroundBlend;
uniform vec3 uSunColor;
uniform float uSunDisc;
uniform float uTime;
uniform float uCloudCover;
uniform vec3 rlSunDirection;
uniform vec3 rlHazeSunColor;

varying vec3 vSkyDir;

#define TAU 6.28318530718
// Number of noise cells around the horizon at the base cloud octave (must be an integer).
#define CLOUD_CELLS 22.0

float skyHash( vec2 p ) {
	vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
	p3 += dot( p3, p3.yzx + 33.33 );
	return fract( ( p3.x + p3.y ) * p3.z );
}

// Value noise that is periodic in x with the given period (wraps seamlessly around the horizon).
float periodicNoise( vec2 p, float period ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	vec2 u = f * f * ( 3.0 - 2.0 * f );
	float x0 = mod( i.x, period );
	float x1 = mod( i.x + 1.0, period );
	float a = skyHash( vec2( x0, i.y ) );
	float b = skyHash( vec2( x1, i.y ) );
	float c = skyHash( vec2( x0, i.y + 1.0 ) );
	float d = skyHash( vec2( x1, i.y + 1.0 ) );
	return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y );
}

float cloudFbm( vec2 p, int octaves ) {
	float sum = 0.0;
	float amplitude = 0.5;
	float period = CLOUD_CELLS;
	for ( int i = 0; i < 5; i ++ ) {
		if ( i >= octaves ) break;
		sum += amplitude * periodicNoise( p, period );
		// Doubling keeps the x period an integer, the y offset decorrelates octaves.
		p = vec2( p.x * 2.0, p.y * 2.0 + 7.31 );
		period *= 2.0;
		amplitude *= 0.5;
	}
	return sum;
}

void main() {
	vec3 dir = normalize( vSkyDir );
	float elevation = asin( clamp( dir.y, - 1.0, 1.0 ) );
	float up = max( dir.y, 0.0 );

	// Three-stop gradient: hazy horizon -> mid blue (~17 deg) -> deep zenith.
	vec3 color = mix( uHorizon, uMid, pow( clamp( up / 0.3, 0.0, 1.0 ), 0.6 ) );
	color = mix( color, uZenith, smoothstep( 0.3, 1.0, up ) );

	// Below the horizon: haze (seamless with the fog) or ground colour for the reflection probe.
	float below = smoothstep( 0.0, 0.12, - dir.y ) * uGroundBlend;
	color = mix( color, uGround, below );

	// Clouds: cumulus banks sitting on the horizon haze, thinning out with elevation.
	if ( elevation > - 0.01 && elevation < 0.42 && uCloudCover > 0.0 ) {
		float azimuth = atan( dir.z, dir.x );
		vec2 p = vec2( azimuth / TAU * CLOUD_CELLS + uTime * 0.004, elevation / TAU * CLOUD_CELLS * 1.9 );
		float density = cloudFbm( p, 5 );
		// Large-scale gaps between cloud banks.
		float banks = periodicNoise( vec2( azimuth / TAU * 7.0 + uTime * 0.001, 3.7 ), 7.0 );
		// Densest between ~2 and ~8 degrees, towering puffs thinning out up to ~20 degrees.
		float threshold = 0.47 + max( elevation - 0.12, 0.0 ) * 1.5 - ( banks - 0.5 ) * 0.36 + ( 1.0 - uCloudCover ) * 0.3;
		float alpha = smoothstep( threshold, threshold + 0.14, density );
		alpha *= smoothstep( - 0.01, 0.045, elevation );
		if ( alpha > 0.001 ) {
			// Cheap self-shadowing: compare with the density a little higher up (toward the high sun).
			float above = cloudFbm( p + vec2( 0.0, 0.32 ), 3 );
			float lit = clamp( 0.62 + ( density - above ) * 3.2 + ( elevation - 0.05 ) * 2.0, 0.0, 1.0 );
			vec3 cloudColor = mix( vec3( 0.68, 0.8, 1.05 ), vec3( 2.25, 2.2, 2.12 ) * uSunColor, lit );
			// Aerial perspective: low clouds dissolve into the horizon haze.
			cloudColor = mix( cloudColor, uHorizon, exp( - elevation * 22.0 ) * 0.55 );
			color = mix( color, cloudColor, alpha * 0.92 );
		}
	}

	// Warm forward-scattering toward the sun (identical term in the world materials' fog).
	float cosSun = dot( dir, rlSunDirection );
	color += rlHazeSunColor * pow( max( cosSun, 0.0 ), 6.0 );
	// Sun glow and disc (~0.45 deg radius, soft edge).
	color += uSunColor * ( pow( max( cosSun, 0.0 ), 900.0 ) * 2.5 + pow( max( cosSun, 0.0 ), 90.0 ) * 0.22 );
	color += uSunColor * uSunDisc * smoothstep( 0.999969, 0.999978, cosSun );

	// Tiny dither against banding in the large smooth gradient.
	color *= 1.0 + ( skyHash( gl_FragCoord.xy ) - 0.5 ) * 0.012;

	gl_FragColor = vec4( color, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

/** Creates a sky material. `forProbe` variants show ground below the horizon and no sun disc. */
function createSkyMaterial(forProbe: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: forProbe ? 'SkyProbe' : 'Sky',
    uniforms: {
      uZenith: { value: SKY_ZENITH.clone() },
      uMid: { value: SKY_MID.clone() },
      uHorizon: { value: SKY_HORIZON.clone() },
      uGround: { value: ENV_GROUND.clone() },
      uGroundBlend: { value: forProbe ? 1 : 0 },
      uSunColor: { value: SUN_COLOR.clone() },
      // The direct sun is the DirectionalLight; keeping the disc out of the probe avoids double lighting.
      uSunDisc: { value: forProbe ? 0 : 40 },
      uTime: { value: 0 },
      uCloudCover: { value: 1 },
      rlSunDirection: atmosphereUniforms.rlSunDirection,
      rlHazeSunColor: atmosphereUniforms.rlHazeSunColor,
    },
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    // Depth-tested at the far plane: drawn after the opaque scene, so early-z skips every pixel that
    // geometry already covers (the cloud fbm is the most expensive fragment shader of the frame).
    depthTest: true,
    fog: false,
  });
}

/** Keeps a sky mesh centred on whatever camera renders it (main camera, cube cameras...). */
function followRenderingCamera(mesh: THREE.Mesh): void {
  mesh.frustumCulled = false;
  // Never hit by raycasts (it surrounds the camera).
  mesh.raycast = () => {};
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    mesh.position.setFromMatrixPosition(camera.matrixWorld);
    mesh.updateMatrixWorld();
  };
}

export class Environment {
  /** Shadow casting key light. Its position/target are managed by update(). */
  readonly sun: THREE.DirectionalLight;
  /** Sky/ground ambient light. */
  readonly hemisphere: THREE.HemisphereLight;
  /** Unit vector pointing from the scene toward the sun (world space). */
  readonly sunDirection: THREE.Vector3;
  /** Horizon haze / fog colour (linear). */
  readonly fogColor: THREE.Color;

  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly skyGeometry: THREE.SphereGeometry;
  private readonly skyMaterial: THREE.ShaderMaterial;
  private readonly sky: THREE.Mesh;
  private readonly fog: THREE.Fog;
  private environmentTarget: THREE.WebGLRenderTarget | null = null;
  private quality: GraphicsQuality;
  private time = 0;

  // Light-space basis used for texel snapping (constant because the sun does not move).
  private readonly lightRight = new THREE.Vector3();
  private readonly lightUp = new THREE.Vector3();
  private readonly shadowCenter = new THREE.Vector3();

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer, quality: GraphicsQuality) {
    this.scene = scene;
    this.renderer = renderer;
    this.quality = quality;

    const elevation = THREE.MathUtils.degToRad(SUN_ELEVATION_DEG);
    const azimuth = THREE.MathUtils.degToRad(SUN_AZIMUTH_DEG);
    this.sunDirection = new THREE.Vector3(
      Math.cos(elevation) * Math.sin(azimuth),
      Math.sin(elevation),
      Math.cos(elevation) * Math.cos(azimuth),
    ).normalize();
    atmosphereUniforms.rlSunDirection.value.copy(this.sunDirection);

    // Shadow camera axes, matching Object3D.lookAt for a camera looking along -sunDirection with +Y up.
    this.lightRight.crossVectors(THREE.Object3D.DEFAULT_UP, this.sunDirection).normalize();
    this.lightUp.crossVectors(this.sunDirection, this.lightRight).normalize();

    // --- Fog (rendered by the world materials before tone mapping, see Materials.ts) ---
    this.fogColor = SKY_HORIZON.clone();
    this.fog = new THREE.Fog(this.fogColor.clone(), FOG_NEAR, FOG_FAR);
    scene.fog = this.fog;
    // Fallback clear colour (the sky normally covers every pixel).
    scene.background = this.fogColor.clone();

    // --- Sky dome ---
    this.skyGeometry = new THREE.SphereGeometry(SKY_RADIUS, 48, 24);
    this.skyMaterial = createSkyMaterial(false);
    this.sky = new THREE.Mesh(this.skyGeometry, this.skyMaterial);
    this.sky.name = 'SkyDome';
    // Drawn last of the opaque objects (before transparent ones), pinned to the far plane with depth
    // test on and no depth writes: it only fills pixels nothing else covered, i.e. it stays behind
    // everything while costing nothing where buildings fill the screen.
    this.sky.renderOrder = 1_000_000;
    this.sky.castShadow = false;
    this.sky.receiveShadow = false;
    followRenderingCamera(this.sky);
    scene.add(this.sky);

    // --- Lights ---
    this.hemisphere = new THREE.HemisphereLight(linear(0.62, 0.78, 1.0), linear(0.8, 0.76, 0.7), HEMI_INTENSITY);
    this.hemisphere.name = 'SkyAmbient';
    scene.add(this.hemisphere);

    this.sun = new THREE.DirectionalLight(SUN_COLOR.clone(), SUN_INTENSITY);
    this.sun.name = 'Sun';
    this.sun.castShadow = true;
    const shadowCamera = this.sun.shadow.camera;
    shadowCamera.left = -SHADOW_EXTENT;
    shadowCamera.right = SHADOW_EXTENT;
    shadowCamera.top = SHADOW_EXTENT;
    shadowCamera.bottom = -SHADOW_EXTENT;
    shadowCamera.near = 1;
    shadowCamera.far = SHADOW_DISTANCE * 2;
    shadowCamera.updateProjectionMatrix();
    this.applyShadowSettings();
    this.sun.target.name = 'SunTarget';
    scene.add(this.sun);
    scene.add(this.sun.target);
    this.placeShadowCamera(new THREE.Vector3(0, 0, 0));

    // --- Image based lighting from the sky ---
    this.environmentTarget = this.buildEnvironmentMap();
    if (this.environmentTarget) scene.environment = this.environmentTarget.texture;
  }

  /**
   * Call once per rendered frame. `focus` is the player (or camera) position: the shadow box follows
   * it with texel snapping. The sky dome follows the rendering camera automatically.
   */
  update(focus: THREE.Vector3, dt: number): void {
    this.time += Math.max(0, Math.min(dt, 0.1));
    this.skyMaterial.uniforms.uTime.value = this.time;
    // Coarse follow; onBeforeRender then snaps the dome exactly onto the rendering camera.
    this.sky.position.copy(focus);
    this.placeShadowCamera(focus);
  }

  /**
   * Re-renders the sky environment map. Call after a WebGL context restore: the PMREM render
   * target is never re-uploaded by three, so without this every material loses its sky
   * reflections and ambient light until reload. The old target's GPU objects died with the lost
   * context, so it is simply dropped.
   */
  rebuildEnvironmentMap(): void {
    const old = this.environmentTarget;
    this.environmentTarget = this.buildEnvironmentMap();
    if (old && this.scene.environment === old.texture) this.scene.environment = null;
    if (this.environmentTarget) this.scene.environment = this.environmentTarget.texture;
  }

  setQuality(q: GraphicsQuality): void {
    if (q === this.quality) return;
    this.quality = q;
    this.applyShadowSettings();
  }

  dispose(): void {
    this.scene.remove(this.sky, this.hemisphere, this.sun, this.sun.target);
    this.skyGeometry.dispose();
    this.skyMaterial.dispose();
    this.sun.dispose(); // also disposes the shadow map
    this.hemisphere.dispose();
    if (this.environmentTarget) {
      if (this.scene.environment === this.environmentTarget.texture) this.scene.environment = null;
      this.environmentTarget.dispose();
      this.environmentTarget = null;
    }
    if (this.scene.fog === this.fog) this.scene.fog = null;
    this.scene.background = null;
  }

  /** Shadow resolution / filtering for the current quality (three resizes the existing map itself). */
  private applyShadowSettings(): void {
    const settings = SHADOW_SETTINGS[this.quality];
    const shadow = this.sun.shadow;
    shadow.mapSize.set(settings.mapSize, settings.mapSize);
    shadow.radius = settings.radius;
    shadow.normalBias = settings.normalBias;
    shadow.bias = settings.bias;
  }

  /**
   * Centres the orthographic shadow box on `focus`, snapped to whole shadow-map texels in light
   * space. Moving the box in texel-sized steps keeps every texel covering the same world area from
   * frame to frame, which removes shadow-edge shimmering while the player moves.
   */
  private placeShadowCamera(focus: THREE.Vector3): void {
    const texel = (2 * SHADOW_EXTENT) / this.sun.shadow.mapSize.x;
    const right = Math.round(focus.dot(this.lightRight) / texel) * texel;
    const up = Math.round(focus.dot(this.lightUp) / texel) * texel;
    const depth = focus.dot(this.sunDirection);
    this.shadowCenter
      .copy(this.lightRight)
      .multiplyScalar(right)
      .addScaledVector(this.lightUp, up)
      .addScaledVector(this.sunDirection, depth);
    this.sun.target.position.copy(this.shadowCenter);
    this.sun.position.copy(this.shadowCenter).addScaledVector(this.sunDirection, SHADOW_DISTANCE);
    this.sun.updateMatrixWorld();
    this.sun.target.updateMatrixWorld();
  }

  /** Renders the sky (with ground, without sun disc) into a PMREM for scene.environment. */
  private buildEnvironmentMap(): THREE.WebGLRenderTarget | null {
    const probeScene = new THREE.Scene();
    const probeMaterial = createSkyMaterial(true);
    const probeSky = new THREE.Mesh(this.skyGeometry, probeMaterial);
    followRenderingCamera(probeSky);
    probeScene.add(probeSky);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    let target: THREE.WebGLRenderTarget | null = null;
    try {
      target = pmrem.fromScene(probeScene, 0, 0.1, 100, { size: 256 });
    } catch (error) {
      // Missing float render target support etc.: keep going without image based lighting.
      console.warn('[Environment] could not build the sky environment map', error);
      target = null;
    } finally {
      pmrem.dispose();
      probeMaterial.dispose();
    }
    return target;
  }
}
