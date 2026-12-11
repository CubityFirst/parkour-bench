import * as T from 'three'
import { blocks, roofs, gaps, end, start, checkpoints } from './level'

let seed = 384
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
function texture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function facade(style: number) {
  return texture(512, 1024, (c) => {
    const grad = c.createLinearGradient(0, 0, 80, 1024)
    grad.addColorStop(0, ['#86cdf3', '#4186af', '#c2e2f1'][style])
    grad.addColorStop(0.32, ['#3276a2', '#17466e', '#497398'][style])
    grad.addColorStop(1, '#153559')
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 1024)
    for (let x = 0; x < 512; x += 32) {
      c.fillStyle = 'rgba(7,44,79,' + rand() * 0.32 + ')'
      c.fillRect(x, 0, 32, 1024)
      for (let y = 0; y < 1024; y += 32) {
        c.fillStyle = 'rgba(224,250,255,' + rand() * 0.19 + ')'
        c.fillRect(x, y, 31, 31)
        c.fillStyle = '#132f503d'
        c.fillRect(x, y, 31, 4)
      }
      c.fillStyle = style === 0 ? '#cce8f3' : '#9bb5cb'
      c.fillRect(x, 0, style === 0 ? 3 : 1, 1024)
    }
    for (let y = 0; y < 1024; y += 32) {
      c.fillStyle = ['#8bbcd5', '#dce9ef', '#f1f6f7'][style]
      c.fillRect(0, y, 512, [1, 5, 13][style])
    }
  })
}
const red = 0xf51126,
  white = 0xf5f8fa,
  steel = 0x61788a,
  dark = 0x243b50
