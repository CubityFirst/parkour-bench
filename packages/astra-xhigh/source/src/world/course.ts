// Course coordinates are in metres. The running direction (s) is world -Z.
export type Point = { x: number; y: number; s: number }
export type Kind = 'roof' | 'bridge' | 'wall' | 'vault' | 'vent' | 'block' | 'rail'
export interface Solid extends Point {
  w: number
  d: number
  bottom: number
  kind: Kind
  // y is the top of the solid, x and s are its centre.
  l: number
  r: number
  a: number
  b: number
}
export type Deck = Solid & { launch?: number }
export type Gate = Point & { name: string }
export const gates: Gate[] = [
  { x: 0, s: 0, y: 0, name: 'First light' },
  { x: 0, s: 90, y: 0, name: 'Sky bridges' },
  { x: 14, s: 202, y: -1.2, name: 'Underpass' },
  { x: 8, s: 327, y: -1.6, name: 'Wall ride' },
  { x: 12, s: 444, y: -2, name: 'Cross current' },
  { x: 0, s: 572, y: -0.5, name: 'Home stretch' },
]
export const finish = { x: -12, s: 680, y: -1.5 }
export const decks: Deck[] = []
export const solids: Solid[] = []
export const obstacles: Solid[] = []
export const rails: Solid[] = []
export const units: Solid[] = []
export const towers: Solid[] = []
export const walls: Solid[] = []
export const slides: Solid[] = []

function box(kind: Kind, x: number, y: number, s: number, w: number, h: number, d: number) {
  const box: Solid = {
    kind,
    x,
    y,
    s,
    w,
    d,
    bottom: y - h,
    l: x - w / 2,
    r: x + w / 2,
    a: s - d / 2,
    b: s + d / 2,
  }
  solids.push(box)
  return box
}

function roof(start: number, end: number, x: number, y: number, w: number, launch?: number) {
  decks.push({ ...box('roof', x, y, (start + end) / 2, w, 100, end - start), launch })
}
function bridge(start: number, end: number, x: number, y: number) {
  decks.push(box('bridge', x, y, (start + end) / 2, 3.8, 0.48, end - start))
}
function hurdle(x: number, s: number, y: number, w = 5) {
  obstacles.push(box('vault', x, y + 1.03, s, w, 1.03, 0.65))
}
function vent(x: number, s: number, y: number, w: number) {
  const tunnel = box('vent', x, y + 2.55, s, w, 1.39, 2.8)
  slides.push(tunnel)
  obstacles.push(tunnel)
  for (const side of [-1, 1]) {
    const width = (w - 5.4) / 2
    obstacles.push(box('block', x + side * (2.7 + width / 2), y + 1.16, s, width, 1.16, 2.8))
  }
}
function wall(x: number, s: number, y: number, side: number) {
  // Keep both approaches flush with the painted take-off strip.
  const surface = box('wall', x + side * 1.75, y + 4.8, s + 8.5, 1.2, 18, 29)
  walls.push(surface)
  obstacles.push(surface)
}

// 01 | a broad runway, forgiving first gap and one practice duct
roof(-13, 34, 0, 0, 22, 0)
hurdle(0, 15, 0)
roof(37.6, 75, 0, 0, 16)
vent(0, 56, 0, 16)
bridge(75, 87, 0, 0)

// 02 | successive offset landings
roof(87, 113, 0, 0, 18, 1.5)
roof(118.4, 136, 3, -0.8, 13, 6)
roof(140.8, 160, 9, -0.3, 13, 10)
roof(165.8, 188, 12, -1.2, 16)
bridge(188, 199, 14, -1.2)

// 03 | alternate sliding lines through a plant room
roof(199, 278, 14, -1.2, 18, 12)
vent(14, 220, -1.2, 18)
vent(11.8, 240, -1.2, 13.6)
vent(15.5, 260, -1.2, 15)
roof(282.5, 310, 10, -1.6, 17)
bridge(310, 324, 8, -1.6)

// 04 | left wall, then a long rooftop jump
roof(324, 354, 8, -1.6, 16, 8)
wall(8, 354, -1.6, -1)
roof(368.5, 401, 9, -2, 16, 10)
roof(406.4, 430, 12, -2, 16)
bridge(430, 441, 12, -2)

// 05 | chain a vault, leap, slide, right wall, vault and mantle
roof(441, 474, 12, -2, 18, 8)
hurdle(12, 456, -2, 7)
roof(478.6, 517, 6, -1.7, 17, 4)
vent(6, 492, -1.7, 17)
wall(4, 517, -1.7, 1)
roof(531.5, 559, 3, -2.4, 15)
hurdle(3, 545, -2.4, 7)
roof(559, 569, 2, -0.5, 14)

