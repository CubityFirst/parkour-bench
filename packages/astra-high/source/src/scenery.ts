import * as T from 'three'
import { checks, finish, pads, roofs, solids, walls, type Box } from './course'
import { sky, towers } from './sky'

const red = 0xff1226,
  wine = 0xae1021,
  white = 0xf1f5fc,
  steel = 0x9dacc1,
  dark = 0x374962,
  black = 0x162336
const up = new T.Vector3(0, 1, 0)
type Piece = { matrix: T.Matrix4; color: number }
type Point = [number, number, number]

export function scenery(scene: T.Scene) {
  sky(scene)
  let seed = 31547
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const cube = new T.BoxGeometry(),
    tube = new T.CylinderGeometry(1, 1, 1, 12)
  const solid = new T.MeshLambertMaterial()
  // Powder-coated safety red stays legible in cool blue shade.
  solid.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      'totalEmissiveRadiance += diffuseColor.rgb * max(0., diffuseColor.r-diffuseColor.b)*.40;',
    )
  }
  const batches = new Map<string, Piece[]>()
  function instance(m: T.Matrix4, color: number, d: number, round = false, background = false) {
    const key = (round ? 'pipe' : 'box') + ' ' + (background ? 'city' : Math.floor(d / 54))
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key)!.push({ matrix: m, color })
  }
  function box(x: number, y: number, d: number, w: number, h: number, l: number, c: number, city = false) {
    instance(new T.Matrix4().makeScale(w, h, l).setPosition(x, y, -d), c, d, false, city)
  }
  function rod([x, y, d]: Point, [xx, yy, dd]: Point, r: number, c: number, city = false, round = true) {
    const delta = new T.Vector3(xx - x, yy - y, d - dd),
      len = delta.length()
    const m = new T.Matrix4().compose(
      new T.Vector3((x + xx) / 2, (y + yy) / 2, -(d + dd) / 2),
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
      new T.Vector3(r, len, r),
    )
    instance(m, c, d, round, city)
  }
  function label(
    text: string,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    bg: string,
    fg = 'white',
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 256)
    ctx.font = 'italic 900 156px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = fg
    ctx.fillText(text, 512, 141, 940)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
    mesh.position.set(x, y, -d)
    scene.add(mesh)
  }
  // A soft contact gradient grounds the equipment independently of the sun.
  const ao = document.createElement('canvas')
  ao.width = ao.height = 128
  const ctx = ao.getContext('2d')!
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = 'rgba(13,40,81,.065)'
    ctx.fillRect(i, i, 128 - i * 2, 128 - i * 2)
  }
  const shadow = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(ao),
    transparent: true,
    depthWrite: false,
  })
  const flat = new T.PlaneGeometry()
  function contact(x: number, y: number, d: number, w: number, l: number) {
    const m = new T.Mesh(flat, shadow)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, y + 0.009, -d)
    m.scale.set(w, l, 1)
    scene.add(m)
  }
  function mast(x: number, y: number, d: number, height: number) {
    const n = Math.ceil(height / 2.3),
      step = height / n
    for (let i = 0; i < n; i++) {
      const yy = y + i * step,
        c = i % 6 === 4 || i % 6 === 5 ? white : red
      for (const s of [-1, 1]) {
        rod([x + s * 0.42, yy, d - 0.32], [x + s * 0.42, yy + step, d - 0.32], 0.064, c, true)
        rod([x + s * 0.42, yy, d - 0.32], [x - s * 0.42, yy + step, d - 0.32], 0.033, c, true)
        rod([x + s * 0.42, yy, d - 0.32], [x, yy + step, d + 0.43], 0.04, c, true)
      }
      rod([x, yy, d + 0.43], [x, yy + step, d + 0.43], 0.064, c, true)
      box(x, yy, d, 0.94, 0.07, 0.94, c, true)
    }
    for (let i = -1; i <= 1; i++) {
      box(x + i * 0.86, y + height - 0.8, d - 0.75, 0.24, 1.85, 0.28, white, true)
      box(x, y + height - 0.8, d - 0.42, 1.95, 0.09, 0.72, dark, true)
    }
    rod([x, y + height, d], [x, y + height + 3.8, d], 0.052, red, true)
  }
  function crane(x: number, d: number, h: number) {
    const c = 0xff4221
    for (let i = -12; i < h; i += 3) {
      for (const s of [-1, 1]) {
        rod([x + s, i, d - 1], [x + s, i + 3, d - 1], 0.13, c, true, false)
        rod([x + s, i, d + 1], [x + s, i + 3, d + 1], 0.13, c, true, false)
        rod([x + s, i, d - 1], [x - s, i + 3, d - 1], 0.09, c, true, false)
        rod([x + s, i, d - 1], [x + s, i + 3, d + 1], 0.09, c, true, false)
      }
      box(x, i, d, 2.4, 0.12, 2.4, c, true)
    }
    for (let i = -36; i < 12; i += 2) {
      for (const s of [-1, 1]) {
        rod([x + i, h, d + s * 0.83], [x + i + 2, h, d + s * 0.83], 0.16, c, true, false)
        rod([x + i, h, d + s * 0.83], [x + i + 1, h + 1.65, d], 0.12, c, true, false)
        rod([x + i + 1, h + 1.65, d], [x + i + 2, h, d + s * 0.83], 0.12, c, true, false)
      }
    }
    box(x - 12, h + 1.65, d, 48, 0.15, 0.16, c, true)
    box(x + 9, h - 0.7, d, 5, 2, 2.25, steel, true)
    box(x - 1.6, h - 1, d, 2, 2, 2, white, true)
    box(x - 1.65, h - 0.85, d - 0.02, 2.1, 1.4, 2.1, dark, true)
    for (const s of [-1, 1]) rod([x + s * 2, h, d], [x, h + 7, d], 0.22, c, true, false)
    for (const i of [-33, -17, 11]) rod([x + i, h + 1.6, d], [x, h + 7, d], 0.054, dark, true)
    for (const i of [-25, -24.5]) rod([x + i, h, d], [x - 24.75, h - 13, d], 0.037, dark, true)
    box(x - 24.75, h - 13.7, d, 0.7, 1.4, 0.65, c, true)
  }
  const city: number[][] = []
  function tower(x: number, d: number, h: number, w: number, l: number, k: number) {
    city.push([x, d, h, w, l, k])
    if (h < 60) {
      box(x, h + 0.07, d, w + 0.35, 0.21, l + 0.35, white, true)
      box(x + w * 0.14, h + 1.3, d, w * 0.38, 2.6, l * 0.37, steel, true)
      box(x + w * 0.14, h + 2.62, d, w * 0.39, 0.15, l * 0.39, white, true)
      for (let i = 0; i < 3; i++) {
        box(x - w * 0.32, h + 0.7, d + i * 2.9, 3.4, 1.4, 2.3, white, true)
        box(x - w * 0.32, h + 1.41, d + i * 2.9, 2.9, 0.1, 1.87, dark, true)
      }
      if (random() < 0.36) {
        for (let i = 0; i < 3; i++)
          box(x + 0.59 * i, h + 3.7, d - 4, 0.085, 7 + random() * 7, 0.09, steel, true)
      }
    }
  }
  for (let row = -5; row < 31; row++)
    for (const side of [-1, 1]) {
      const d = row * 31 + random() * 5
      const h = random() * 37 - 29
      if (d < 132 && d > 22) continue
      tower(side * (31 + random() * 10), d, h, 18 + random() * 10, 21 + random() * 7, random() * 4)
      if (row % 5 === 2) mast(side * 30, h, d, 15)
    }
  tower(31, 50, -11, 26, 31, 2)
  tower(32, 86, -3, 28, 32, 2)
  tower(27, 118, -2, 23, 24, 1)
  tower(-31, 50, 3, 28, 28, 1)
  tower(-33, 88, 12, 30, 26, 3)
  tower(-28, 118, 3, 26, 25, 2)
  mast(-22, 12, 83, 16)
  for (let row = -4; row < 24; row++)
    for (let col = -6; col <= 6; col++) {
      if (Math.abs(col) < 2 && row >= -1 && row <= 18) continue
      const x = col * 42 + random() * 9,
        d = row * 43 + random() * 9
      if (x > 0 && x < 110 && d > 16 && d < 164) continue
      const h = -12 + random() ** 1.7 * (x > 0 && d > 0 && d < 315 ? 55 : 109)
      const w = 22 + random() * 15,
        l = 24 + random() * 13,
        kind = random() * 4
      tower(x, d, h, w, l, kind)
      if (h > 55) {
        tower(x, d, h + 5 + random() * 11, w * 0.77, l * 0.7, kind)
        if (random() > 0.5) box(x, h + 17, d, 0.35, 18, 0.35, steel, true)
      }
    }
  tower(72, 64, 9, 26, 32, 1)
  tower(84, 115, 18, 26, 31, 2)
  tower(58, 147, 17, 21, 22, 0)
  tower(60, 148, 25, 15, 17, 0)
  tower(42, 176, 38, 21, 26, 1)
  tower(27, 211, 27, 21, 29, 1)
  tower(109, 159, 59, 23, 26, 0)
  tower(109, 159, 64, 18, 21, 0)
  for (let j = -1; j <= 1; j++) {
    box(109 + j * 10, 32, 145.92, 0.67, 54, 0.45, white, true)
    box(97.45, 32, 159 + j * 11, 0.48, 54, 0.6, white, true)
  }
  tower(129, 160, 43, 14, 19, 1)
  box(110, 68, 156, 0.31, 19, 0.31, white, true)
  // Mechanical penthouses, skybridges and louvres break up the city grid.
  const amber = 0xff9131
  for (const [x, d, y, w] of [
    [32, 69.9, -3, 28],
    [-33, 74.9, 12, 30],
    [84, 99.4, 18, 26],
  ]) {
    for (let i = 0; i < 2; i++) box(x, y - 1.4 - i * 3.9, d, w + 0.4, 0.45, 0.7, amber, true)
    for (let i = 0; i < 5; i++) box(x + w * 0.32, y - 3 - i * 0.57, d - 0.11, 3.45, 0.34, 0.73, dark, true)
  }
  for (const [d, y] of [
    [188, 17],
    [272, 23],
    [544, 16],
    [725, 27],
  ]) {
    for (const s of [-1, 1]) {
      tower(s * 32, d, y + 7, 25, 17, 1)
      box(s * 18.9, y, d, 1.4, 5, 6, white, true)
    }
    box(0, y, d, 38, 3, 4, dark, true)
    for (const s of [-1, 1]) box(0, y + s * 1.55, d, 38, 0.33, 4.7, white, true)
    for (let i = -18; i <= 18; i += 2) box(i, y, d, 0.15, 3, 4.14, steel, true)
  }
  crane(47, 101, 23)
  crane(37, 331, 27)
  crane(42, 621, 32)
  for (const b of roofs) city.push([b.x, b.d, b.top - 0.36, b.w - 0.36, b.l - 0.35, 2.1 + random() * 1.7])
  towers(scene, city)
  box(0, -82, 300, 1100, 1, 1500, 0x84aec9, true)

  // Repeating roof joints and the subtle grain of painted precast panels.
  const concrete = new T.MeshLambertMaterial({ color: 0xf0f3fa })
  concrete.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 where;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwhere=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 where;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec2 tile=where.xz/vec2(2.6,3.7)+.5;
      vec2 edge=abs(fract(tile)-.5);
      vec2 width=max(fwidth(tile),vec2(.00005));
      vec2 seam=1.-smoothstep(vec2(.001)-width*.5,vec2(.001)+width*.5,edge);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
      diffuseColor.rgb*=1.-max(seam.x,seam.y)*.24- .03*grain - .028*fract(dot(floor(tile),vec2(.71,.43)));
    `,
      )
  }
  function roof(b: Box) {
    const { x, d, top: y, w, l } = b
    const cap = new T.Mesh(cube, concrete)
    cap.scale.set(w, 0.36, l)
    cap.position.set(x, y - 0.18, -d)
    cap.castShadow = cap.receiveShadow = true
    scene.add(cap)
    box(x, y - 0.46, d, w + 0.06, 0.17, l + 0.06, dark)
    for (const s of [-1, 1]) {
      box(x + s * (w / 2 - 0.15), y + 0.025, d, 0.3, 0.05, l, steel)
      box(x + s * (w / 2 - 0.58), y + 0.01, d, 0.07, 0.016, l, white)
    }
    for (let i = b.near + 2; i < b.far - 1; i += 5) {
      box(b.left + 1, y + 0.01, i, 0.8, 0.02, 0.085, steel)
      box(b.right - 1, y + 0.01, i, 0.8, 0.02, 0.085, steel)
    }
  }
  function equipment(b: Box) {
    const { x, d, y, w, h, l, top } = b
    contact(x, y, d, w + 1.5, l + 1.6)
    box(x, y + 0.16, d, w + 0.24, 0.32, l + 0.28, dark)
    box(x, y + h / 2, d, w, h, l, 0xd5dfeb)
    box(x, top, d, w + 0.22, 0.12, l + 0.21, white)
    if (b.kind === 'unit') {
      for (let j = 0; j < 2; j++) {
        const z = d - 1.05 + j * 2.1
        rod([x, top, z], [x, top + 0.08, z], 0.89, dark)
        for (let i = -7; i <= 7; i++)
          box(x + i * 0.11, top + 0.09, z, 0.03, 0.03, Math.sqrt(0.8 - (i * 0.11) ** 2) * 2, steel)
      }
      for (const s of [-1, 1]) {
        box(x, y + 0.93, d + (s * l) / 2, w - 0.32, 1.06, 0.033, black)
        for (let i = 0; i < 10; i++)
          box(x, y + 0.47 + i * 0.105, d + s * (l / 2 + 0.035), w - 0.36, 0.044, 0.07, steel)
        for (let i = 0; i < 10; i++)
          box(x + s * (w / 2 + 0.02), y + 0.47 + i * 0.105, d, 0.05, 0.055, l - 0.41, dark)
      }
    } else {
      box(x, y + 1.36, b.near, 1.67, 2.72, 0.1, dark)
      box(x, y + 1.31, b.near - 0.06, 1.5, 2.62, 0.1, red)
      box(x + 0.5, y + 1.2, b.near - 0.17, 0.34, 0.08, 0.12, white)
      box(x, y + 3.09, b.near - 0.05, 1.1, 0.17, 0.23, dark)
      for (let i = 0; i < 4; i++) box(x - w / 2 + i * 1.23, y + 2, d, 0.03, h, l + 0.03, steel)
      for (const s of [-1, 1]) {
        box(x + (s * w) / 2, y + 2.55, d, 0.06, 1.6, l * 0.6, dark)
        for (let j = 0; j < 11; j++)
          box(x + s * (w / 2 + 0.04), y + 1.82 + j * 0.147, d, 0.12, 0.065, l * 0.6, steel)
      }
      mast(x, top, d, 8)
    }
  }
  // Stencilled numbers make each checkpoint identifiable from the roof.
  for (const [i, c] of checks.entries()) {
    const paint = document.createElement('canvas')
    paint.width = 512
    paint.height = 320
    const ink = paint.getContext('2d')!
    ink.fillStyle = '#3e5976'
    ink.font = 'italic 900 275px Arial'
    ink.textAlign = 'center'
    ink.fillText('0' + (i + 1), 256, 252)
    const map = new T.CanvasTexture(paint)
    map.anisotropy = 8
    map.colorSpace = T.SRGBColorSpace
    const stamp = new T.Mesh(
      flat,
      new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.57, depthWrite: false }),
    )
    stamp.rotation.x = -Math.PI / 2
    stamp.position.set(c.x, c.y + 0.022, -c.d - 4.8)
    stamp.scale.set(3.6, 2.25, 1)
    scene.add(stamp)
    for (const s of [-1, 1]) {
      box(c.x + s * 2.02, c.y + 0.016, c.d + 4.78, 0.075, 0.02, 1.45, steel)
      for (let j = 0; j < 3; j++)
        box(c.x + s * 2.27, c.y + 0.015, c.d + 4.36 + j * 0.4, 0.24, 0.02, 0.076, steel)
    }
  }
  for (const b of solids) {
    const { kind, x, d, y, w, l, h, top } = b
    if (kind === 'roof') roof(b)
    if (kind === 'hut' || kind === 'unit') equipment(b)
    if (kind === 'rail') {
      for (let i = 0; i <= Math.ceil(l / 2); i++) {
        const z = b.near + (l * i) / Math.ceil(l / 2)
        box(x, y + 0.51, z, 0.071, 1.02, 0.071, steel)
        box(x, y + 0.082, z, 0.25, 0.164, 0.25, dark)
      }
      for (const dy of [0.48, 1.02])
        rod([x, y + dy, b.near], [x, y + dy, b.far], 0.045, dy > 1 ? white : steel)
    }
    if (kind === 'bridge') {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++)
          box(x + s * (w / 2 + 0.2 * i), top + 0.019, b.near - 0.5 - 0.77 * i, 0.18, 0.025, 0.45, red)
      }
      box(x, y + h / 2, d, w, h, l, steel)
      for (let i = b.near; i < b.far; i += 0.38) box(x, top, i, w, 0.028, 0.047, dark)
      for (const s of [-1, 1]) box(x + s * (w / 2 - 0.13), top, d, 0.26, 0.08, l, red)
    }
    if (kind === 'vault') {
      contact(x, y, d, w + 1.3, l + 1)
      box(x, y + h / 2, d, w, h, l, red)
      for (const side of [-1, 1]) {
        box(x, top - 0.12, d + side * l * 0.5, w, 0.035, 0.04, wine)
        box(x, y + 0.13, d + side * l * 0.5, w, 0.15, 0.06, wine)
      }
      for (let i = -1; i <= 1; i++)
        for (const s of [-1, 1])
          rod(
            [x + i * 2, y + 0.79, b.near - 0.018],
            [x + i * 2 + s * 0.36, y + 0.53, b.near - 0.018],
            0.077,
            white,
            false,
            false,
          )
      for (const s of [-1, 1]) box(x + s * (w * 0.5 - 0.13), y + h / 2, d, 0.11, h + 0.04, l + 0.06, dark)
    }
    if (kind === 'duct') {
      contact(x, y - 1.12, d, w, l + 1)
      box(x, y + h / 2, d, w, h, l, 0xc3cede)
      box(x, y + 0.28, d, w, 0.56, l + 0.09, red)
      box(x, y + 1.38, b.near, w - 0.52, 1.32, 0.03, dark)
      for (let j = 0; j < 10; j++) box(x, y + 0.79 + j * 0.129, b.near - 0.06, w - 0.5, 0.06, 0.12, steel)
      for (let j = -2; j <= 2; j++) {
        box(x + j * 2.72, y + 1.4, b.near - 0.06, 0.085, 1.48, 0.12, white)
        for (const s of [-1, 1])
          rod(
            [x + j * 2.72, y + 0.13, b.near - 0.065],
            [x + j * 2.72 + s * 0.38, y + 0.4, b.near - 0.065],
            0.087,
            white,
            false,
            false,
          )
      }
      for (let i = -1; i <= 1; i++)
        rod([x + i * 0.45, top + 0.18, b.near], [x + i * 0.45, top + 0.18, b.far], 0.165, red)
    }
    if (kind === 'post') box(x, y + h / 2, d, w, h, l, red)
    if (kind === 'wall') {
      box(x, y + h / 2, d, w, h, l, white)
      box(x, top - 2.5, d, w + 0.02, 3.9, l + 0.02, red)
      for (let z = b.near + 0.8; z < b.far; z += 2.25) {
        box(x, top - 2.5, z, w + 0.06, 3.9, 0.038, wine)
        for (const s of [-1, 1])
          for (const sign of [-1, 1])
            rod(
              [x + s * 0.78, top - 2.6, z + 1.35],
              [x + s * 0.78, top - 2.6 + sign * 0.81, z + 0.74],
              0.17,
              white,
              false,
              false,
            )
      }
    }
  }
  for (const pad of pads) {
    const { y, d } = pad
    const wall = walls.find((w) => w.d === d)
    const x = pad.x - (wall?.side ?? 0) * 0.65
    // Aluminium launch plates with inset rivets and twin painted chevrons.
    contact(x, y, d - 1.94, 4.65, 4.25)
    box(x, y + 0.035, d - 1.97, 3.86, 0.07, 3.94, wine)
    box(x, y + 0.073, d - 1.97, 3.79, 0.036, 3.93, red)
    // Recessed drainage channels and painted alignment ticks.
    for (const side of [-1, 1]) {
      if (wall && side === wall.side) continue
      const px = x + side * 2.26
      box(px, y + 0.013, d - 2.12, 0.35, 0.02, 3.8, dark)
      for (let i = 0; i < 38; i++) box(px, y + 0.026, d - i * 0.1 - 0.27, 0.33, 0.01, 0.041, steel)
      for (let i = 0; i < 4; i++) box(x + side * 1.74, y + 0.012, d - 4.5 - i * 0.46, 0.22, 0.022, 0.16, red)
    }
    for (const s of [-1, 1]) {
      box(x + s * 1.79, y + 0.094, d - 1.97, 0.027, 0.008, 3.86, wine)
      for (let i = 0; i < 5; i++)
        rod(
          [x + s * 1.837, y + 0.091, d - 0.18 - i * 0.89],
          [x + s * 1.837, y + 0.097, d - 0.18 - i * 0.89],
          0.023,
          steel,
        )
      for (const z of [d - 0.85, d - 1.8]) {
        const geometry = new T.BufferGeometry()
        geometry.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            [
              x,
              y + 0.1,
              -z,
              x + s * 1.03,
              y + 0.1,
              -z + 0.57,
              x + s * 1.03,
              y + 0.1,
              -z + 1,
              x,
              y + 0.1,
              -z,
              x + s * 1.03,
              y + 0.1,
              -z + 1,
              x,
              y + 0.1,
              -z + 0.43,
            ],
            3,
          ),
        )
        const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: white, side: T.DoubleSide }))
        scene.add(mesh)
      }
    }
  }
  for (const { side, x, y, d } of walls) {
    label('WALL RUN', x + side * 1.52, y + 2.46, d - 6.04, 1.47, 0.57, '#ee1022')
  }
  for (const [i, p] of checks.entries()) {
    const b = roofs.find((r) => r.near === p.d - 5)!
    label('0' + (i + 1) + '    /    ' + p.name.toUpperCase(), b.x, b.top - 1.77, b.near, 9, 1.82, '#263952')
    for (const s of [-1, 1]) {
      box(b.x, b.top + 0.007, p.d - 3.5 + s * 0.12, b.w, 0.012, 0.066, steel)
    }
  }
  label('F I N I S H', 0, 3.7, finish - 0.36, 8, 0.6, '#f20d24')
  for (let i = -10; i < 10; i++)
    for (let j = 0; j < 3; j++)
      box(i * 0.5 + 0.25, -0.986, finish + j * 0.5, 0.5, 0.023, 0.5, (i + j) % 2 ? white : red)

  // Fabric banners mark the start roof and landing edges.
  const flags: T.Mesh<T.PlaneGeometry>[] = []
  const cloth = document.createElement('canvas')
  cloth.width = 512
  cloth.height = 256
  const paint = cloth.getContext('2d')!
  paint.fillStyle = '#ff0d26'
  paint.fillRect(0, 0, 512, 256)
  paint.fillStyle = 'white'
  paint.transform(1, 0, -0.34, 1, 0, 0)
  for (let i = 0; i < 3; i++) paint.fillRect(211 + i * 66, 54, 45, 148)
  const print = new T.CanvasTexture(cloth)
  print.colorSpace = T.SRGBColorSpace
  print.anisotropy = 8
  const fabric = new T.MeshBasicMaterial({ map: print, side: T.DoubleSide })
  function flag(x: number, y: number, d: number, h: number, size: number) {
    box(x, y + 0.11, d, 0.53, 0.22, 0.53, dark)
    rod([x, y, d], [x, y + h, d], 0.042, steel)
    rod([x, y + h - 0.28, d], [x, y + h + 0.08, d], 0.052, red)
    const geometry = new T.PlaneGeometry(size, size * 0.57, 16, 3)
    geometry.translate(size / 2, -size * 0.285, 0)
    const flag = new T.Mesh(geometry, fabric)
    flag.position.set(x, y + h - 0.1, -d)
    flag.castShadow = true
    scene.add(flag)
    flags.push(flag)
  }
  flag(3.18, 2, 31.49, 4.45, 2.08)
  flag(-3.18, 2, 31.49, 3, 1.3)
  for (const s of [-1, 1]) flag(s * 6.6, -1, finish, 5.2, 1.9)
  for (const b of roofs.slice(1)) {
    if (b.near === 35.8) continue
    flag(b.right - 0.5, b.top, b.near + 0.5, 3, 1.55)
    flag(b.left + 0.5, b.top, b.near + 0.5, 3, 1.55)
  }
  // Red service lines beside the start, with anchor shoes and collars.
  for (let j = 0; j < 3; j++) {
    const x = 5 + j * 0.48
    rod([x, 2.39, 18], [x, 2.39, 31.9], 0.18, red)
    for (let i = 19; i < 32; i += 2.4) {
      box(x, 2.12, i, 0.52, 0.23, 0.27, dark)
      rod([x, 2.39, i], [x, 2.39, i + 0.11], 0.199, steel)
    }
  }
  for (const [key, pieces] of batches) {
    const mesh = new T.InstancedMesh(key.startsWith('pipe') ? tube : cube, solid, pieces.length)
    pieces.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(color))
    })
    mesh.castShadow = mesh.receiveShadow = !key.endsWith('city')
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
  return (time: number, camera: T.Camera) => {
    for (const flag of flags) {
      if (flag.position.distanceToSquared(camera.position) > 95 * 95) continue
      const p = flag.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i)
        p.setZ(
          i,
          x *
            (0.072 * Math.sin(x * 3 - time * 3 + flag.position.z) +
              0.019 * Math.sin(x * 7 + p.getY(i) * 3 - time * 5)) +
            0.16 * x,
        )
      }
      p.needsUpdate = true
      flag.geometry.computeVertexNormals()
    }
  }
}
