export const stages = [
  "Launch deck",
  "Skyline gaps",
  "Air exchange",
  "East traverse",
  "Cross current",
  "Final sprint",
];
export const starts = [0, 80, 180, 270, 360, 480];
export const finish = 582;
export type Block = {
  x: number;
  s: number;
  y: number;
  w: number;
  d: number;
  h: number;
  kind: string;
};
export const blocks: Block[] = [];
export function solid(
  x: number,
  y: number,
  s: number,
  w: number,
  h: number,
  d: number,
  kind: string,
) {
  blocks.push({ x, y, s, w, h, d, kind });
}
export const roofs = [
  [-12, 33, 0, 16],
  [36, 76, 0, 13],
  [80, 105, 0, 12],
  [110, 136, 0.6, 9],
  [142, 174, 0, 11],
  [180, 218, 0, 9],
  [218, 234, 0, 2.8],
  [234, 265, 0, 9],
  [270, 303, 0, 10],
  [318, 355, 0, 11],
  [360, 394, 0, 10],
  [400, 432, 0.5, 10],
  [447, 475, 0, 10],
  [480, 505, 0, 12],
  [511, 535, 0.45, 9],
  [541, 561, 0, 8],
  [567, 600, 0, 15],
];
for (const [a, b, y, w] of roofs) {
  solid(0, y - 40, (a + b) / 2, w, 80, b - a, "roof");
  if (w > 5) {
    for (const side of [-1, 1]) {
      solid(
        side * (w / 2 - 0.13),
        y + 0.16,
        (a + b) / 2,
        0.26,
        0.32,
        b - a,
        "rim",
      );
      if (w >= 10)
        solid(side * (w / 2 - 1.45), y + 0.72, a + 8, 1.9, 1.44, 3, "ac");
    }
  }
}
for (const s of starts) solid(-3.7, 2, s + 5, 1.45, 4, 0.15, "marker");
for (const s of [13, 65, 376, 459, 493])
  solid(0, 0.55, s, 6, 1.1, 0.75, "vault");
for (const s of [49, 195, 210, 248, 388, 421]) {
  const y = s === 421 ? 0.5 : 0;
  solid(0, y + 2.15, s, s === 49 ? 13 : 10, 2.1, 2.5, "duct");
  for (const i of [-1, 1]) solid(i * 3.6, y + 0.55, s, 1, 1.1, 2.5, "support");
}
for (const [s, i] of [
  [303, 1],
  [432, -1],
])
  solid(i * 1.65, -1, s + 7.5, 0.7, 12, 24, "wall");
for (const i of [-1, 1]) solid(i * 3, 2, finish, 0.48, 4, 0.6, "gate");
solid(0, 4, finish, 6.5, 0.8, 0.6, "gate");
solid(5.5, 2, 593, 4, 4, 6, "room");
