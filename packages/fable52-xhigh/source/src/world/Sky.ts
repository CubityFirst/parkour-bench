import {
  BackSide,
  CircleGeometry,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import type { Material, Texture, WebGLRenderer } from 'three';
import { Palette } from './Palette';

/** Display-referred colour triple straight from a hex value (no conversion). */
function rgb(hex: number): Vector3 {
  return new Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
}

const NOISE_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amp * vnoise(p);
    p = p * 2.03 + vec2(17.1, 3.7);
    amp *= 0.5;
  }
  return sum;
}
`;

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  // Keep the dome at the far plane so it never clips into the city.
  gl_Position.z = gl_Position.w;
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uHaze;
uniform vec3 uSunDir;
uniform float uLinear;
uniform float uTime;
varying vec3 vDir;
${NOISE_GLSL}
void main() {
  vec3 d = normalize(vDir);
  float h = pow(max(d.y, 0.0), 0.5);
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.5, h));
  col = mix(col, uZenith, smoothstep(0.38, 1.0, h));

  // High, thin streaks of cloud.
  vec2 cp = d.xz / (d.y + 0.22);
  float streak = fbm(cp * vec2(0.55, 1.7) + vec2(uTime * 0.004, 0.0));
  float wisps = fbm(cp * 3.1 + 11.0);
  float cloud = smoothstep(0.5, 0.86, streak * 0.78 + wisps * 0.3);
  cloud *= smoothstep(0.03, 0.3, d.y) * (1.0 - smoothstep(0.75, 1.0, d.y));
  col = mix(col, vec3(1.0), cloud * 0.72);

  // Sun disc and the glow around it.
  float sd = max(dot(d, uSunDir), 0.0);
  col += vec3(1.0, 0.96, 0.86) * (pow(sd, 1800.0) * 4.0 + pow(sd, 90.0) * 0.32 + pow(sd, 8.0) * 0.1);

  // The horizon melts into the haze, and so does everything below it.
  col = mix(col, uHaze, exp(-max(d.y, 0.0) * 11.0) * 0.9);
  col = mix(col, uHaze, smoothstep(0.0, -0.06, d.y));

  if (uLinear > 0.5) col = pow(col, vec3(2.2));
  gl_FragColor = vec4(col, 1.0);
}
`;

