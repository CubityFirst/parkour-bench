/**
 * WebGL renderer, scene, lighting, sun shadow and the optional bloom.
 *
 * Lighting model (deliberately simple and cheap):
 *  - ONE warm directional sun with a soft PCF shadow map that follows the player,
 *  - a hemisphere light: blue from the sky, bright neutral bounce from the white
 *    rooftops below, so shaded surfaces stay light blue instead of black. The
 *    two are balanced so that sun + sky on a white roof adds up to clean white
 *    (warm sun, blue fill) while a shadow on it is a clear light blue,
 *  - reflective materials (glass, metal, facades) sample an environment map
 *    rendered from the sky.
 *
 * Bloom (optional): the scene is rendered into a multisampled half-float
 * target (anti-aliasing is kept), the pixels brighter than paper white are
 * blurred through a small down / up-sample chain and added back before tone
 * mapping. With bloom off the scene is drawn straight to the canvas.
 */
import * as THREE from 'three';
import { SUN_DIRECTION } from '../core/constants';
import type { Vec3Like } from '../core/types';
import { MaterialLibrary } from '../world/Materials';
import { Sky } from '../world/Sky';

/** Half size of the square the sun shadow covers around the focus point (m). */
const SHADOW_HALF_EXTENT = 68;
const SHADOW_MAP_SIZE = 2048;
/** The shadow camera sits this far from the focus towards the sun (covers tall neighbours). */
const SHADOW_LIGHT_DISTANCE = 270;
/** ...and sees this far past the focus (covers the streets far below). */
const SHADOW_DEPTH_BEYOND = 260;

const MAX_PIXEL_RATIO = 2;
/** Above this many device pixels the pixel ratio is lowered (keeps 4K / hi-dpi screens fast). */
const MAX_RENDER_PIXELS = 2560 * 1440;

const BLOOM_LEVELS = 4;

const FULLSCREEN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}
`;

/** Keeps only what is brighter than the threshold (soft knee) while halving the resolution. */
const BLOOM_PREFILTER_FRAGMENT = /* glsl */ `
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 color = (
    texture2D( tSource, vUv + uTexel * vec2( -1.0, -1.0 ) ).rgb +
    texture2D( tSource, vUv + uTexel * vec2( 1.0, -1.0 ) ).rgb +
    texture2D( tSource, vUv + uTexel * vec2( -1.0, 1.0 ) ).rgb +
    texture2D( tSource, vUv + uTexel * vec2( 1.0, 1.0 ) ).rgb ) * 0.25;
  // Clamp the sun disc so a few very hot pixels cannot flicker in the blur.
  color = min( color, vec3( 6.0 ) );
  float brightness = max( color.r, max( color.g, color.b ) );
  float soft = clamp( brightness - uThreshold + uKnee, 0.0, 2.0 * uKnee );
  soft = soft * soft / ( 4.0 * uKnee + 1e-4 );
  float contribution = max( soft, brightness - uThreshold ) / max( brightness, 1e-4 );
  gl_FragColor = vec4( color * contribution, 1.0 );
}
`;

/** Dual-filter blur, down step: 5 bilinear taps. */
const BLOOM_DOWN_FRAGMENT = /* glsl */ `
uniform sampler2D tSource;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D( tSource, vUv ).rgb * 4.0;
  sum += texture2D( tSource, vUv + uTexel * vec2( -1.0, -1.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 1.0, -1.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( -1.0, 1.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 1.0, 1.0 ) ).rgb;
  gl_FragColor = vec4( sum * 0.125, 1.0 );
}
`;

/** Dual-filter blur, up step: 8 taps of the smaller level plus the sharper level it is merged into. */
const BLOOM_UP_FRAGMENT = /* glsl */ `
uniform sampler2D tSource;
uniform sampler2D tDetail;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D( tSource, vUv + uTexel * vec2( -2.0, 0.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 2.0, 0.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 0.0, -2.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( 0.0, 2.0 ) ).rgb;
  sum += texture2D( tSource, vUv + uTexel * vec2( -1.0, 1.0 ) ).rgb * 2.0;
  sum += texture2D( tSource, vUv + uTexel * vec2( 1.0, 1.0 ) ).rgb * 2.0;
  sum += texture2D( tSource, vUv + uTexel * vec2( -1.0, -1.0 ) ).rgb * 2.0;
  sum += texture2D( tSource, vUv + uTexel * vec2( 1.0, -1.0 ) ).rgb * 2.0;
  gl_FragColor = vec4( sum / 12.0 + texture2D( tDetail, vUv ).rgb, 1.0 );
}
`;

/** Adds the bloom to the scene, then tone maps and encodes for the canvas. */
const COMPOSITE_FRAGMENT = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform float uBloomStrength;
varying vec2 vUv;
#include <common>
#include <dithering_pars_fragment>
void main() {
  vec3 color = texture2D( tScene, vUv ).rgb + texture2D( tBloom, vUv ).rgb * uBloomStrength;
  gl_FragColor = vec4( color, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <dithering_fragment>
}
`;

