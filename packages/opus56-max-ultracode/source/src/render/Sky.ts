import * as THREE from 'three';
import { ATMOSPHERE_GLSL, atmosphereUniforms } from './atmosphere';
import { bakeClouds } from './Clouds';

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  // Pin the dome to the far plane so it only fills pixels nothing else covered.
  gl_Position = clip.xyww;
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vDirection;
${ATMOSPHERE_GLSL}
void main() {
  vec3 dir = normalize(vDirection);
  vec3 color = skyWithClouds(vec3(dir.x, max(dir.y, 0.0), dir.z), 0.0);
  color = mix(color, HAZE_COLOR, smoothstep(0.02, -0.05, dir.y));
  float toSun = max(dot(dir, uSunDirection), 0.0);
  color += vec3(9.0, 8.2, 6.6) * smoothstep(0.99955, 0.99985, toSun);
  gl_FragColor = vec4(color, 1.0);
}
`;

/** Draws the clouds that the sky, and everything that mirrors it, will show. */
export function bakeSky(renderer: THREE.WebGLRenderer): void {
  atmosphereUniforms.uClouds.value?.dispose();
  atmosphereUniforms.uClouds.value = bakeClouds(renderer);
}

/** The dome mesh. Its clouds come from `bakeSky`. */
export function createSky(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: atmosphereUniforms,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material);
  dome.frustumCulled = false;
  dome.renderOrder = 1000; // After everything solid, so hidden sky costs nothing.
  return dome;
}