// 06 | downhill sprint to the timing gate
roof(569, 600, 0, -0.5, 18, -2)
roof(605.4, 620, -4, -0.8, 14, -6)
roof(625.2, 644, -9, -1, 13, -10)
roof(649.7, 695, -12, -1.5, 21)

for (const gate of [...gates.slice(1), finish]) {
  const halfWidth = gate === finish ? 6 : 4
  const height = gate === finish ? 6 : 4.65
  for (const side of [-1, 1]) {
    box('block', gate.x + side * halfWidth, gate.y + height, gate.s, 0.35, height, 0.5)
  }
  box('block', gate.x, gate.y + height, gate.s, halfWidth * 2, 0.97, 0.48)
}

// Equipment and safety rails share the same dimensions with rendering and collision.
for (const deck of decks) {
  const { l, r, y, a, b, d, kind } = deck
  const walkway = kind === 'bridge'
  const railLength = walkway ? d : d - 3
  for (const side of [-1, 1]) {
    const edge = side === -1 ? l : r
    const railHeight = walkway || (a + 1.5) % 4 < 1.6 ? 1.08 : 0.32
    rails.push(
      box(
        'rail',
        edge - side * 0.085,
        y + railHeight,
        (a + b) / 2,
        walkway ? 0.13 : 0.21,
        railHeight,
        railLength,
      ),
    )
    if (walkway || d < 17) continue
    const x = edge - side * 1.85
    const depth = d > 24 ? 4.5 : 2.45
    const s = side === -1 ? a + d * 0.33 : a + d * 0.68
    const busy = obstacles.some(
      (o) => o.a < s + depth && o.b > s - depth && o.l < x + 1.5 && o.r > x - 1.5,
    )
    if (!busy) units.push(box('block', x, y + 1.42, s, 2.35, 1.42, depth))
  }
}
for (const [x, s, y, w, d, h] of [
  [-8, 19, 0, 5.4, 8, 5.2],
  [8, -6, 0, 4.8, 6, 4],
  [5.8, 66, 0, 4, 7, 4.5],
  [-5.8, 103, 0, 5.2, 6, 4.8],
  [8.2, 180, -1.2, 5, 7, 4.6],
  [20.1, 232, -1.2, 5, 6, 5],
  [4, 303, -1.6, 4, 6, 3.8],
  [14.1, 383, -2, 5.2, 7.5, 4.2],
  [17.6, 465, -2, 5.4, 6, 5],
  [6, 592, -0.5, 5.2, 8, 4.5],
  [-19, 665, -1.5, 5, 7.5, 5],
])
  towers.push(box('block', x, y + h, s, w, h, d))

// Keep units clear of the larger rooftop access structures.
for (const unit of [...units]) {
  if (towers.some((t) => t.l < unit.r && t.r > unit.l && t.a < unit.b + 1.25 && t.b > unit.a)) {
    units.splice(units.indexOf(unit), 1)
    solids.splice(solids.indexOf(unit), 1)
  }
}

// A short index along the course keeps collision candidates local to each step.
const bins = new Map<number, Solid[]>()
for (const solid of solids) {
  for (let i = Math.floor((solid.a - 5) / 12); i <= Math.floor((solid.b + 5) / 12); i++) {
    if (!bins.has(i)) bins.set(i, [])
    bins.get(i)!.push(solid)
  }
}
export const nearby = (s: number) => bins.get(Math.floor(s / 12)) ?? []

// Control points for red deck markings and the preferred racing line.
export const route: [number, number][] = [
  [0, 0],
  [15, 0],
  [34, 0],
  [56, 0],
  [81, 0],
  [90, 0],
  [113, 1.5],
  [120, 3],
  [136, 6],
  [145, 8.6],
  [160, 10],
  [171, 12],
  [189, 14],
  [202, 14],
  [220, 14],
  [240, 11.8],
  [260, 15.5],
  [278, 12],
  [287, 10],
  [310, 8],
  [327, 8],
  [354, 8],
  [370, 8],
  [401, 10],
  [416, 12],
  [444, 12],
  [456, 12],
  [474, 8],
  [482, 6],
  [492, 6],
  [508, 4],
  [517, 4],
  [533, 4],
  [545, 3],
  [559, 2],
  [572, 0],
  [600, -2],
  [606, -4],
  [620, -6],
  [627, -9],
  [644, -10],
  [653, -12],
  [680, -12],
]
export function lane(s: number) {
  for (let i = 1; i < route.length; i++) {
    const [end, x] = route[i]
    if (end >= s) {
      const [start, prev] = route[i - 1]
      return prev + (x - prev) * Math.max(0, (s - start) / (end - start))
    }
  }
  return finish.x
}