export function buildWorld(scene: T.Scene) {
  scene.background = new T.Color(0xcbeaff)
  scene.fog = new T.FogExp2(0xc4e5fa, 0.0062)
  scene.add(new T.HemisphereLight(0xe3f4ff, 0x8caddb, 1.54))
  const sun = new T.DirectionalLight(0xfff4df, 2.47)
  sun.shadow.autoUpdate = false
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -36,
    right: 36,
    bottom: -36,
    top: 36,
    near: 1,
    far: 135,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.025
  sun.shadow.bias = -0.0002
  scene.add(sun, sun.target)
  const sky = new T.Mesh(
    new T.SphereGeometry(430, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(v);float y=max(d.y,.001);
 vec3 c=mix(vec3(.79,.92,1.),vec3(.015,.37,.89),smoothstep(.0,.57,pow(y,.67)));
 vec2 p=d.xz/(y+.035)*1.75;float a=.53,n=0.;
 for(int i=0;i<6;i++){n+=noise(p)*a;a*=.5;p=p*2.09+2.3;}
 c=mix(c,vec3(1.),smoothstep(.49,.74,n)*.89*smoothstep(.02,.14,y));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  sky.renderOrder = -2
  scene.add(sky)
  const plain = new T.MeshStandardMaterial({ roughness: 0.78 })
  const windows = [0, 1, 2].map(
    (i) =>
      new T.MeshStandardMaterial({
        map: facade(i),
        roughness: 0.34,
        emissive: 0x123455,
        emissiveIntensity: 0.25,
      }),
  )
  const tile = texture(512, 512, (c) => {
    c.fillStyle = '#eff2f5'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 35000; i++) {
      c.fillStyle = 'rgba(40,65,85,.045)'
      c.fillRect(rand() * 512, rand() * 512, 2, 2)
    }
    c.fillStyle = '#a4b7c2'
    c.fillRect(0, 0, 512, 2)
    c.fillRect(0, 0, 2, 512)
  })
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  const floor = new T.MeshStandardMaterial({ map: tile })
  floor.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\n vMapUv=(instanceMatrix*vec4(position,1.)).xz/3.;',
    )
  }
  const cube = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(1, 1, 1, 12)
  const groups = new Map<
    string,
    {
      mat: T.Material
      geo: T.BufferGeometry
      items: [T.Matrix4, number][]
      cast: boolean
    }
  >()
  const dummy = new T.Object3D()
  let city = false
  function box(
    x: number,
    y: number,
    s: number,
    w: number,
    h: number,
    d: number,
    color = white,
    mat: T.Material = plain,
    rot = 0,
    geo: T.BufferGeometry = cube,
    rz = 0,
  ) {
    dummy.position.set(x, y, -s)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(0, rot, rz)
    dummy.updateMatrix()
    const key = [mat.uuid, geo.id, city, Math.floor(s / 85)].join()
    if (!groups.has(key)) groups.set(key, { mat, geo, items: [], cast: !city })
    groups.get(key)!.items.push([dummy.matrix.clone(), color])
  }
  const pole = (
    x: number,
    y: number,
    s: number,
    r: number,
    h: number,
    color: number,
  ) => box(x, y, s, r, h, r, color, plain, 0, cylinder)
  function sign(
    str: string,
    x: number,
    y: number,
    s: number,
    w: number,
    h: number,
    bg = '#ed1024',
  ) {
    const map = texture(512, 128, (c) => {
      c.fillStyle = bg
      c.fillRect(0, 0, 512, 128)
      c.fillStyle = 'white'
      c.textAlign = 'center'
      c.font = 'italic 900 82px Arial'
      c.fillText(str, 256, 94, 470)
    })
    box(x, y, s, w, h, 0.035, 0xffffff, new T.MeshBasicMaterial({ map }))
  }
  function arrows(x: number, y: number, s: number) {
    for (const side of [-1, 1])
      box(
        x + side * 0.53,
        y + 0.012,
        s,
        1.25,
        0.015,
        0.24,
        white,
        plain,
        -side * 0.49,
      )
  }
  function flag(x: number, y: number, s: number) {
    pole(x, y + 1.7, s, 0.035, 3.4, steel)
    box(
      x + 0.53,
      y + 3,
      s - 0.24,
      1.2,
      0.68,
      0.045,
      red,
      plain,
      -0.45,
      cube,
      -0.08,
    )
  }
  for (const b of blocks) {
    const { x, y, s, w, d, h, kind } = b
    if (kind === 'mast' || kind.startsWith('finish')) continue
    if (kind === 'roof') {
      box(x, y - 42.75, s, w, 84.5, d, white, windows[2])
      box(x, y - 0.32, s, w + 0.04, 0.6, d + 0.02)
      box(x, y - 0.02, s, w, 0.04, d, 0xffffff, floor)
      if (w < 5)
        for (const side of [-1, 1])
          box(x + side * (w / 2 - 0.1), y + 0.008, s, 0.16, 0.015, d, red)
    } else if (kind === 'rail') {
      box(x, y - 0.89, s, 0.29, 0.22, d, white)
      for (let i = 0; i <= d; i += 2)
        box(x, y - 0.46, start(b) + i, 0.055, 0.92, 0.055, steel)
      for (const j of [0, 0.43]) box(x, y - j, s, 0.073, 0.065, d, steel)
    } else if (kind === 'ac') {
      box(x, y - h / 2, s, w, h, d, 0xc6d4de)
      box(x, y - 0.04, s, w + 0.1, 0.1, d + 0.1)
      box(x, y - 0.76, start(b) - 0.01, w - 0.26, 1.05, 0.07, dark)
      for (let i = 0; i < 10; i++)
        box(
          x,
          y - 0.28 - i * 0.103,
          start(b) - 0.06,
          w - 0.25,
          0.035,
          0.13,
          steel,
        )
      for (const j of [-1, 1]) {
        pole(x, y + 0.04, s + j * 0.91, 0.8, 0.08, dark)
        for (let i = -5; i <= 5; i++)
          box(x + i * 0.13, y + 0.09, s + j * 0.91, 0.025, 0.03, 1.42, steel)
      }
    } else if (kind === 'wall') {
      box(x, y - h / 2, s, w, h, d, red)
      for (let j = 0; j < d; j += 3)
        box(x, y - h / 2, start(b) + j, w + 0.02, h, 0.04, 0x971327)
      for (let j = 0; j < 3; j++)
        box(x, y - 3 - j * 0.16, s, w + 0.04, 0.055, d, white)
    } else {
      box(x, y - h / 2, s, w, h, d, kind === 'post' ? steel : red)
      if (kind === 'duct') {
        box(x, y - 0.78, s, w + 0.05, 1.56, d + 0.04)
        for (let i = -4; i <= 4; i++)
          box(x + i, y - 0.99, s, 0.065, 2.04, d + 0.09, steel)
        sign('↓   ↓   ↓', x, y - 0.8, start(b) - 0.06, 3, 0.8)
      }
      if (kind === 'vault')
        for (const j of [-1, 1])
          box(x + j * 3, y - 0.59, s, 0.1, 1.2, 0.92, white)
    }
  }
  for (const b of roofs.filter((b) => b.w < 5)) {
    for (let i = 0; i < 3; i++) {
      const x = (b.x * (i + 1)) / 3
      box(
        x,
        b.y + 0.012,
        start(b) - 7 + i * 2.6,
        1.55,
        0.015,
        0.32,
        red,
        plain,
        Math.sign(b.x) * 0.33,
      )
    }
  }
  for (const b of gaps) {
    const s = end(b),
      y = b.y
    box(0, y + 0.012, s - 1.5, 3.65, 0.022, 3, red)
    arrows(0, y + 0.02, s - 1)
    arrows(0, y + 0.02, s - 2.08)
    box(0, y - 0.31, s - 0.02, 3.65, 0.62, 0.09, red)
    flag(3.3, y, s - 0.3)
  }
  for (const [i, b] of checkpoints.entries()) {
    box(0, b.y + 0.01, b.s, 8, 0.016, 0.14, red)
    if (i) sign('0' + (i + 1), -4.7, b.y + 2, b.s, 2.4, 1.35, '#193c56')
    if (i) pole(-4.7, b.y + 1, b.s + 0.05, 0.05, 2, steel)
  }
  for (const side of [-1, 1]) {
    box(side * 5, 1, 620, 0.55, 5, 0.65, red)
    flag(side * 5, 3.45, 620)
  }
  box(0, 3.5, 620, 10.55, 1.2, 0.65, red)
  sign('FINISH', 0, 3.5, 619.64, 5, 1.18)
  box(0, -1.38, 620, 10, 0.03, 2, red)
  // Service mast, cable and painted equipment on the launch roof.
  for (const x of [-4.5, -3.5])
    for (const s of [11, 12]) pole(x, 6, s, 0.085, 12, red)
  for (let j = 0; j < 12; j++) {
    box(-4, j, 11, 1, 0.08, 0.09, red)
    box(
      -4,
      j + 0.5,
      11,
      1.42,
      0.065,
      0.065,
      red,
      plain,
      0,
      cube,
      j % 2 ? 0.785 : -0.785,
    )
  }
  box(-4, 1.21, 10.8, 1.47, 2.32, 0.45, red)
  for (let j = 0; j < 9; j++)
    box(-4, 1.98 - j * 0.1, 10.565, 1, 0.043, 0.04, 0x931225)
  for (const x of [4.2, 4.65]) {
    box(x, 0.22, 14, 0.32, 0.34, 5.5, red)
    for (const s of [12, 14, 16]) box(x, 0.22, s, 0.36, 0.39, 0.09, steel)
  }
  city = true
  for (let row = -3; row <= 29; row++) {
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = side * (25 + i * 29 + rand() * 5),
          s = row * 30 + rand() * 9
        const w = 14 + rand() * 12,
          d = 16 + rand() * 11
        let y = i === 0 ? rand() * 20 - 13 : rand() * (i * 12 + 28) - 13
        if (i === 0 && side === 1 && row === 2) y = 14
        if (i === 1 && side === 1 && row === 3) y = 23
        if (i === 0 && side === -1 && row === 3) y = 31
        const variant = Math.floor(rand() * 3)
        if (i === 1 && side === 1 && row < 3) y -= 14
        const style = y > 12 ? 0 : variant
        box(x, y - 50, s, w, 100, d, 0xffffff, windows[style])
        if (y > 23) {
          box(x, y + 3, s, w * 0.78, 6, d * 0.75, 0xf2faff, windows[1])
          for (let q = 0; q < 4; q++)
            box(x, y + q * 1.55, s, w * 0.8, 0.24, d * 0.77)
          pole(x, y + 9, s, 0.16, 13, white)
        }
        box(x, y, s, w + 0.35, 0.65, d + 0.35)
        box(x, y + 1.5, s, w * 0.56, 3, d * 0.53, 0xd9e6ef)
        if (i === 0) {
          for (let n = 0; n < 4; n++) {
            const u = x - 4 + n * 2.6,
              v = s - d * 0.37
            box(u, y + 1, v, 2.2, 1.7, 2.1, white)
            box(u, y + 1, v - 1.06, 1.8, 1.12, 0.1, steel)
            pole(u, y + 1.9, v, 0.85, 0.16, dark)
          }
          for (let n = 0; n < 3; n++)
            box(x - w * 0.34 + n * 0.4, y + 1.25, s, 0.22, 2.4, d * 0.56, steel)
        }
        if (rand() < 0.54) {
          pole(x, y + 6, s, 0.135, 12, steel)
          pole(x, y + 11, s, 0.08, 6, red)
          for (let k = 0; k < 3; k++)
            box(x + 3 * k - 4, y + 1, s - d * 0.38, 2, 2, 2, steel)
        }
        if (style === 0) {
          for (const j of [-1, 1])
            box(x + j * w * 0.46, y - 48, s, 1, 99, d + 0.28)
        } else if (rand() < 0.42)
          box(x, y - 4, s, w + 0.22, 1.2, d + 0.22, 0xff8419)
      }
  }
  for (let i = 0; i < 42; i++)
    box(
      rand() * 300 - 150,
      -15,
      680 + rand() * 90,
      14 + rand() * 14,
      55 + rand() * 108,
      22,
      white,
      windows[i % 3],
    )
  // Lattice construction cranes break up the skyline.
  for (const [x, s, y] of [
    [16, 48, 22],
    [-30, 128, 36],
    [24, 290, 31],
    [-18, 477, 28],
    [21, 618, 27],
  ]) {
    for (const j of [-1, 1]) box(x + j * 0.62, y - 23, s, 0.14, 52, 0.16, red)
    for (let j = 0; j < 42; j++)
      box(
        x,
        y + 2 - j * 1.2,
        s,
        1.75,
        0.105,
        0.13,
        red,
        plain,
        0,
        cube,
        j % 2 ? 0.77 : -0.77,
      )
    for (const j of [0, 1]) box(x - 6, y + j, s, 30, 0.15, 0.48, red)
    for (let j = 0; j < 25; j++)
      box(
        x + 8.4 - j * 1.2,
        y + 0.5,
        s,
        1.57,
        0.1,
        0.22,
        red,
        plain,
        0,
        cube,
        j % 2 ? 0.7 : -0.7,
      )
    box(x + 6, y - 0.7, s, 4, 1.5, 1.6, steel)
    box(x - 1, y - 0.85, s, 2, 1.7, 1.8)
    box(x - 17, y - 4, s, 0.04, 8, 0.04, dark)
  }
  for (const { mat, geo, items, cast } of groups.values()) {
    const mesh = new T.InstancedMesh(geo, mat, items.length)
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(color))
    })
    mesh.castShadow = cast
    mesh.receiveShadow = cast
    scene.add(mesh)
  }
  return (camera: T.Camera) => {
    sky.position.copy(camera.position)
    const z = Math.round(camera.position.z / 3) * 3 - 15
    if (sun.target.position.z !== z) sun.shadow.needsUpdate = true
    sun.position.set(44, 39, z + 18)
    sun.target.position.set(0, 0, z)
  }
}
