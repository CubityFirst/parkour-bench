import {
  BackSide, Mesh, RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader,
} from 'three'
import skyUrl from './sky.webp'

/** One ray-marched panorama, shared by the sky and the window reflections. */
export class Sky {
  loaded?: () => void
  readonly texture = new TextureLoader().load(skyUrl, () => {
    this.dome.visible = true
    this.loaded?.()
  })
  private time = { value: 0 }
  readonly dome: Mesh

  constructor() {
    this.texture.colorSpace = SRGBColorSpace
    this.texture.wrapS = RepeatWrapping
    const material = new ShaderMaterial({
      depthWrite: false, side: BackSide, toneMapped: false,
      uniforms: { panorama: { value: this.texture }, time: this.time },
      vertexShader: `
        varying vec3 ray;
        void main() {
          ray = position;
          vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
          gl_Position = clip.xyww;
        }`,
      fragmentShader: `
        uniform sampler2D panorama;
        uniform float time;
        varying vec3 ray;
        void main() {
          vec3 d = normalize(ray);
          vec3 sun = normalize(vec3(52., 64., -41.));
          float u = atan(d.x, -d.z) * 0.15915494 + .5;
          vec3 sky = texture2D(panorama, vec2(u + time * .00009, max(0., d.y))).rgb;
          sky = mix(vec3(.64, .83, 1.), sky, smoothstep(-.04, .1, d.y));
          float spec = max(0., dot(d, sun));
          sky += vec3(1.,.96,.89) * (.28 * pow(spec, 20.) + .42 * pow(spec, 120.) + 4. * pow(spec, 2100.));
          gl_FragColor = vec4(sky, 1.);
          #include <colorspace_fragment>
        }`,
    })
    this.dome = new Mesh(new SphereGeometry(20, 32, 24), material)
    // Let the blue scene background show until the panorama is ready.
    this.dome.visible = false
    this.dome.frustumCulled = false
    this.dome.renderOrder = 20
  }

  update(t: number) { this.time.value = t }
}