/** Everything the bloom needs; created lazily and thrown away when bloom is switched off. */
interface BloomPipeline {
  sceneTarget: THREE.WebGLRenderTarget;
  /** Progressively halved targets: [1/2, 1/4, 1/8, 1/16]. */
  downTargets: THREE.WebGLRenderTarget[];
  /** Up-sampled results: [1/4, 1/8] (index matches downTargets index - 1). */
  upTargets: THREE.WebGLRenderTarget[];
  width: number;
  height: number;
}

export interface FrameStats {
  drawCalls: number;
  triangles: number;
}

export class GameRenderer {
  readonly renderer: THREE.WebGLRenderer;
  /** Already contains the sky dome, the sun, the hemisphere light and the fog. */
  readonly scene: THREE.Scene;
  /** Shared material library, also used by Level and CityGenerator. */
  readonly materials: MaterialLibrary;
  readonly sky: Sky;
  readonly sun: THREE.DirectionalLight;
  readonly hemisphere: THREE.HemisphereLight;

  private readonly sunDirection: THREE.Vector3;
  /** Axes of the shadow camera (it looks along -sunDirection). */
  private readonly shadowRight = new THREE.Vector3();
  private readonly shadowUp = new THREE.Vector3();
  private readonly scratch = new THREE.Vector3();

  private bloomEnabled = false;
  private readonly bloomSupported: boolean;
  private bloom: BloomPipeline | null = null;
  private readonly postScene = new THREE.Scene();
  private readonly postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly postMesh: THREE.Mesh;
  private readonly prefilterMaterial: THREE.ShaderMaterial;
  private readonly downMaterial: THREE.ShaderMaterial;
  private readonly upMaterial: THREE.ShaderMaterial;
  private readonly compositeMaterial: THREE.ShaderMaterial;

  private readonly stats: FrameStats = { drawCalls: 0, triangles: 0 };
  private readonly drawingBufferSize = new THREE.Vector2();
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Khronos "neutral" keeps hue and saturation up to the highlights. Measured on the test
    // scene against the alternatives: sunlit white 237 (ACES 225, AgX 201), the sky stays a
    // saturated blue (ACES and AgX gray it) and the red stays pure (AgX turns it salmon).
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // A frame can be several render() calls (scene + bloom passes): count them all.
    this.renderer.info.autoReset = false;

    this.materials = new MaterialLibrary({ anisotropy: Math.min(8, this.renderer.capabilities.getMaxAnisotropy()) });

    this.scene = new THREE.Scene();
    this.sky = new Sky(this.renderer);
    this.scene.add(this.sky.mesh);
    this.scene.fog = this.sky.fog;
    this.scene.background = this.sky.fog.color.clone();
    this.materials.setEnvironment(this.sky.environment);
    this.sunDirection = this.sky.sunDirection.clone();

