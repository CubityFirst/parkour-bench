// Coordinates are metres. Distance d increases along the route (world -Z).
export type Kind = 'roof' | 'bridge' | 'rail' | 'unit' | 'vault' | 'duct' | 'wall' | 'post' | 'hut' | 'pipes'
export type Box = {
  x: number
  d: number
  y: number
  w: number
  l: number
  h: number
  left: number
  right: number
  near: number
  far: number
  top: number
  kind: Kind
}
export const solids: Box[] = []
export const roofs: Box[] = []
export const pads: { x: number; d: number; y: number }[] = []
export const checks: { x: number; d: number; y: number; name: string }[] = []
export const walls: { side: number; x: number; d: number; y: number; end: number }[] = []
function box(kind: Kind, x: number, d: number, y: number, w: number, l: number, h: number) {
  const b = {
    kind,
    x,
    d,
    y,
    w,
    l,
    h,
    left: x - w / 2,
    right: x + w / 2,
    near: d - l / 2,
    far: d + l / 2,
    top: y + h,
  }
  solids.push(b)
  return b
}
let deck: Box
function roof(start: number, end: number, x: number, y: number, width: number, exit?: number) {
  deck = box('roof', x, (start + end) / 2, y - 92, width, end - start, 92)
  roofs.push(deck)
  if (exit !== undefined) pads.push({ x: exit, d: end, y })
}
function check(name: string, x = deck.x) {
  checks.push({ name, x, d: deck.near + 5, y: deck.top })
}
function rail(side: number, start: number, end: number) {
  box('rail', deck.x + side * (deck.w / 2 - 0.14), (start + end) / 2, deck.top, 0.21, end - start, 1.05)
}
function unit(side: number, d: number, hut = false) {
  box(
    hut ? 'hut' : 'unit',
    deck.x + side * (deck.w / 2 - (hut ? 2.45 : 1.9)),
    d,
    deck.top,
    hut ? 4.5 : 2.8,
    hut ? 7 : 4.4,
    hut ? 3.9 : 1.65,
  )
}
function hurdle(d: number, x = deck.x, w = 8) {
  box('vault', x, d, deck.top, w, 0.85, 1.12)
}
function vent(d: number, len = 3.2) {
  box('duct', deck.x, d, deck.top + 1.12, deck.w, len, 2.3)
  for (const s of [-1, 1]) box('post', deck.x + s * (deck.w / 2 - 0.6), d, deck.top, 1.2, len, 1.12)
}
function bridge(to: number, x: number, width = 3.4) {
  box('bridge', x, (to + deck.far) / 2, deck.top - 0.42, width, to - deck.far, 0.42)
}
function wall(side: number, end: number, x: number) {
  const d = deck.far,
    y = deck.top
  // The inner face sits just outside the centre of the take-off strip.
  box('wall', x + side * 1.52, (d + end) / 2 - 1, y - 24, 1.5, end - d + 10, 29)
  walls.push({ side, x, d, y, end })
}

// First light
roof(-6, 32, 0, 2, 21, 0)
check('First light')
unit(-1, 6, true)
unit(1, 14)
rail(-1, 12, 31)
rail(1, -4, 21)
hurdle(13, 0, 9)
box('pipes', 5.48, 24.95, 2, 1.36, 13.9, 0.57)
roof(35.8, 82, 0, 0, 17, -2)
unit(1, 45)
rail(-1, 38, 55)
vent(60)
unit(-1, 70)
rail(1, 66, 80)

// Across the stepped office roofs, then over a maintenance bridge.
roof(87, 117, -3, 0, 15, -6)
check('Sky gardens', -2)
rail(1, 90, 115)
unit(1, 102, true)
unit(-1, 96)
roof(122.6, 145, -8, 0.35, 12, -7)
rail(-1, 124, 141)
unit(-1, 135)
roof(151, 174, -4, -0.6, 14)
unit(1, 161)
rail(-1, 153, 173)
bridge(192, -1)
roof(192, 212, 0, -0.6, 13, 2)
rail(-1, 193, 209)
unit(-1, 201)

// Mechanical district
roof(217, 279, 3, -0.6, 15, 5)
check('Air exchange', 2)
rail(1, 220, 231)
unit(-1, 226)
vent(236)
vent(251, 4)
vent(266)
rail(-1, 243, 263)
unit(1, 258)
roof(284, 311, 5, -1, 12)
unit(-1, 294)
bridge(327, 5, 3)

// Left wall
roof(327, 355, 5, -1, 13, 5)
check('The divide')
unit(1, 339)
rail(-1, 329, 346)
wall(-1, 368.8, 5)
roof(368.8, 404, 7, -1, 15, 9)
rail(1, 371, 401)
unit(-1, 389, true)
hurdle(390, 8, 7)
roof(409, 432, 9, -1, 12, 9)
rail(1, 412, 428)
unit(-1, 422)

// Switch to the right wall
roof(437.7, 482, 8, -1, 14, 6)
check('Overdrive', 9)
hurdle(455, 8, 11)
unit(1, 467, true)
rail(-1, 439, 470)
wall(1, 496.2, 6)
roof(496.2, 548, 4, -1, 16, 1)
unit(-1, 505)
vent(516)
hurdle(534, 2, 10)
rail(1, 522, 546)
roof(554, 575, 0, -0.5, 13, 0)
rail(-1, 555, 573)
unit(1, 563)

// Home straight
roof(580, 609, 0, -0.5, 14, -2)
check('Home straight')
unit(1, 595, true)
rail(-1, 582, 606)
roof(615, 636, -3, -0.8, 11, -3)
rail(1, 617, 635)
roof(641.6, 660, -3, -0.8, 11, -1)
rail(-1, 644, 658)
roof(666, 711, 0, -1, 19)
unit(-1, 679)
unit(1, 683)
rail(1, 668, 706)
rail(-1, 669, 700)
export const finish = 695
for (const s of [-1, 1]) box('post', s * 5.25, finish, -1, 0.5, 0.7, 5)
box('post', 0, finish, 3.4, 10.5, 0.7, 0.6)

// Index by longitudinal slice. Include neighbouring slices for swept queries.
const bins = new Map<number, Box[]>()
for (const b of solids)
  for (let i = Math.floor((b.near - 5) / 12); i <= Math.floor((b.far + 5) / 12); i++) {
    if (!bins.has(i)) bins.set(i, [])
    bins.get(i)!.push(b)
  }
export const nearby = (d: number) => bins.get(Math.floor(d / 12)) ?? []
