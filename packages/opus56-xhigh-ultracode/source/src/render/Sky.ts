import * as THREE from 'three';
import { glslColor, glslFloat, HAZE_GLSL, sunVector } from './atmosphere';
import { CLOUD_LOOKUP_GLSL } from './CloudMap';
import { PALETTE } from './palette';

/** Radians per second the cloud layer turns around the city: barely noticeable, but never frozen. */
const DRIFT = 0.0006;

const VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * vec4( mat3( modelViewMatrix ) * position, 1.0 );
  gl_Position = p.xyww;
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vDir;
uniform sampler2D tClouds;
uniform vec2 uDrift;
${HAZE_GLSL}
${CLOUD_LOOKUP_GLSL}
const vec3 SUN = vec3( ${glslFloat(sunVector.x)}, ${glslFloat(sunVector.y)}, ${glslFloat(sunVector.z)} );

#ifdef REFLECTION
float hash( float n ) { return fract( sin( n * 91.345 ) * 47453.55 ); }
/** What towers reflect below the sky: pale roofs, and a hint of a skyline so the glass has structure. */
vec3 addCity( vec3 sky, vec3 d ) {
  float bearing = atan( d.x, d.z ) * ${glslFloat(64 / (2 * Math.PI))};
  float block = floor( bearing );
  float top = 0.03 + 0.17 * pow( hash( block ), 2.0 );
  float tower = smoothstep( 0.012, -0.012, d.y - top );
  vec3 facade = mix( vec3( 0.16, 0.27, 0.40 ), vec3( 0.55, 0.66, 0.76 ), hash( block + 17.0 ) );
  sky = mix( sky, mix( hazeColor( d ), facade, 0.6 ), tower );
  return mix( sky, vec3( 0.42, 0.51, 0.62 ), smoothstep( -0.02, -0.3, d.y ) );
}
#endif

void main() {
  vec3 d = normalize( vDir );
  float up = max( d.y, 0.0 );
  vec3 sky = mix( ${glslColor(PALETTE.skyMid)}, ${glslColor(PALETTE.skyZenith)}, smoothstep( 0.05, 0.8, up ) );
  sky = mix( sky, ${glslColor(PALETTE.skyHorizon)}, exp( - up * 6.5 ) );
  sky = mix( sky, hazeColor( d ), exp( - up * 16.0 ) );

  // Glow around the sun: bleaches the blue instead of adding to it, so it never turns violet.
  float sun = max( dot( d, SUN ), 0.0 );
  float sun2 = sun * sun, sun8 = sun2 * sun2 * sun2 * sun2;
  sky = mix( sky, vec3( 0.78, 0.94, 1.0 ), sun8 * 0.3 );
  sky = mix( sky, vec3( 1.5, 1.5, 1.45 ), pow( sun, 70.0 ) * 0.5 );

  vec4 clouds = cloudLookup( tClouds, vec3( d.x * uDrift.x - d.z * uDrift.y, d.y, d.x * uDrift.y + d.z * uDrift.x ) );
  sky = sky * ( 1.0 - clouds.a ) + clouds.rgb;

#ifdef REFLECTION
  sky = addCity( sky, d );
#else
  sky += vec3( 1.0, 0.97, 0.9 ) * ( smoothstep( 0.9996, 0.99985, sun ) * 14.0 + pow( sun, 900.0 ) * 1.2 ) * ( 1.0 - 0.8 * clouds.a );
#endif
  gl_FragColor = vec4( sky, 1.0 );
}`;

/**
 * Sky in linear HDR: gradient, sun and the pre-rendered cloud map. Drawn last at the far plane so
 * only visible sky pixels are shaded. The `reflection` variant is what the environment map is made
 * of; it leaves out the sun disc, which the light source already accounts for.
 */
export class Sky {
  readonly mesh: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;

  constructor(clouds: THREE.Texture, reflection = false) {
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      defines: reflection ? { REFLECTION: '' } : {},
      uniforms: { tClouds: { value: clouds }, uDrift: { value: new THREE.Vector2(1, 0) } },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1000;
  }

  update(time: number): void {
    const angle = time * DRIFT;
    this.mesh.material.uniforms.uDrift.value.set(Math.cos(angle), Math.sin(angle));
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
