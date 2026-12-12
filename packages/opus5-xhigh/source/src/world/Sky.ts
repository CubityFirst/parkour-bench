import * as THREE from 'three'

export interface Sky {
  /** Unit vector pointing at the sun. */
  readonly sunDirection: THREE.Vector3
  readonly horizonColor: THREE.Color
  update(dt: number, cameraPosition: THREE.Vector3): void
  dispose(): void
}

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
}
`

const FRAG = /* glsl */ `
varying vec3 vDir;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSun;
uniform vec3 uSunColor;

void main() {
  vec3 d = normalize(vDir);
  float h = d.y;

  // Vertical gradient: pale, slightly warm horizon into a deep summer blue.
  vec3 col = mix(uHorizon, uMid, smoothstep(-0.02, 0.26, h));
  col = mix(col, uZenith, smoothstep(0.2, 0.86, h));

  // Sun disc plus a wide atmospheric halo.
  float cosA = max(dot(d, uSun), 0.0);
  float disc = smoothstep(0.9988, 0.9995, cosA);
  float halo = pow(cosA, 180.0) * 0.55 + pow(cosA, 11.0) * 0.14;
  col += uSunColor * (disc * 7.0 + halo);

  // Slight brightening straight down-horizon keeps the haze reading as air.
  col = mix(col, uHorizon * 1.02, smoothstep(0.02, -0.3, h));

  gl_FragColor = vec4(col, 1.0);
}
`

/**
 * Scattered cumulus drawn into a canvas and wrapped around a second dome.
 * Kept deliberately sparse — the blue has to win, or the whole city goes grey.
 */
function cloudTexture(): THREE.Texture {
  const W = 2048
  const H = 1024
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, W, H)

  const puff = (x: number, y: number, r: number, a: number) => {
    const g = ctx.createRadialGradient(x, y - r * 0.15, r * 0.1, x, y, r)
    g.addColorStop(0, `rgba(255,255,255,${a})`)
    g.addColorStop(0.5, `rgba(255,255,255,${a * 0.55})`)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // v = 1 at the zenith, so canvas rows 110..470 sit between roughly 8 and
  // 70 degrees of elevation: high enough to leave the horizon haze clean.
  for (let i = 0; i < 20; i++) {
    const cx = (i / 20) * W + (Math.random() - 0.5) * 70
    const cy = 120 + Math.random() * 330
    const scale = 0.45 + Math.random() * 0.8
    const alpha = 0.11 + Math.random() * 0.09
    const lobes = 10 + Math.floor(Math.random() * 9)
    const spread = 190 * scale
    for (let j = 0; j < lobes; j++) {
      const t = Math.random() * 2 - 1
      // Cumulus: flat bottom, billowing top.
      const lift = (1 - Math.abs(t)) * 34 * scale * Math.random()
      puff(
        cx + t * spread,
        cy - lift + (Math.random() - 0.5) * 10 * scale,
        (26 + Math.random() * 46) * scale * (1 - Math.abs(t) * 0.35),
        alpha,
      )
    }
  }

  // Soften anything that crept towards the poles or the horizon.
  const img = ctx.getImageData(0, 0, W, H)
  const d = img.data
  for (let y = 0; y < H; y++) {
    let fade = 1
    if (y < 96) fade = y / 96
    if (y > 470) fade = Math.max(0, 1 - (y - 470) / 110)
    if (fade < 1) {
      for (let x = 0; x < W; x++) d[(y * W + x) * 4 + 3] *= fade
    }
  }
  ctx.putImageData(img, 0, 0)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  return tex
}

/**
 * Builds the sky dome, the sun, the distance fog and an environment map
 * generated from the sky itself (so the glass towers actually reflect it).
 */
export function createSky(scene: THREE.Scene, renderer: THREE.WebGLRenderer): Sky {
  const sunDirection = new THREE.Vector3(-0.32, 0.73, 0.6).normalize()
  const horizonColor = new THREE.Color(0xdcecf7)

  const uniforms = {
    uZenith: { value: new THREE.Color(0x1f6dc0) },
    uMid: { value: new THREE.Color(0x7bb9e4) },
    uHorizon: { value: horizonColor },
    uSun: { value: sunDirection },
    uSunColor: { value: new THREE.Color(0xfff3dd) },
  }

  const domeGeo = new THREE.SphereGeometry(1, 32, 20)
  const domeMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: true,
  })
  const dome = new THREE.Mesh(domeGeo, domeMat)
  dome.scale.setScalar(3000)
  dome.renderOrder = -1000
  dome.frustumCulled = false
  scene.add(dome)

  const clouds = cloudTexture()
  const cloudGeo = new THREE.SphereGeometry(1, 48, 28)
  const cloudMat = new THREE.MeshBasicMaterial({
    map: clouds,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    fog: false,
    opacity: 0.8,
  })
  const cloudDome = new THREE.Mesh(cloudGeo, cloudMat)
  cloudDome.scale.setScalar(2700)
  cloudDome.renderOrder = -999
  cloudDome.frustumCulled = false
  scene.add(cloudDome)

  scene.fog = new THREE.Fog(horizonColor.getHex(), 150, 1250)
  scene.background = null

  // --- environment map taken from the sky, for the glass ----------------
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  const envDome = new THREE.Mesh(domeGeo, domeMat)
  envDome.scale.setScalar(100)
  envScene.add(envDome)
  const envRT = pmrem.fromScene(envScene, 0.02)
  scene.environment = envRT.texture
  scene.environmentIntensity = 0.4
  envScene.remove(envDome)
  pmrem.dispose()

  return {
    sunDirection,
    horizonColor,
    update(dt: number, cameraPosition: THREE.Vector3) {
      dome.position.copy(cameraPosition)
      cloudDome.position.copy(cameraPosition)
      cloudDome.rotation.y += dt * 0.0035
    },
    dispose() {
      scene.remove(dome, cloudDome)
      domeGeo.dispose()
      cloudGeo.dispose()
      domeMat.dispose()
      cloudMat.dispose()
      clouds.dispose()
      envRT.dispose()
      scene.environment = null
    },
  }
}
