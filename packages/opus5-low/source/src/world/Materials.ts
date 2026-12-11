import * as THREE from 'three'

export const SKY_TOP = new THREE.Color('#2f7ec4')
export const SKY_HORIZON = new THREE.Color('#dceefb')
export const FOG_COLOR = new THREE.Color('#cfe3f2')

/**
 * Shared geometry and materials. Everything in the level reuses the same
 * unit box, so the whole city is a handful of materials and one geometry —
 * cheap to build and cheap to draw.
 */
export class Materials {
  readonly box = new THREE.BoxGeometry(1, 1, 1)
  readonly plane = new THREE.PlaneGeometry(1, 1)
  readonly cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 12)

  /** Bright white rooftop / wall surfaces — the dominant colour. */
  readonly white = new THREE.MeshStandardMaterial({ color: '#f4f7fa', roughness: 0.82, metalness: 0.0 })
  /** Slightly dirtier white for facades, so masses read apart. */
  readonly facade = new THREE.MeshStandardMaterial({ color: '#e3e9ef', roughness: 0.88, metalness: 0.0 })
  /** Concrete trim, parapets, vents. */
  readonly concrete = new THREE.MeshStandardMaterial({ color: '#c3cbd4', roughness: 0.93, metalness: 0.0 })
  readonly darkGray = new THREE.MeshStandardMaterial({ color: '#59636e', roughness: 0.8, metalness: 0.1 })
  /** Runner-vision red: saturated and unmistakable. */
  readonly red = new THREE.MeshStandardMaterial({ color: '#d41505', roughness: 0.45, metalness: 0.0 })
  readonly redDark = new THREE.MeshStandardMaterial({ color: '#8f0f03', roughness: 0.52, metalness: 0.0 })
  /** Blue-tinted reflective curtain wall. */
  readonly glass = new THREE.MeshStandardMaterial({
    color: '#8fb4d2', roughness: 0.1, metalness: 0.78,
  })
  readonly glassDeep = new THREE.MeshStandardMaterial({
    color: '#6d98bd', roughness: 0.18, metalness: 0.6,
  })
  /** Emissive marker material for checkpoint / finish volumes. */
  readonly markerRed = new THREE.MeshBasicMaterial({
    color: '#ff2a18', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide,
  })
  readonly markerWhite = new THREE.MeshBasicMaterial({
    color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide,
  })

  dispose(): void {
    this.box.dispose()
    this.plane.dispose()
    this.cylinder.dispose()
    for (const m of [
      this.white, this.facade, this.concrete, this.darkGray, this.red, this.redDark,
      this.glass, this.glassDeep, this.markerRed, this.markerWhite,
    ]) m.dispose()
  }
}

/**
 * A big inward-facing sphere with a vertical gradient. Cheaper and more
 * controllable than a cube map, and it doubles as the source for the
 * environment map that makes the glass towers reflect sky instead of black.
 */
export function createSky(): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(1, 32, 16)
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: SKY_TOP },
      horizonColor: { value: SKY_HORIZON },
      offset: { value: 0.02 },
      exponent: { value: 0.75 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPosition;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPosition = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float t = pow(max(h + offset, 0.0), exponent);
        vec3 col = mix(horizonColor, topColor, clamp(t, 0.0, 1.0));
        // A faint warm bloom near the sun side keeps the sky from reading flat.
        col += vec3(0.05, 0.03, 0.0) * pow(max(1.0 - abs(h) * 3.0, 0.0), 2.0);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.scale.setScalar(4000)
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  return mesh
}

/**
 * Render the sky gradient into a tiny equirect texture and PMREM it, so
 * metallic materials have something plausible to reflect.
 */
export function createEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size / 2
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height)
  grad.addColorStop(0.0, '#2f7ec4')
  grad.addColorStop(0.42, '#9ac6e8')
  grad.addColorStop(0.52, '#eaf4fb')
  grad.addColorStop(0.62, '#dfe7ee')
  grad.addColorStop(1.0, '#aab6c2')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const texture = new THREE.CanvasTexture(canvas)
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.colorSpace = THREE.SRGBColorSpace

  const pmrem = new THREE.PMREMGenerator(renderer)
  const target = pmrem.fromEquirectangular(texture)
  texture.dispose()
  pmrem.dispose()
  return target.texture
}
