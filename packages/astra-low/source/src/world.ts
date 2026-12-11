import * as T from "three";
import { blocks, roofs, starts, finish } from "./course";
export const scene = new T.Scene(),
  sun = new T.DirectionalLight(0xfff4df, 2.35);
scene.fog = new T.FogExp2(0xbce3fa, 0.006);
scene.add(new T.HemisphereLight(0xe1f4ff, 0xa4bcdd, 1.85), sun, sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -36,
  right: 36,
  top: 36,
  bottom: -36,
  near: 1,
  far: 155,
});
sun.shadow.normalBias = 0.025;
sun.shadow.bias = -0.00025;
export const sky = new T.Mesh(
  new T.SphereGeometry(460, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
varying vec3 v;
void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
varying vec3 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(37.3,71.7)))*4375.3);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(v);float h=max(0.,d.y);
vec3 c=mix(vec3(.82,.94,1.),vec3(.018,.36,.79),smoothstep(0.,.58,h));
vec2 q=d.xz/(h+.05)*1.7;
float n=0.;float a=.5;for(int i=0;i<6;i++){n+=a*noise(q);q=q*2.09+12.;a*=.51;}
c=mix(c,vec3(1.),smoothstep(.50,.79,n)*.89*smoothstep(.01,.18,h));
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  }),
);
scene.add(sky);
let seed = 471;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const red = 0xff142a,
  white = 0xe6edf3,
  steel = 0x526b82,
  dark = 0x183147;
const batches = new Map<number, T.Matrix4[]>();
function box(
  x: number,
  y: number,
  s: number,
  w: number,
  h: number,
  d: number,
  color: number,
  rz = 0,
  rx = 0,
  ry = 0,
) {
  if (!batches.has(color)) batches.set(color, []);
  batches
    .get(color)!
    .push(
      new T.Matrix4().compose(
        new T.Vector3(x, y, -s),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
        new T.Vector3(w, h, d),
      ),
    );
}
function texture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
const roofMap = texture(512, 512, (c) => {
  c.fillStyle = "#e1e6eb";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 65000; i++) {
    c.fillStyle = random() < 0.5 ? "#2737510a" : "#ffffff35";
    c.fillRect(random() * 512, random() * 512, 2, 2);
  }
  c.strokeStyle = "#b0bfca";
  c.lineWidth = 3;
  c.strokeRect(0, 0, 512, 512);
});
const glass = texture(512, 1024, (c) => {
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 8; i++) {
      const x = i * 64,
        y = j * 64;
      c.fillStyle = "#22567b";
      c.fillRect(x, y, 64, 64);
      c.fillStyle = "rgba(159,224,255," + random() * 0.27 + ")";
      c.fillRect(x, y, 63, 61);
      c.fillStyle = "#123755";
      c.fillRect(x, y + 52, 64, 11);
      c.fillStyle = "#b5d5ea";
      c.fillRect(x, y + 61, 64, 3);
      c.fillRect(x, y, 2, 64);
      if (random() < 0.15) {
        c.fillStyle = "#cfe6ec77";
        c.fillRect(x, y, 62, random() * 42);
      }
    }
});
const cube = new T.BoxGeometry();
function batch(matrices: T.Matrix4[], mat: T.Material, cast = true) {
  const mesh = new T.InstancedMesh(cube, mat, matrices.length);
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  scene.add(mesh);
}
const towers: T.Matrix4[] = [];
function tower(x: number, s: number, y: number, w: number, d: number) {
  towers.push(
    new T.Matrix4().makeScale(w, y + 96, d).setPosition(x, (y - 96) / 2, -s),
  );
  box(x, y, s, w + 0.6, 0.65, d + 0.6, white);
  box(x, y + 1.4, s, w * 0.56, 2.6, d * 0.58, 0xbfcfdc);
  if (random() < 0.45) box(x, y + 6, s, 0.23, 12, 0.23, steel);
  if (random() < 0.5)
    for (const i of [-1, 1])
      box(x + i * w * 0.46, (y - 96) / 2, s, 0.82, y + 96, d + 0.2, white);
  else
    for (let j = 1; j < 7; j++)
      box(x, y - j * 6, s, w + 0.3, 0.68, d + 0.3, 0xc1d4e5);
}
for (let s = -130; s < 780; s += 32)
  for (let i = -7; i <= 7; i++) {
    if (!i && s < 624 && s > -32) continue;
    const w = 13 + random() * 13;
    tower(
      i * 31 + random() * 6 - 3,
      s + random() * 6,
      Math.abs(i) === 1 ? random() * 43 - 28 : random() * 101 - 28,
      w,
      15 + random() * 12,
    );
  }
