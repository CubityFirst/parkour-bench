import { Mesh, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils, type IUniform } from 'three';
import { SKY_GLSL } from './atmosphere.ts';
import { BLOCK_PITCH, SHORE_X, STREET_WIDTH } from './CityGenerator.ts';
import { STREET } from './LevelKit.ts';

/** Streets far below, and the harbour to the west, on a single plane. */
export function createGround(time: IUniform<number>): Mesh {
  const uniforms = UniformsUtils.merge([UniformsLib.fog]);
  uniforms['time'] = time;
  const mesh = new Mesh(
    new PlaneGeometry(6400, 6400).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms,
      fog: true,
      toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        void main() {
          vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float time;
        varying vec3 vWorld;
        ${SKY_GLSL}

        float band(float x, float a, float b, float blur) {
          return smoothstep(a - blur, a + blur, x) * (1.0 - smoothstep(b - blur, b + blur, x));
        }

        vec3 streets(vec2 p, vec2 blur) {
          const float PITCH = ${BLOCK_PITCH.toFixed(1)};
          const float HALF = ${(STREET_WIDTH / 2).toFixed(2)};
          // Distance from the nearest street centre line, both ways.
          vec2 cell = vec2(p.x, p.y + 60.0);
          vec2 at = abs(fract(cell / PITCH + 0.5) - 0.5) * PITCH;
          vec2 along = cell.yx;
          float kerb = HALF - 3.2;
          vec2 road = 1.0 - smoothstep(vec2(kerb) - blur, vec2(kerb) + blur, at);
          vec2 pavement = 1.0 - smoothstep(vec2(HALF) - blur, vec2(HALF) + blur, at);
          float anyRoad = max(road.x, road.y);
          float junction = road.x * road.y;

          vec3 color = vec3(0.30, 0.36, 0.41);
          color = mix(color, vec3(0.42, 0.47, 0.51), max(pavement.x, pavement.y));
          color = mix(color, vec3(0.085, 0.11, 0.14), anyRoad);
          for (int i = 0; i < 2; i++) {
            float across = i == 0 ? at.x : at.y;
            float other = i == 0 ? at.y : at.x;
            float run = i == 0 ? along.x : along.y;
            float b = i == 0 ? blur.x : blur.y;
            float mine = i == 0 ? road.x : road.y;
            float open = mine * (1.0 - smoothstep(kerb + 4.0, kerb + 5.0, kerb * 2.0 + 5.0 - other));
            open = mine * smoothstep(kerb + 4.5, kerb + 5.5, other);
            float centre = band(across, 0.16, 0.36, b * 0.5);
            float dash = band(across, 3.75, 3.95, b * 0.5) * step(0.5, fract(run / 7.0));
            color = mix(color, vec3(0.62, 0.66, 0.68), open * max(centre, dash) * 0.8);
            float walk = mine * band(other, kerb + 0.8, kerb + 3.8, 0.1) * step(0.5, fract(across / 1.3));
            color = mix(color, vec3(0.62, 0.66, 0.68), walk * 0.75);
          }
          // Most of a street lies in the shade of its buildings; junctions get sun.
          float sun = 0.55 + 0.75 * junction + 0.25 * smoothstep(20.0, 40.0, min(at.x, at.y));
          return color * vec3(0.55, 0.78, 1.1) * sun;
        }

        vec3 harbour(vec3 dir, vec2 p, float away) {
          vec2 w = p * 0.035;
          float t = time * 0.35;
          vec2 slope = vec2(
            cos(w.x * 1.7 + t) + 0.7 * cos(w.x * 3.1 - w.y * 2.3 + t * 1.6) + 0.5 * cos(w.y * 6.7 + w.x * 4.3 - t * 2.1),
            cos(w.y * 1.9 - t * 0.8) + 0.7 * cos(w.y * 3.7 + w.x * 1.9 - t * 1.3) + 0.5 * cos(w.x * 7.1 - w.y * 3.9 + t * 1.9)
          ) * 0.045 / (1.0 + away * 0.0012);
          vec3 n = normalize(vec3(slope.x, 1.0, slope.y));
          vec3 r = reflect(dir, n);
          r.y = abs(r.y);
          float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(-dir, n), 0.0), 5.0);
          vec3 deep = vec3(0.015, 0.13, 0.24);
          float glint = pow(max(dot(r, SUN_DIRECTION), 0.0), 260.0) * 5.0;
          return mix(deep, clearSky(r), fresnel) + vec3(1.0, 0.95, 0.85) * glint;
        }

        void main() {
          vec3 offset = vWorld - cameraPosition;
          float away = length(offset);
          vec3 dir = offset / away;
          vec2 p = vWorld.xz;
          vec2 blur = fwidth(p) * 0.75 + 0.02;
          float shore = smoothstep(${(SHORE_X - 0.5).toFixed(1)}, ${(SHORE_X + 0.5).toFixed(1)}, p.x);
          vec3 color = mix(harbour(dir, p, away), streets(p, blur), shore);
          // A pale promenade along the water.
          color = mix(color, vec3(0.6, 0.66, 0.7), band(p.x, ${(SHORE_X - 1).toFixed(1)}, ${(SHORE_X + 9).toFixed(1)}, blur.x));
          float haze = hazeAmount(away, vWorld.y);
          gl_FragColor = vec4(mix(color, hazeColor(dir, mix(vWorld.y, 0.0, 1.0 - shore)), haze), 1.0);
        }
      `,
    }),
  );
  mesh.name = 'ground';
  mesh.position.set(-300, STREET, -200);
  mesh.renderOrder = 90;
  mesh.frustumCulled = false;
  return mesh;
}
