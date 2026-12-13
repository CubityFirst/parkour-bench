import * as THREE from 'three';

/**
 * A cheap vertical-gradient sky dome (bright blue zenith → pale haze horizon),
 * matching the Mirror's Edge aesthetic. Rendered on the inside of a large
 * sphere with depth-write disabled so it always sits behind the world.
 */
export function createSky(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(1000, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2f86d6) },
      midColor: { value: new THREE.Color(0x8fc0ea) },
      bottomColor: { value: new THREE.Color(0xeaf3fb) },
      offset: { value: 0.05 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      uniform float offset;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y + offset;
        vec3 col;
        if (h > 0.0) {
          col = mix(midColor, topColor, clamp(h * 1.4, 0.0, 1.0));
        } else {
          col = mix(midColor, bottomColor, clamp(-h * 3.0, 0.0, 1.0));
        }
        gl_FragColor = vec4(col, 1.0);
        // Apply the renderer's tone mapping + sRGB output transform so the sky
        // matches the tone-mapped world instead of rendering raw-linear (dark).
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}
