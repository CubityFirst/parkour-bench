/**
 * Radial blur that creeps in from the screen edges at full momentum. It copies
 * the finished frame and redraws only the outer part, so it costs nothing while
 * the player is moving slowly.
 */

import * as THREE from 'three';

export class SpeedBlur {
  private frame: THREE.FramebufferTexture | null = null;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly material = new THREE.ShaderMaterial({
    uniforms: { tFrame: { value: null }, uStrength: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4( position.xy, 0.0, 1.0 );
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tFrame;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        vec2 offset = vUv - 0.5;
        float edge = smoothstep( 0.22, 0.68, length( offset * vec2( 1.0, 0.82 ) ) );
        float amount = uStrength * edge;
        if ( amount < 0.004 ) discard;
        vec3 sum = vec3( 0.0 );
        for ( int i = 0; i < 9; i ++ ) {
          sum += texture2D( tFrame, vUv - offset * amount * 0.085 * ( float( i ) / 8.0 ) ).rgb;
        }
        gl_FragColor = vec4( sum / 9.0, min( 1.0, amount * 3.0 ) );
      }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  private readonly size = new THREE.Vector2();

  constructor() {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  /** Call straight after rendering the world, before anything drawn on top. */
  apply(renderer: THREE.WebGLRenderer, strength: number): void {
    if (strength < 0.03) return;
    renderer.getDrawingBufferSize(this.size);
    if (!this.frame || this.frame.image.width !== this.size.x || this.frame.image.height !== this.size.y) {
      this.frame?.dispose();
      this.frame = new THREE.FramebufferTexture(this.size.x, this.size.y);
      this.frame.minFilter = this.frame.magFilter = THREE.LinearFilter;
      this.material.uniforms.tFrame!.value = this.frame;
    }
    renderer.copyFramebufferToTexture(this.frame);
    this.material.uniforms.uStrength!.value = strength;
    renderer.render(this.scene, this.camera);
  }
}
