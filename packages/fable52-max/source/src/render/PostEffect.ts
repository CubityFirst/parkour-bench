/**
 * The one post-processing step of the game, plugged into the renderer's HDR output chain
 * (`renderer.setEffects`). It runs on linear HDR colour, before tone mapping:
 *
 *  - bloom: a soft glow around anything brighter than white (sunlit roofs, the sun, the
 *    red guide lights), built from a small pyramid of down- and up-sampled images;
 *  - a hint of radial streaking at very high speed;
 *  - a light vignette.
 *
 * The scene image arrives already anti-aliased (the renderer resolves its multisampled
 * target first), so everything here is plain single-sample full-screen passes.
 */
import * as THREE from 'three';

const LEVELS = 6;

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}
`;

/** 13-tap downsample (stable under motion); the first pass also isolates the highlights. */
const DOWN_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
uniform float uPrefilter;

vec3 tap( vec2 offset ) {
  // max() comes first and has the constant first: that order turns an invalid (NaN) sample
  // into black on every backend, so one bad pixel can never grow into a glowing blob.
  // min() then caps infinities and absurdly bright samples.
  return min( max( vec3( 0.0 ), texture2D( tSource, vUv + offset * uTexel ).rgb ), vec3( 24.0 ) );
}

void main() {
  vec3 a = tap( vec2( -2.0, 2.0 ) );
  vec3 b = tap( vec2( 0.0, 2.0 ) );
  vec3 c = tap( vec2( 2.0, 2.0 ) );
  vec3 d = tap( vec2( -2.0, 0.0 ) );
  vec3 e = tap( vec2( 0.0, 0.0 ) );
  vec3 f = tap( vec2( 2.0, 0.0 ) );
  vec3 g = tap( vec2( -2.0, -2.0 ) );
  vec3 h = tap( vec2( 0.0, -2.0 ) );
  vec3 i = tap( vec2( 2.0, -2.0 ) );
  vec3 j = tap( vec2( -1.0, 1.0 ) );
  vec3 k = tap( vec2( 1.0, 1.0 ) );
  vec3 l = tap( vec2( -1.0, -1.0 ) );
  vec3 m = tap( vec2( 1.0, -1.0 ) );
  vec3 col = e * 0.125 + ( a + c + g + i ) * 0.03125 + ( b + d + f + h ) * 0.0625 + ( j + k + l + m ) * 0.125;

  if ( uPrefilter > 0.5 ) {
    // Soft-knee threshold: nothing below (threshold - knee), everything above (threshold + knee).
    float brightness = max( col.r, max( col.g, col.b ) );
    float soft = clamp( brightness - uThreshold + uKnee, 0.0, 2.0 * uKnee );
    soft = soft * soft / ( 4.0 * uKnee + 1e-4 );
    float contribution = max( soft, brightness - uThreshold ) / max( brightness, 1e-4 );
    col *= contribution;
    // Keep tiny, extremely bright details (the sun disc) from flickering.
    col = min( col, vec3( 6.0 ) );
  }
  gl_FragColor = vec4( col, 1.0 );
}
`;

/** 3x3 tent upsample, blended over the level above it (alpha = spread). */
const UP_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uSpread;

vec3 tap( vec2 offset ) {
  return texture2D( tSource, vUv + offset * uTexel ).rgb;
}

void main() {
  vec3 col = tap( vec2( 0.0, 0.0 ) ) * 4.0;
  col += ( tap( vec2( -1.0, 0.0 ) ) + tap( vec2( 1.0, 0.0 ) ) + tap( vec2( 0.0, -1.0 ) ) + tap( vec2( 0.0, 1.0 ) ) ) * 2.0;
  col += tap( vec2( -1.0, -1.0 ) ) + tap( vec2( 1.0, -1.0 ) ) + tap( vec2( -1.0, 1.0 ) ) + tap( vec2( 1.0, 1.0 ) );
  gl_FragColor = vec4( col / 16.0, uSpread );
}
`;

const COMPOSITE_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform float uBloom;
uniform float uRush;
uniform float uVignette;
uniform float uAspect;

void main() {
  vec3 col = texture2D( tScene, vUv ).rgb;

  // Speed streaks: a short radial blur that only touches the edges of the image.
  if ( uRush > 0.002 ) {
    vec2 dir = vUv - 0.5;
    float amount = uRush * smoothstep( 0.22, 0.75, length( dir ) ) * 0.022;
    // Jittered start so the taps blend into a smooth streak instead of ghost copies.
    float jitter = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
    vec3 acc = col;
    for ( int i = 0; i < 8; i ++ ) {
      acc += texture2D( tScene, vUv - dir * amount * ( float( i ) + jitter ) ).rgb;
    }
    col = acc / 9.0;
  }

  col = max( vec3( 0.0 ), col );
  col += texture2D( tBloom, vUv ).rgb * uBloom;

  vec2 q = ( vUv - 0.5 ) * vec2( min( uAspect, 2.0 ) / 1.78, 1.0 );
  col *= 1.0 - uVignette * smoothstep( 0.42, 1.05, length( q ) * 1.55 );

  gl_FragColor = vec4( col, 1.0 );
}
`;