const windows = new T.MeshPhongMaterial({
  map: glass,
  shininess: 24,
  specular: 0x699bbc,
});
windows.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <map_fragment>",
    `#include <map_fragment>
diffuseColor.rgb+=vec3(.23,.51,.72)*smoothstep(-.12,.8,-normalize(vViewPosition).y)*.8;`,
  );
};
batch(towers, windows, false);
function sign(
  text: string,
  x: number,
  y: number,
  s: number,
  w: number,
  h: number,
) {
  const map = texture(512, 128, (c) => {
    c.fillStyle = "white";
    c.textAlign = "center";
    c.font = "italic 900 94px Arial";
    c.fillText(text, 256, 98, 490);
  });
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true }),
  );
  m.position.set(x, y, -s);
  scene.add(m);
}
for (const { x, y, s, w, h, d, kind } of blocks) {
  if (kind === "roof") {
    const map = roofMap.clone();
    map.repeat.set(w / 3, d / 3);
    const floor = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshLambertMaterial({ map }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(x, y + 40, -s);
    floor.receiveShadow = true;
    scene.add(floor);
    box(x, y - 0.03, s, w, h - 0.04, d, 0xc1d4de);
    for (let j = 0; j < 12; j++)
      box(x, y + 38 - j * 3.7, s, w + 0.08, 2, d + 0.08, 0x285475);
    continue;
  }
  box(
    x,
    y,
    s,
    w,
    h,
    d,
    ["vault", "wall", "gate", "duct", "marker"].includes(kind) ? red : white,
  );
  if (kind === "ac" || kind === "room") {
    for (let j = 0; j < 14; j++)
      box(x, y - 0.48 + j * 0.073, s - d / 2 - 0.02, 1.56, 0.049, 0.06, dark);
    box(x, y + h / 2, s, w + 0.15, 0.12, d + 0.15, steel);
    if (kind === "room") box(x, y - 0.6, s - 3.1, 1.5, 2.8, 0.2, red);
  }
  if (kind === "vault" || kind === "duct") {
    for (const i of [-1, 1])
      box(i * (w / 2 - 0.3), y, s, 0.09, h + 0.04, d + 0.04, steel);
    sign(
      kind === "vault" ? "\u2191  \u2191  \u2191" : "\u2193  \u2193  \u2193",
      0,
      y,
      s - d / 2 - 0.02,
      2,
      0.65,
    );
  }
  if (kind === "wall")
    for (let j = -10; j <= 10; j += 2)
      for (const i of [-1, 1])
        box(
          x - Math.sign(x) * 0.36,
          1.7 + i * 0.25,
          s + j,
          0.025,
          0.1,
          0.85,
          white,
          0,
          i * 0.64,
        );
}
for (const [a, b, y, w] of roofs) {
  if (w < 4) continue;
  for (const i of [-1, 1]) {
    for (let j = a + 1; j < b - 2; j += 3)
      box(i * (w / 2 - 0.14), y + 0.68, j, 0.065, 1.24, 0.065, steel);
    for (const h of [0.75, 1.28])
      box(
        i * (w / 2 - 0.14),
        y + h,
        (a + b) / 2,
        0.062,
        0.06,
        b - a - 0.8,
        steel,
      );
  }
  if (b === 600 || b === 218) continue;
  box(0, y + 0.012, b - 1, 3.6, 0.024, 2, red);
  for (let j = 0; j < 3; j++)
    for (const i of [-1, 1])
      box(
        0.39 * i,
        y + 0.025,
        b - 3 - j * 0.7,
        0.94,
        0.025,
        0.16,
        red,
        0,
        0,
        -i * 0.53,
      );
}
for (const [i, s] of starts.entries()) {
  sign("0" + (i + 1), -3.7, 3, s + 4.91, 1.26, 0.7);
}
sign("FINISH", 0, 4, finish - 0.32, 4, 0.72);
for (let i = 0; i < 12; i++)
  for (let j = 0; j < 2; j++)
    box(
      i * 0.46 - 2.53,
      0.012,
      finish + j * 0.46,
      0.46,
      0.025,
      0.46,
      (i + j) % 2 ? dark : white,
    );
// Lattice cranes punctuate the skyline.
for (const [x, s] of [
  [11, 23],
  [-26, 98],
  [23, 245],
  [-15, 346],
  [20, 530],
]) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) box(x + i, -10, s + j, 0.19, 60, 0.19, red);
  for (let j = -30; j < 19; j += 2)
    for (const i of [-1, 1]) {
      box(x, j, s + i, 0.14, 2.82, 0.14, red, (Math.PI / 4) * (j % 4 ? 1 : -1));
      box(x + i, j, s, 0.14, 2.82, 0.14, red, 0, Math.PI / 4);
    }
  for (const h of [15, 16.4]) box(x + 5, h, s, 32, 0.19, 1.1, red);
  for (let j = -10; j < 21; j++)
    box(x + j, 15.7, s, 0.13, 1.8, 0.13, red, j % 2 ? 0.62 : -0.62);
  box(x + 10, 18.2, s, 20.4, 0.07, 0.07, dark, -0.18);
  box(x + 17, 10, s, 0.06, 10, 0.06, dark);
  box(x + 17, 5, s, 0.46, 0.68, 0.4, red);
  box(x - 8, 14, s, 4, 2, 2, steel);
}
for (const [color, ms] of batches)
  batch(
    ms,
    new T.MeshLambertMaterial({
      color,
      emissive: color === red ? 0x89000c : 0,
    }),
  );
