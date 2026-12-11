import { Player } from "./src/player";
import { blocks, roofs } from "./src/course";
const p = new Player(),
  k = new Set(["KeyW", "ShiftLeft", "KeyE", "Space"]);
let walls = new Set<number>(),
  slides = new Set<number>(),
  last = 0;
for (let i = 0; i < 120 * 100; i++) {
  for (const [, b] of roofs)
    if (p.ground && b - p.s > 0 && b - p.s < 0.85) p.buffer = 0.12;
  for (const b of blocks)
    if (b.kind === "duct" && b.s - p.s < 2.9 && b.s - p.s > 2.8) k.add("slide");
  p.step(1 / 120, k);
  if (p.wall) walls.add(p.wall);
  if (p.slide) slides.add(p.cp);
  if (p.s < last) throw Error("fell at " + last);
  last = p.s;
  if (p.done) {
    console.log(i / 120, walls, slides, p.cp);
    break;
  }
}
if (!p.done || walls.size !== 2 || slides.size !== 3 || p.cp !== 5)
  throw Error(JSON.stringify(p));