    // --- Sun ---------------------------------------------------------------
    this.sun = new THREE.DirectionalLight(0xffe1a0, 3.45);
    this.sun.name = 'sun';
    this.sun.castShadow = true;
    const shadow = this.sun.shadow;
    shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
    shadow.camera.left = -SHADOW_HALF_EXTENT;
    shadow.camera.right = SHADOW_HALF_EXTENT;
    shadow.camera.top = SHADOW_HALF_EXTENT;
    shadow.camera.bottom = -SHADOW_HALF_EXTENT;
    shadow.camera.near = 1;
    shadow.camera.far = SHADOW_LIGHT_DISTANCE + SHADOW_DEPTH_BEYOND;
    shadow.camera.updateProjectionMatrix();
    // One shadow texel is ~7 cm. three renders BACK faces into the shadow map, and all
    // level geometry is closed boxes, so sunlit surfaces cannot shadow themselves: the
    // biases only need to cover depth precision. Any more than that lifts the shadow off
    // the foot of the wall that casts it (2 cm of bias was a row of sunlit teeth there).
    // `bias` is a fraction of the 530 m depth range: this is 1 mm.
    shadow.bias = -0.000002;
    shadow.normalBias = 0.002;
    // In texels: spacing of the 3x3 filter taps (see the soft shadow filter in Materials).
    shadow.radius = 1.0;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // Shadow camera basis, matching Object3D.lookAt (z = towards the sun, up = +Y).
    this.shadowRight.crossVectors(new THREE.Vector3(0, 1, 0), this.sunDirection).normalize();
    this.shadowUp.crossVectors(this.sunDirection, this.shadowRight).normalize();
    this.updateShadowFocus({ x: 0, y: 0, z: 0 });

    // --- Sky / bounce light ----------------------------------------------------
    this.hemisphere = new THREE.HemisphereLight(0x95c6ff, 0xc6dae6, 2.6);
    this.hemisphere.name = 'sky-light';
    this.scene.add(this.hemisphere);

    // --- Post processing -----------------------------------------------------
    const gl = this.renderer.getContext();
    // Half-float colour targets need one of these extensions; without them bloom stays off.
    this.bloomSupported =
      gl.getExtension('EXT_color_buffer_float') !== null || gl.getExtension('EXT_color_buffer_half_float') !== null;

    const triangle = new THREE.BufferGeometry();
    triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    triangle.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const postMaterialBase = { vertexShader: FULLSCREEN_VERTEX, depthTest: false, depthWrite: false, toneMapped: false, fog: false };
    this.prefilterMaterial = new THREE.ShaderMaterial({
      ...postMaterialBase,
      name: 'bloom-prefilter',
      fragmentShader: BLOOM_PREFILTER_FRAGMENT,
      uniforms: {
        tSource: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uThreshold: { value: 1.0 },
        uKnee: { value: 0.18 },
      },
    });
    this.downMaterial = new THREE.ShaderMaterial({
      ...postMaterialBase,
      name: 'bloom-down',
      fragmentShader: BLOOM_DOWN_FRAGMENT,
      uniforms: { tSource: { value: null }, uTexel: { value: new THREE.Vector2() } },
    });
    this.upMaterial = new THREE.ShaderMaterial({
      ...postMaterialBase,
      name: 'bloom-up',
      fragmentShader: BLOOM_UP_FRAGMENT,
      uniforms: { tSource: { value: null }, tDetail: { value: null }, uTexel: { value: new THREE.Vector2() } },
    });
    this.compositeMaterial = new THREE.ShaderMaterial({
      ...postMaterialBase,
      name: 'bloom-composite',
      fragmentShader: COMPOSITE_FRAGMENT,
      uniforms: { tScene: { value: null }, tBloom: { value: null }, uBloomStrength: { value: 0.11 } },
      toneMapped: true,
      dithering: true,
    });
    this.postMesh = new THREE.Mesh(triangle, this.compositeMaterial);
    this.postMesh.frustumCulled = false;
    this.postScene.add(this.postMesh);

