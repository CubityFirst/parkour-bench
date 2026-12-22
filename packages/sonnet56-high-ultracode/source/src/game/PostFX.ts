/**
 * The scene is drawn in linear HDR into a multisampled target, then one fullscreen pass
 * applies the speed blur, tone mapping, colour grade, vignette and sRGB encoding.
 */
import * as THREE from 'three';

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`;

const fragmentShader = /* glsl */ `
uniform sampler2D tScene;
uniform float rush;
uniform float aspect;
uniform float exposure;
varying vec2 vUv;

/** ACES filmic curve (Narkowicz fit): bright but never clipped whites, deep reds. */
vec3 filmic( vec3 x ) {
  return clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 );
}

float hash( vec2 p ) {
  return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
}

vec3 toSrgb( vec3 c ) {
  return mix( c * 12.92, 1.055 * pow( c, vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
}

void main() {
  vec2 fromCentre = vUv - 0.5;
  float radius = length( fromCentre * vec2( aspect, 1.0 ) ) / length( vec2( aspect, 1.0 ) ) * 2.0;

  // Peripheral streaks at speed; the middle of the view stays sharp.
  float streak = rush * smoothstep( 0.32, 1.0, radius ) * 0.095;
  vec3 color;
  if ( streak > 0.0008 ) {
    float jitter = hash( gl_FragCoord.xy );
    color = vec3( 0.0 );
    for ( int i = 0; i < 12; i++ ) {
      float t = ( float( i ) + jitter ) / 12.0;
      color += texture2D( tScene, vUv - fromCentre * streak * t ).rgb;
    }
    color /= 12.0;
  } else {
    color = texture2D( tScene, vUv ).rgb;
  }

  color = filmic( color * exposure );

  // Grade: a touch more saturation, cool shadows, clean highlights.
  float luma = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color = mix( vec3( luma ), color, 1.07 );
  float shadows = 1.0 - smoothstep( 0.0, 0.5, luma );
  color += vec3( -0.006, 0.002, 0.022 ) * shadows;

  color *= 1.0 - smoothstep( 0.55, 1.25, radius ) * ( 0.17 + 0.08 * rush );

  color = toSrgb( clamp( color, 0.0, 1.0 ) );
  color += ( hash( gl_FragCoord.xy + 0.37 ) - 0.5 ) / 255.0;
  gl_FragColor = vec4( color, 1.0 );
}`;

/** Final image pass. `rush` is 0..1 and rises with speed. */
export class PostFX {
  lastCalls = 0;
  lastTriangles = 0;

  private readonly target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: 4,
    depthBuffer: true,
    stencilBuffer: false,
  });
  private readonly geometry = new THREE.BufferGeometry();
  private readonly material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      tScene: { value: null },
      rush: { value: 0 },
      aspect: { value: 1 },
      exposure: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
  });
  private readonly quad = new THREE.Scene();
  private readonly quadCamera = new THREE.OrthographicCamera();
  private readonly size = new THREE.Vector2();
  private smoothedRush = 0;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    // One oversized triangle covers the screen without a diagonal seam.
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const mesh = new THREE.Mesh(this.geometry, this.material);
    mesh.frustumCulled = false;
    this.quad.add(mesh);
    this.material.uniforms.tScene.value = this.target.texture;
    this.resize();
  }

  /** Matches the target to the drawing buffer, which includes the pixel ratio. */
  resize(): void {
    this.renderer.getDrawingBufferSize(this.size);
    const width = Math.max(1, this.size.x);
    const height = Math.max(1, this.size.y);
    this.target.setSize(width, height);
    this.material.uniforms.aspect.value = width / height;
  }

  render(scene: THREE.Scene, camera: THREE.Camera, rush: number): void {
    this.smoothedRush += (rush - this.smoothedRush) * 0.12;
    this.material.uniforms.rush.value = this.smoothedRush;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.lastCalls = this.renderer.info.render.calls;
    this.lastTriangles = this.renderer.info.render.triangles;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quad, this.quadCamera);
  }

  dispose(): void {
    this.target.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
