import {
  BackSide, Color, DirectionalLight, EquirectangularReflectionMapping, FogExp2, HalfFloatType, HemisphereLight,
  LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, Vector3,
  WebGLRenderTarget, type WebGLRenderer,
} from 'three';

/** Direction towards the sun: behind the runner's left shoulder on both headings. */
export const SUN = new Vector3(-0.52, 0.86, 0.62).normalize();
const SHADOW_HALF = 48;

/** Painted once into an equirectangular map, so the clouds cost nothing per frame. */
const SKY_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uSun;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
  void main() {
    float phi = (vUv.x - 0.5) * 6.2831853, theta = (vUv.y - 0.5) * 3.14159265;
    vec3 d = vec3(cos(theta) * cos(phi), sin(theta), cos(theta) * sin(phi));
    float h = max(d.y, 0.0);
    vec3 col = mix(vec3(0.50, 0.77, 0.93), vec3(0.09, 0.40, 0.86), smoothstep(0.0, 0.42, h));
    col = mix(col, vec3(0.03, 0.22, 0.66), smoothstep(0.4, 1.0, h));
    // Cumulus bank above the horizon, thin wisps higher up.
    vec3 q = vec3(d.x, d.y * 2.3, d.z) * 3.4;
    float body = fbm(q + 3.0);
    float lit = fbm(q + 3.0 + uSun * 0.35);
    float band = smoothstep(0.015, 0.09, h) * (1.0 - smoothstep(0.2, 0.5, h));
    float cloud = smoothstep(0.5, 0.64, body + 0.05) * band;
    vec3 cloudCol = mix(vec3(0.66, 0.80, 0.92), vec3(1.12), clamp(0.55 + (body - lit) * 4.5, 0.0, 1.0));
    col = mix(col, cloudCol, cloud * 0.93);
    float wisps = smoothstep(0.52, 0.8, fbm(vec3(d.x * 2.0, d.y * 9.0, d.z * 2.0) + 20.0)) * smoothstep(0.2, 0.5, h);
    col = mix(col, vec3(1.0), wisps * 0.28);
    float s = max(dot(d, uSun), 0.0);
    col += vec3(1.0, 0.93, 0.8) * (pow(s, 12.0) * 0.25 + pow(s, 220.0) * 1.2 + smoothstep(0.9993, 0.9997, s) * 12.0);
    if (d.y < 0.0) col = mix(vec3(0.50, 0.77, 0.93), vec3(0.42, 0.58, 0.72), smoothstep(0.0, 0.5, -d.y));
    gl_FragColor = vec4(col, 1.0);
  }`;

export class Sky {
  private readonly sun = new DirectionalLight(0xffefd2, 3.9);
  private readonly right = new Vector3();
  private readonly up = new Vector3();

  constructor(renderer: WebGLRenderer, scene: Scene) {
    const target = new WebGLRenderTarget(2048, 1024, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
    const material = new ShaderMaterial({
      uniforms: { uSun: { value: SUN } }, side: BackSide, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: SKY_FRAGMENT,
    });
    material.side = 2;
    const paint = new Scene();
    const quad = new Mesh(new PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    paint.add(quad);
    renderer.setRenderTarget(target);
    renderer.render(paint, new OrthographicCamera());
    renderer.setRenderTarget(null);
    material.dispose();
    quad.geometry.dispose();

    target.texture.mapping = EquirectangularReflectionMapping;
    scene.background = target.texture;
    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(target.texture).texture;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();

    scene.fog = new FogExp2(new Color(0.42, 0.7, 0.9), 0.0019);
    scene.add(new HemisphereLight(0xb4d4ff, 0xd8dce2, 0.45));

    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const cam = sun.shadow.camera;
    cam.left = cam.bottom = -SHADOW_HALF;
    cam.right = cam.top = SHADOW_HALF;
    cam.near = 1;
    cam.far = 220;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.05;
    sun.shadow.radius = 2.2;
    scene.add(sun, sun.target);
    this.right.set(0, 1, 0).cross(SUN).normalize();
    this.up.copy(SUN).cross(this.right).normalize();
  }

  /** Keep the shadow window ahead of the player, snapped to texels to stop shimmer. */
  follow(pos: Vector3, forward: Vector3): void {
    const { sun, right, up } = this;
    const texel = (SHADOW_HALF * 2) / 2048;
    const t = sun.target.position.copy(pos).addScaledVector(forward, 24);
    const r = t.dot(right), u = t.dot(up);
    t.addScaledVector(right, Math.round(r / texel) * texel - r).addScaledVector(up, Math.round(u / texel) * texel - u);
    sun.position.copy(t).addScaledVector(SUN, 110);
  }
}
