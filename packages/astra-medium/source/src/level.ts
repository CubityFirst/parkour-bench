// Course coordinates use positive distance down the route, rendered as -Z.
export type Block = {
  x: number
  s: number
  y: number
  w: number
  d: number
  h: number
  kind: string
}
export const blocks: Block[] = []
export const roofs: Block[] = []
export const gates = [0, 85, 195, 295, 390, 515, 620]
export const names = [
  'Launch district',
  'Sky steps',
  'Air exchange',
  'The divide',
  'Cross traffic',
  'Home stretch',
]
export const checkpoints: Block[] = []
function add(
  kind: string,
  x: number,
  s: number,
  y: number,
  w: number,
  d: number,
  h: number,
) {
  const b = { kind, x, s, y, w, d, h }
  blocks.push(b)
  return b
}
function roof(start: number, end: number, y: number, x = 0, w = 14) {
  const b = add('roof', x, (start + end) / 2, y, w, end - start, 85)
  roofs.push(b)
  if (gates.includes(start + 5)) checkpoints.push({ ...b, s: start + 5 })
  if (w > 8) {
    for (const side of [-1, 1]) {
      add('rail', x + side * (w / 2 - 0.15), b.s, y + 1, 0.12, b.d - 3, 1)
      if (b.d > 21)
        add(
          'ac',
          x + side * (w / 2 - 1.8),
          start + (side > 0 ? 0.64 : 0.33) * b.d,
          y + 1.5,
          2.25,
          3.8,
          1.5,
        )
    }
  }
}
function vault(s: number, y: number, x = 0) {
  add('vault', x, s, y + 1.18, 7, 0.85, 1.18)
}
function slide(s: number, y: number, x = 0) {
  add('duct', x, s, y + 3.1, 10, 2.7, 2)
  for (const side of [-1, 1])
    add('post', x + side * 4.65, s, y + 1.1, 0.7, 2.7, 1.1)
}
roof(-5, 17, 0)
roof(21, 54, 0)
vault(34, 0)
slide(47, 0)
roof(54, 65, 0, 0, 3)
roof(65, 75, 0)
roof(80, 104, 0)
roof(110, 134, 0.6, 3)
roof(140, 162, 0, -2)
roof(168, 184, -1)
roof(190, 240, -1)
slide(210, -1)
slide(229, -1)
roof(240, 252, -1, 3.2, 4)
roof(252, 284, -1)
slide(265, -1)
roof(290, 323, -1)
add('wall', -1.65, 331, -1 + 5, 1, 21, 10)
roof(339, 362, -1)
vault(351, -1)
roof(362, 379, -1, -3.2, 4)
roof(385, 414, -1)
vault(400, -1)
roof(420, 450, -0.5)
slide(432, -0.5)
add('wall', 1.65, 458, 4.5, 1, 21, 10)
roof(466, 504, -0.5)
vault(479, -0.5)
slide(495, -0.5)
roof(510, 536, -1)
roof(542, 563, -1, 2)
roof(569, 590, -1.4, -1)
roof(596, 633, -1.4)
// Full-height service equipment and the physical finish gantry.
add('mast', -4, 11.38, 12, 1.35, 1.62, 12)
for (const side of [-1, 1]) add('finishPost', side * 5, 620, 3.5, 0.55, 0.65, 5)
add('finishBeam', 0, 620, 4.1, 10.55, 0.65, 1.2)
export const hazards = blocks.filter((b) =>
  ['vault', 'duct', 'wall'].includes(b.kind),
)
export const end = (b: Block) => b.s + b.d / 2
export const start = (b: Block) => b.s - b.d / 2
export const gaps = roofs.filter(
  (b, i) => roofs[i + 1] && start(roofs[i + 1]) > end(b),
)