    this.resize(canvas.clientWidth || canvas.width || 1280, canvas.clientHeight || canvas.height || 720);
  }

  /** Resizes the drawing buffer (CSS pixels in, capped device pixel ratio applied). */
  resize(width: number, height: number): void {
    const cssWidth = Math.max(1, Math.floor(width));
    const cssHeight = Math.max(1, Math.floor(height));
    let pixelRatio = Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const pixels = cssWidth * cssHeight * pixelRatio * pixelRatio;
    if (pixels > MAX_RENDER_PIXELS) pixelRatio *= Math.sqrt(MAX_RENDER_PIXELS / pixels);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(cssWidth, cssHeight, true);
    // The bloom targets are rebuilt lazily at the new size on the next frame.
  }

  /** Switches the bloom post effect. With bloom off the scene renders directly to the canvas. */
  setBloom(enabled: boolean): void {
    this.bloomEnabled = enabled && this.bloomSupported;
    if (!this.bloomEnabled) this.disposeBloom();
  }

  /** True when bloom is on (it stays off on GPUs without float render targets). */
  get bloomActive(): boolean {
    return this.bloomEnabled;
  }

  /**
   * Centres the sun shadow on `position`. The focus is snapped to whole shadow
   * texels in light space, so the shadow edges do not shimmer while moving.
   */
  updateShadowFocus(position: Vec3Like): void {
    const texel = (SHADOW_HALF_EXTENT * 2) / SHADOW_MAP_SIZE;
    const point = this.scratch.set(position.x, position.y, position.z);
    const alongRight = Math.round(point.dot(this.shadowRight) / texel) * texel;
    const alongUp = Math.round(point.dot(this.shadowUp) / texel) * texel;
    // Depth along the light does not need texel precision; whole meters keep it stable.
    const alongSun = Math.round(point.dot(this.sunDirection));

    const target = this.sun.target.position;
    target
      .set(0, 0, 0)
      .addScaledVector(this.shadowRight, alongRight)
      .addScaledVector(this.shadowUp, alongUp)
      .addScaledVector(this.sunDirection, alongSun);
    this.sun.position.copy(target).addScaledVector(this.sunDirection, SHADOW_LIGHT_DISTANCE);
    this.sun.target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }

  /** Renders one frame. `dt` (seconds) only drives the slow cloud drift. */
  render(camera: THREE.PerspectiveCamera, dt: number): void {
    if (this.disposed) return;
    this.sky.update(dt);
    const info = this.renderer.info;
    info.reset();

    if (this.bloomEnabled) {
      const bloom = this.ensureBloom();
      this.renderer.setRenderTarget(bloom.sceneTarget);
      this.renderer.render(this.scene, camera);
      this.renderBloom(bloom);
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene, camera);
    }

    this.stats.drawCalls = info.render.calls;
    this.stats.triangles = info.render.triangles;
  }

  /** Draw calls and triangles of the last frame (all passes, shadow map included). */
  getFrameStats(): FrameStats {
    return this.stats;
  }

  /**
   * Compiles every shader used by the current scene, to avoid a hitch on the first frame.
   * Call it after the level and city were added (and after setBloom): the shader variants
   * differ between rendering to the canvas and rendering into the bloom target.
   */
  precompile(camera: THREE.Camera): void {
    if (this.disposed) return;
    this.renderer.setRenderTarget(this.bloomEnabled ? this.ensureBloom().sceneTarget : null);
    this.renderer.compile(this.scene, camera);
    this.renderer.setRenderTarget(null);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.disposeBloom();
    this.prefilterMaterial.dispose();
    this.downMaterial.dispose();
    this.upMaterial.dispose();
    this.compositeMaterial.dispose();
    this.postMesh.geometry.dispose();
    this.scene.remove(this.sky.mesh, this.sun, this.sun.target, this.hemisphere);
    this.sun.shadow.dispose();
    this.sun.dispose();
    this.hemisphere.dispose();
    this.sky.dispose();
    this.materials.dispose();
    this.renderer.renderLists.dispose();
    this.renderer.dispose();
  }

  // -------------------------------------------------------------------------
  // Bloom
  // -------------------------------------------------------------------------

  /** (Re)creates the bloom render targets when missing or when the canvas size changed. */
  private ensureBloom(): BloomPipeline {
    const size = this.renderer.getDrawingBufferSize(this.drawingBufferSize);
    const width = Math.max(2, Math.floor(size.x));
    const height = Math.max(2, Math.floor(size.y));
    if (this.bloom && this.bloom.width === width && this.bloom.height === height) return this.bloom;
    this.disposeBloom();

    const sceneTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: Math.min(4, this.renderer.capabilities.maxSamples),
      depthBuffer: true,
      stencilBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
    });
    sceneTarget.texture.name = 'scene-hdr';

    const blurTarget = (level: number): THREE.WebGLRenderTarget =>
      new THREE.WebGLRenderTarget(Math.max(1, width >> level), Math.max(1, height >> level), {
        type: THREE.HalfFloatType,
        depthBuffer: false,
        stencilBuffer: false,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        generateMipmaps: false,
      });
    const downTargets: THREE.WebGLRenderTarget[] = [];
    for (let level = 1; level <= BLOOM_LEVELS; level++) downTargets.push(blurTarget(level));
    const upTargets: THREE.WebGLRenderTarget[] = [];
    for (let level = 2; level < BLOOM_LEVELS; level++) upTargets.push(blurTarget(level));

    this.bloom = { sceneTarget, downTargets, upTargets, width, height };
    return this.bloom;
  }

  private disposeBloom(): void {
    if (!this.bloom) return;
    this.bloom.sceneTarget.dispose();
    for (const target of this.bloom.downTargets) target.dispose();
    for (const target of this.bloom.upTargets) target.dispose();
    this.bloom = null;
  }

  private drawPass(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.postMesh.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.postScene, this.postCamera);
  }

  /** Bright pass -> blur chain -> composite to the canvas. */
  private renderBloom(bloom: BloomPipeline): void {
    const { sceneTarget, downTargets, upTargets } = bloom;

    // 1. Bright pixels at half resolution.
    const prefilter = this.prefilterMaterial.uniforms;
    prefilter.tSource!.value = sceneTarget.texture;
    (prefilter.uTexel!.value as THREE.Vector2).set(1 / sceneTarget.width, 1 / sceneTarget.height);
    this.drawPass(this.prefilterMaterial, downTargets[0]!);

    // 2. Blur by repeatedly halving...
    const down = this.downMaterial.uniforms;
    for (let i = 1; i < downTargets.length; i++) {
      const source = downTargets[i - 1]!;
      down.tSource!.value = source.texture;
      (down.uTexel!.value as THREE.Vector2).set(1 / source.width, 1 / source.height);
      this.drawPass(this.downMaterial, downTargets[i]!);
    }

    // 3. ...and walking back up, merging each sharper level in. Ends at quarter resolution.
    const up = this.upMaterial.uniforms;
    let smaller = downTargets[downTargets.length - 1]!;
    for (let i = upTargets.length - 1; i >= 0; i--) {
      const destination = upTargets[i]!;
      up.tSource!.value = smaller.texture;
      up.tDetail!.value = downTargets[i + 1]!.texture;
      (up.uTexel!.value as THREE.Vector2).set(0.5 / smaller.width, 0.5 / smaller.height);
      this.drawPass(this.upMaterial, destination);
      smaller = destination;
    }

    // 4. Scene + bloom, tone mapped, to the canvas.
    const composite = this.compositeMaterial.uniforms;
    composite.tScene!.value = sceneTarget.texture;
    composite.tBloom!.value = smaller.texture;
    this.drawPass(this.compositeMaterial, null);
  }
}