const MIST_VERTEX = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const MIST_FRAGMENT = /* glsl */ `
uniform vec3 uHaze;
uniform vec3 uShade;
uniform vec3 uCamera;
uniform float uTime;
uniform float uDensity;
varying vec3 vWorld;
${NOISE_GLSL}
void main() {
  vec2 p = vWorld.xz * 0.0052 + vec2(uTime * 0.006, uTime * 0.0025);
  float billow = fbm(p) * 0.7 + fbm(p * 2.9 + 7.0) * 0.3;
  float c = smoothstep(0.28, 0.72, billow);
  vec3 col = mix(uShade, vec3(1.0), c);
  float dist = distance(vWorld.xz, uCamera.xz);
  float fog = 1.0 - exp(-uDensity * uDensity * dist * dist);
  col = mix(col, uHaze, clamp(fog * 1.15 + 0.3, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * Sky dome, sun, ambient light, distance haze, the mist layer the city
 * stands in, and the reflection map for glass.
 */
export class Environment {
  readonly sunDirection = new Vector3(0.52, 0.66, 0.54).normalize();
  readonly sun: DirectionalLight;
  readonly hemisphere: HemisphereLight;
  readonly envMap: Texture;
  readonly fog: FogExp2;

  private readonly sky: Mesh;
  private readonly mist: Mesh;
  private readonly skyMaterial: ShaderMaterial;
  private readonly mistMaterial: ShaderMaterial;
  private readonly mistUniforms: { uMistY: { value: number }; uMistTop: { value: number } };
  private readonly shadowRange = 86;
  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private readonly centre = new Vector3();

  constructor(
    private readonly scene: Scene,
    renderer: WebGLRenderer,
    private readonly mistY: number,
    shadowMapSize: number,
  ) {
    const haze = Palette.haze;
    this.fog = new FogExp2(haze, 0.00165);
    scene.fog = this.fog;
    scene.background = new Color(haze);

    const skyUniforms = {
      uZenith: { value: rgb(Palette.skyZenith) },
      uMid: { value: rgb(Palette.skyMid) },
      uHorizon: { value: rgb(0xcfe6f6) },
      uHaze: { value: rgb(haze) },
      uSunDir: { value: this.sunDirection },
      uLinear: { value: 0 },
      uTime: { value: 0 },
    };
    this.skyMaterial = new ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
      toneMapped: false,
    });
    this.sky = new Mesh(new SphereGeometry(1, 32, 20), this.skyMaterial);
    this.sky.name = 'sky';
    this.sky.scale.setScalar(1800);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    scene.add(this.sky);

    this.mistMaterial = new ShaderMaterial({
      uniforms: {
        uHaze: { value: rgb(haze) },
        uShade: { value: rgb(0xbfd3e4) },
        uCamera: { value: new Vector3() },
        uTime: { value: 0 },
        uDensity: { value: this.fog.density },
      },
      vertexShader: MIST_VERTEX,
      fragmentShader: MIST_FRAGMENT,
      fog: false,
      toneMapped: false,
    });
    const mistGeometry = new CircleGeometry(1750, 48);
    mistGeometry.rotateX(-Math.PI / 2);
    this.mist = new Mesh(mistGeometry, this.mistMaterial);
    this.mist.name = 'mist';
    this.mist.position.y = mistY;
    this.mist.frustumCulled = false;
    scene.add(this.mist);

    this.mistUniforms = { uMistY: { value: mistY - 2 }, uMistTop: { value: mistY + 52 } };

    // Sunlight and sky light.
    this.sun = new DirectionalLight(0xfff0d8, 3.7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    const cam = this.sun.shadow.camera;
    cam.left = -this.shadowRange;
    cam.right = this.shadowRange;
    cam.top = this.shadowRange;
    cam.bottom = -this.shadowRange;
    cam.near = 10;
    cam.far = 420;
    cam.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.radius = 2.4;
    scene.add(this.sun);
    scene.add(this.sun.target);

    this.hemisphere = new HemisphereLight(0xb9d7ff, 0xe6dfd2, 1.2);
    scene.add(this.hemisphere);

    // Reflection map: the same sky shader rendered once into a small cube.
    const envScene = new Scene();
    const envMaterial = this.skyMaterial.clone();
    envMaterial.uniforms.uLinear.value = 1;
    envMaterial.uniforms.uSunDir.value = this.sunDirection;
    const envSky = new Mesh(this.sky.geometry, envMaterial);
    envSky.scale.setScalar(50);
    envScene.add(envSky);
    const pmrem = new PMREMGenerator(renderer);
    this.envMap = pmrem.fromScene(envScene, 0, 0.1, 200).texture;
    pmrem.dispose();
    envMaterial.dispose();

    // Light-space axes used to snap the shadow map to whole texels.
    this.right.crossVectors(new Vector3(0, 1, 0), this.sunDirection).normalize();
    this.up.crossVectors(this.sunDirection, this.right).normalize();
    this.setShadowFocus(new Vector3());
  }

  /**
   * Adds the mist layer to a built-in material: on top of distance haze,
   * anything near the bottom of the city fades into the mist colour, so
   * buildings sink into it instead of meeting it at a hard line.
   */
  readonly patchFog = (material: Material): void => {
    const uniforms = this.mistUniforms;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uMistY = uniforms.uMistY;
      shader.uniforms.uMistTop = uniforms.uMistTop;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vMistY;')
        .replace(
          '#include <fog_vertex>',
          /* glsl */ `#include <fog_vertex>
          {
            vec4 mistPos = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              mistPos = instanceMatrix * mistPos;
            #endif
            vMistY = (modelMatrix * mistPos).y;
          }`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying float vMistY;\nuniform float uMistY;\nuniform float uMistTop;',
        )
        .replace(
          '#include <fog_fragment>',
          /* glsl */ `
          #ifdef USE_FOG
            float distanceFog = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            float mist = 1.0 - smoothstep(uMistY, uMistTop, vMistY);
            mist = mist * mist * 0.97;
            float fogFactor = 1.0 - (1.0 - distanceFog) * (1.0 - mist);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
          #endif`,
        );
    };
    material.customProgramCacheKey = () => 'mist-fog';
    material.needsUpdate = true;
  };

  /** Centres the shadow map on a point, snapped to texels so shadows do not shimmer. */
  setShadowFocus(focus: Vector3): void {
    const texel = (this.shadowRange * 2) / this.sun.shadow.mapSize.x;
    const px = Math.round(focus.dot(this.right) / texel) * texel;
    const py = Math.round(focus.dot(this.up) / texel) * texel;
    const pz = focus.dot(this.sunDirection);
    this.centre
      .set(0, 0, 0)
      .addScaledVector(this.right, px)
      .addScaledVector(this.up, py)
      .addScaledVector(this.sunDirection, pz);
    this.sun.target.position.copy(this.centre);
    this.sun.position.copy(this.centre).addScaledVector(this.sunDirection, 200);
    this.sun.target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }

  update(cameraPosition: Vector3, time: number): void {
    this.sky.position.copy(cameraPosition);
    this.mist.position.set(cameraPosition.x, this.mistY, cameraPosition.z);
    this.skyMaterial.uniforms.uTime.value = time;
    this.mistMaterial.uniforms.uTime.value = time;
    (this.mistMaterial.uniforms.uCamera.value as Vector3).copy(cameraPosition);
  }

  dispose(): void {
    this.scene.remove(this.sky, this.mist, this.sun, this.sun.target, this.hemisphere);
    this.sky.geometry.dispose();
    this.mist.geometry.dispose();
    this.skyMaterial.dispose();
    this.mistMaterial.dispose();
    this.envMap.dispose();
    this.sun.shadow.map?.dispose();
  }
}
