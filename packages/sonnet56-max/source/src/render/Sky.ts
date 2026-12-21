/**
 * Sky dome: gradient, drifting clouds, sun and a far-off skyline along the
 * horizon. It writes display colours directly so the horizon matches the haze
 * exactly, and is captured once as the environment map for reflective glass.
 */

import * as THREE from 'three';
import { PALETTE } from './palette.ts';
import { cloudNoise } from './textures.ts';

/** Raw display-space components, bypassing colour management. */
const raw = (hex: number) => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);

export class Sky {
  readonly mesh: THREE.Mesh;
  private readonly material: THREE.ShaderMaterial;

  constructor(sun: THREE.Vector3) {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uSun: { value: sun.clone().normalize() },
        uTime: { value: 0 },
        uLinear: { value: 0 },
        uClouds: { value: cloudNoise() },
        uTop: { value: raw(PALETTE.skyTop) },
        uMid: { value: raw(PALETTE.skyMid) },
        uHorizon: { value: raw(PALETTE.horizon) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDirection;
        void main() {
          vDirection = position;
          vec4 clip = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
          gl_Position = clip.xyww; // always at the far plane
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uSun;
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform float uTime;
        uniform float uLinear;
        uniform sampler2D uClouds;
        varying vec3 vDirection;

        float hash( float n ) { return fract( sin( n * 127.1 ) * 43758.5453 ); }

        /* Cumulus density: broad masses, rounded puffs and frayed edges. */
        float cloudField( vec2 uv ) {
          vec2 drift = vec2( uTime * 0.0016, uTime * 0.0004 );
          float mass = texture2D( uClouds, uv * 0.14 + drift ).r;
          float puff = texture2D( uClouds, uv * 0.47 - drift * 1.4 ).g;
          float fray = texture2D( uClouds, uv * 1.7 + drift * 2.0 ).r;
          return mass * 0.68 + puff * 0.32 + ( fray - 0.5 ) * 0.1;
        }

        /* Roof line of the far city, as a height above the horizon. */
        float skyline( float azimuth, float buckets, float seed, float scale ) {
          float cell = floor( azimuth * buckets );
          float height = hash( cell + seed );
          float tall = step( 0.9, hash( cell * 1.7 + seed ) );
          float gap = step( 0.18, fract( azimuth * buckets ) );
          return ( 0.004 + height * height * scale + tall * scale * 0.9 ) * gap;
        }

        void main() {
          vec3 d = normalize( vDirection );
          float h = d.y;
          vec3 color = mix( uHorizon, uMid, smoothstep( 0.0, 0.2, h ) );
          color = mix( color, uTop, smoothstep( 0.16, 0.82, h ) );

          if ( h > 0.0 ) {
            vec2 uv = d.xz / ( h + 0.16 );
            float body = cloudField( uv );
            float cover = smoothstep( 0.53, 0.645, body ) * smoothstep( 0.015, 0.16, h );
            // Thinner toward the sun means lit; thicker means a shaded flank.
            float sunward = cloudField( uv + normalize( uSun.xz ) * 0.07 );
            float lit = clamp( 0.66 + ( body - sunward ) * 5.5, 0.0, 1.0 );
            vec3 cloud = mix( vec3( 0.72, 0.81, 0.95 ), vec3( 1.0 ), lit );
            color = mix( color, cloud, cover * 0.97 );
          }

          float azimuth = atan( d.z, d.x ) / 6.2831853 + 0.5;
          if ( h < 0.09 && h > -0.02 ) {
            float far = step( h, skyline( azimuth, 190.0, 3.0, 0.05 ) );
            float near = step( h, skyline( azimuth, 130.0, 41.0, 0.028 ) );
            color = mix( color, vec3( 0.62, 0.74, 0.87 ), far * 0.55 );
            color = mix( color, vec3( 0.56, 0.69, 0.83 ), near * 0.5 );
            color = mix( color, uHorizon, ( 1.0 - smoothstep( 0.0, 0.014, h ) ) * 0.75 );
          }
          // Below the horizon: hazy streets, also seen in window reflections.
          color = mix( color, mix( uHorizon, vec3( 0.42, 0.52, 0.66 ), smoothstep( -0.05, -0.7, h ) ), step( h, 0.0 ) );

          float toSun = max( dot( d, uSun ), 0.0 );
          color += vec3( 1.0, 0.93, 0.78 ) * ( pow( toSun, 1400.0 ) * 1.6 + pow( toSun, 120.0 ) * 0.32 + pow( toSun, 9.0 ) * 0.1 );

          if ( uLinear > 0.5 ) color = pow( color, vec3( 2.2 ) );
          gl_FragColor = vec4( color, 1.0 );
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
  }

  update(time: number, eye: THREE.Vector3): void {
    this.material.uniforms.uTime!.value = time;
    this.mesh.position.copy(eye);
  }

  /** Prefiltered copy of the sky for reflections and fill light. */
  environment(renderer: THREE.WebGLRenderer): THREE.Texture {
    const scene = new THREE.Scene();
    const dome = new THREE.Mesh(this.mesh.geometry, this.material);
    scene.add(dome);
    this.material.uniforms.uLinear!.value = 1;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(scene, 0, 1, 1000);
    pmrem.dispose();
    this.material.uniforms.uLinear!.value = 0;
    return target.texture;
  }
}