export class PostEffect {
  /** Read by the renderer's output chain. */
  enabled = true;
  readonly needsSwap = true;

  bloomEnabled = true;
  bloomStrength = 0.36;
  bloomThreshold = 0.92;
  bloomKnee = 0.45;
  /** How much each level of the pyramid favours the wider blur below it. */
  bloomSpread = 0.62;
  vignette = 0.16;
  /** 0..1 speed streaking, driven by the game. */
  rush = 0;

  private readonly mips: THREE.WebGLRenderTarget[] = [];
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad: THREE.Mesh;
  private readonly down: THREE.ShaderMaterial;
  private readonly upMaterial: THREE.ShaderMaterial;
  private readonly composite: THREE.ShaderMaterial;
  private readonly black: THREE.DataTexture;
  private width = 2;
  private height = 2;

  constructor() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));

    const base = { vertexShader: VERTEX, depthTest: false, depthWrite: false, toneMapped: false } as const;
    this.down = new THREE.ShaderMaterial({
      ...base,
      fragmentShader: DOWN_FRAGMENT,
      uniforms: {
        tSource: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uThreshold: { value: 1 },
        uKnee: { value: 0.5 },
        uPrefilter: { value: 0 },
      },
    });
    this.upMaterial = new THREE.ShaderMaterial({
      ...base,
      fragmentShader: UP_FRAGMENT,
      uniforms: { tSource: { value: null }, uTexel: { value: new THREE.Vector2() }, uSpread: { value: 0.6 } },
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.ZeroFactor,
    });
    this.composite = new THREE.ShaderMaterial({
      ...base,
      fragmentShader: COMPOSITE_FRAGMENT,
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uBloom: { value: 0 },
        uRush: { value: 0 },
        uVignette: { value: 0 },
        uAspect: { value: 1.78 },
      },
    });
    this.quad = new THREE.Mesh(geometry, this.down);
    this.quad.frustumCulled = false;

    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    this.black.needsUpdate = true;

    for (let i = 0; i < LEVELS; i++) {
      const rt = new THREE.WebGLRenderTarget(2, 2, {
        type: THREE.HalfFloatType,
        depthBuffer: false,
        stencilBuffer: false,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        generateMipmaps: false,
      });
      rt.texture.name = `bloom.${i}`;
      this.mips.push(rt);
    }
  }

  /** Called by the renderer whenever the drawing buffer changes size. */
  setSize(width: number, height: number): void {
    this.width = Math.max(2, width);
    this.height = Math.max(2, height);
    let w = this.width;
    let h = this.height;
    for (const rt of this.mips) {
      w = Math.max(2, Math.round(w / 2));
      h = Math.max(2, Math.round(h / 2));
      rt.setSize(w, h);
    }
  }

  private pass(renderer: THREE.WebGLRenderer, material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(this.quad, this.camera);
  }

  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;

    const bloom = this.bloomEnabled && this.bloomStrength > 0;
    if (bloom) {
      // Down: scene -> half -> quarter -> ...
      const du = this.down.uniforms;
      du.uThreshold.value = this.bloomThreshold;
      du.uKnee.value = this.bloomKnee;
      let source: THREE.Texture = readBuffer.texture;
      let sw = this.width;
      let sh = this.height;
      for (let i = 0; i < LEVELS; i++) {
        du.tSource.value = source;
        du.uTexel.value.set(1 / sw, 1 / sh);
        du.uPrefilter.value = i === 0 ? 1 : 0;
        this.pass(renderer, this.down, this.mips[i]);
        source = this.mips[i].texture;
        sw = this.mips[i].width;
        sh = this.mips[i].height;
      }
      // Up: each level is blended over the sharper one above it.
      const uu = this.upMaterial.uniforms;
      uu.uSpread.value = this.bloomSpread;
      for (let i = LEVELS - 1; i > 0; i--) {
        uu.tSource.value = this.mips[i].texture;
        uu.uTexel.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
        this.pass(renderer, this.upMaterial, this.mips[i - 1]);
      }
    }

    const cu = this.composite.uniforms;
    cu.tScene.value = readBuffer.texture;
    cu.tBloom.value = bloom ? this.mips[0].texture : this.black;
    cu.uBloom.value = bloom ? this.bloomStrength : 0;
    cu.uRush.value = this.rush;
    cu.uVignette.value = this.vignette;
    cu.uAspect.value = this.width / this.height;
    this.pass(renderer, this.composite, writeBuffer);

    renderer.autoClear = autoClear;
  }

  dispose(): void {
    for (const rt of this.mips) rt.dispose();
    this.down.dispose();
    this.upMaterial.dispose();
    this.composite.dispose();
    this.quad.geometry.dispose();
    this.black.dispose();
  }
}
