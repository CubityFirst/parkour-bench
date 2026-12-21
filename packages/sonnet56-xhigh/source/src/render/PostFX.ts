/**
 * A single composite pass over an anti-aliased HDR buffer: edge speed blur,
 * soft glare taken from mip levels, a cool grade, then tone mapping.
 */
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D tScene;
  uniform float blur;
  uniform vec2 texel;
  varying vec2 vUv;

  vec3 glow(float lod) {
    vec2 o = texel * exp2(lod) * 0.6;
    return 0.25 * (
      textureLod(tScene, vUv + vec2(o.x, o.y), lod).rgb +
      textureLod(tScene, vUv + vec2(-o.x, o.y), lod).rgb +
      textureLod(tScene, vUv + vec2(o.x, -o.y), lod).rgb +
      textureLod(tScene, vUv + vec2(-o.x, -o.y), lod).rgb);
  }

  void main() {
    vec3 color = textureLod(tScene, vUv, 0.0).rgb;

    vec2 away = vUv - 0.5;
    float edge = smoothstep(0.22, 0.72, length(away));
    float amount = blur * edge * 0.075;
    if (amount > 0.0015) {
      for (int i = 1; i < 8; i++) {
        color += textureLod(tScene, vUv - away * amount * (float(i) / 7.0), 0.0).rgb;
      }
      color /= 8.0;
    }

    vec3 halo = (glow(2.5) + glow(4.0) + glow(5.5)) / 3.0;
    color += max(halo - 0.62, 0.0) * 0.42;

    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = mix(color * vec3(0.93, 0.98, 1.1), color, smoothstep(0.05, 0.6, luma));
    color = mix(vec3(luma), color, 1.08);
    color *= 1.0 - edge * 0.1;

    gl_FragColor = vec4(max(color, 0.0), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class PostFX {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly material: THREE.ShaderMaterial;
  private readonly quad: THREE.Mesh;

  constructor() {
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 4,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
    });
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: this.target.texture },
        blur: { value: 0 },
        texel: { value: new THREE.Vector2() },
      },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  setSize(width: number, height: number): void {
    this.target.setSize(width, height);
    this.material.uniforms.texel.value.set(1 / width, 1 / height);
  }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, blur: number): void {
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    this.material.uniforms.blur.value = blur;
    renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.target.dispose();
    this.material.dispose();
    this.quad.geometry.dispose();
  }
}
