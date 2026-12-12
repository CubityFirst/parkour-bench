import * as THREE from "three";
import { CollisionWorld } from "./CollisionWorld";
import { CheckpointSystem } from "./Checkpoints";
import { buildCity } from "./CityGenerator";

/* ------------------------------------------------------------------ */
/* Shared materials                                                    */
/* ------------------------------------------------------------------ */
function makeMaterials(): {
  whiteRoof: THREE.Material;
  whiteFacade: THREE.Material;
  glassFacade: THREE.Material;
  red: THREE.Material;
  redDark: THREE.Material;
  rail: THREE.Material;
  dark: THREE.Material;
  grating: THREE.Material;
  finishGate: THREE.Material;
} {
  const whiteRoof = new THREE.MeshStandardMaterial({
    color: 0xf1f4f8,
    roughness: 0.92,
    metalness: 0.02,
  });
  const whiteFacade = new THREE.MeshStandardMaterial({
    color: 0xeaeef3,
    roughness: 0.78,
    metalness: 0.04,
  });
  const glassFacade = new THREE.MeshStandardMaterial({
    color: 0x8db3d8,
    roughness: 0.14,
    metalness: 0.9,
    transparent: true,
    opacity: 0.52,
    envMapIntensity: 1.0,
  });
  const red = new THREE.MeshStandardMaterial({
    color: 0xea1c23,
    roughness: 0.45,
    metalness: 0.1,
    emissive: 0x240404,
    emissiveIntensity: 0.4,
  });
  const redDark = new THREE.MeshStandardMaterial({
    color: 0xb41318,
    roughness: 0.55,
    metalness: 0.1,
  });
  const rail = new THREE.MeshStandardMaterial({
    color: 0xbbc0c8,
    roughness: 0.6,
    metalness: 0.4,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x3b3f46,
    roughness: 0.75,
    metalness: 0.3,
  });
  const grating = new THREE.MeshStandardMaterial({
    color: 0x1b1e23,
    roughness: 0.9,
    metalness: 0.1,
  });
  const finishGate = new THREE.MeshStandardMaterial({
    color: 0xea1c23,
    roughness: 0.3,
    metalness: 0.2,
    emissive: 0x3a0303,
    emissiveIntensity: 0.9,
  });
  return { whiteRoof, whiteFacade, glassFacade, red, redDark, rail, dark, grating, finishGate };
}

/* ------------------------------------------------------------------ */
/* Primitive helpers                                                   */
/* ------------------------------------------------------------------ */
function addBoxVisual(
  scene: THREE.Scene,
  mat: THREE.Material,
  cx: number, cy: number, cz: number,
  sx: number, sy: number, sz: number,
  cast = true,
  receive = true,
  ry = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  m.position.set(cx, cy, cz);
  if (ry) m.rotation.y = ry;
  m.castShadow = cast;
  m.receiveShadow = receive;
  scene.add(m);
  return m;
}

function addBoxBetween(
  scene: THREE.Scene,
  mat: THREE.Material,
  x0: number, y0: number, z0: number,
  x1: number, y1: number, z1: number,
  cast = true,
  receive = true,
): THREE.Mesh {
  const sx = Math.abs(x1 - x0);
  const sy = Math.abs(y1 - y0);
  const sz = Math.abs(z1 - z0);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  return addBoxVisual(scene, mat, cx, cy, cz, sx, sy, sz, cast, receive);
}

function addTopCap(scene: THREE.Scene, mat: THREE.Material,
  x0: number, z0: number, x1: number, z1: number, topY: number, thickness = 0.12) {
  const sx = Math.abs(x1 - x0);
  const sz = Math.abs(z1 - z0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, thickness, sz), mat);
  m.position.set(cx, topY - thickness / 2 + 0.002, cz);
  m.castShadow = false;
  m.receiveShadow = true;
  scene.add(m);
}

/* ------------------------------------------------------------------ */
/* Rooftop helper                                                      */
/* ------------------------------------------------------------------ */
interface Rooftop {
  x0: number; x1: number; z0: number; z1: number; topY: number;
  bottomY: number;
}

function addRooftop(
  scene: THREE.Scene,
  world: CollisionWorld,
  mats: ReturnType<typeof makeMaterials>,
  r: Rooftop,
  options: { facade?: "white" | "glass"; rim?: boolean; rimRed?: boolean } = {},
): void {
  const facade = options.facade ?? "white";
  const rim = options.rim ?? true;
  // Collision: whole building solid
  world.addBox({
    min: new THREE.Vector3(r.x0, r.bottomY, r.z0),
    max: new THREE.Vector3(r.x1, r.topY, r.z1),
    solid: true,
    tag: "rooftop",
  });

  // Facade visual
  addBoxBetween(
    scene,
    facade === "glass" ? mats.glassFacade : mats.whiteFacade,
    r.x0, r.bottomY, r.z0,
    r.x1, r.topY - 0.04, r.z1,
    true, true,
  );

  // Rooftop top cap (flat white panel)
  addTopCap(scene, mats.whiteRoof, r.x0, r.z0, r.x1, r.z1, r.topY, 0.08);

  // Optional thin rim around top edge (visual only)
  if (rim) {
    const rimMat = options.rimRed ? mats.red : mats.dark;
    const rimH = 0.08;
    const rimT = 0.12;
    // front (z0 side)
    addBoxBetween(scene, rimMat, r.x0, r.topY, r.z0 - rimT, r.x1, r.topY + rimH, r.z0);
    // back
    addBoxBetween(scene, rimMat, r.x0, r.topY, r.z1, r.x1, r.topY + rimH, r.z1 + rimT);
    // left
    addBoxBetween(scene, rimMat, r.x0 - rimT, r.topY, r.z0, r.x0, r.topY + rimH, r.z1);
    // right
    addBoxBetween(scene, rimMat, r.x1, r.topY, r.z0, r.x1 + rimT, r.topY + rimH, r.z1);
  }
}

/* ------------------------------------------------------------------ */
/* Level-dressing helpers                                              */
/* ------------------------------------------------------------------ */

function addVaultCrate(
  scene: THREE.Scene, world: CollisionWorld, mats: ReturnType<typeof makeMaterials>,
  cx: number, cy: number, cz: number,
  sx: number, sy: number, sz: number,
): void {
  world.addFromCenter(cx, cy + sy / 2, cz, sx / 2, sy / 2, sz / 2, {
    vault: true, solid: true, tag: "vault",
  });
  // Red base + white top? Follow the ref: solid red with darker top.
  addBoxVisual(scene, mats.red, cx, cy + sy / 2, cz, sx, sy, sz, true, true);
  // top stripe
  addBoxVisual(scene, mats.redDark, cx, cy + sy + 0.015, cz, sx * 1.01, 0.03, sz * 1.01, false, true);
}

function addSlideBeam(
  scene: THREE.Scene, world: CollisionWorld, mats: ReturnType<typeof makeMaterials>,
  cx: number, cy: number, cz: number,
  sx: number, sy: number, sz: number,
): void {
  // Big solid ventilation duct that forces sliding
  world.addFromCenter(cx, cy + sy / 2, cz, sx / 2, sy / 2, sz / 2, {
    solid: true, tag: "slideCeiling",
  });
  addBoxVisual(scene, mats.whiteRoof, cx, cy + sy / 2, cz, sx, sy, sz, true, true);
  // Side stripes red (so player sees a "slide under here" hint)
  addBoxVisual(scene, mats.red, cx, cy + 0.08, cz + sz / 2 + 0.01, sx, 0.15, 0.02, false, false);
  addBoxVisual(scene, mats.red, cx, cy + 0.08, cz - sz / 2 - 0.01, sx, 0.15, 0.02, false, false);
}

function addWallRunWall(
  scene: THREE.Scene, world: CollisionWorld, mats: ReturnType<typeof makeMaterials>,
  x0: number, y0: number, z0: number,
  x1: number, y1: number, z1: number,
): void {
  // Solid collision with wallRun flag
  world.addBox({
    min: new THREE.Vector3(Math.min(x0, x1), y0, Math.min(z0, z1)),
    max: new THREE.Vector3(Math.max(x0, x1), y1, Math.max(z0, z1)),
    solid: true, wallRun: true, tag: "wallrun",
  });
  // Visual: white base with large red flat panel on the facing side
  const whiteMat = mats.whiteFacade;
  addBoxBetween(scene, whiteMat, Math.min(x0, x1), y0, Math.min(z0, z1),
    Math.max(x0, x1), y1, Math.max(z0, z1));
  // Red stripe along the running surface (visual only)
  const thickness = Math.abs(x1 - x0);
  const isXAligned = thickness < Math.abs(z1 - z0);
  if (isXAligned) {
    // Wall runs along z — red stripe on both X faces
    const cx = (x0 + x1) / 2;
    const zMin = Math.min(z0, z1), zMax = Math.max(z0, z1);
    const sz = zMax - zMin;
    const sh = 2.4;
    const cy = y0 + (y1 - y0) / 2;
    addBoxVisual(scene, mats.red, cx + 0.06, cy, (zMin + zMax) / 2, 0.06, sh, sz * 0.96, false, false);
    addBoxVisual(scene, mats.red, cx - 0.06, cy, (zMin + zMax) / 2, 0.06, sh, sz * 0.96, false, false);
  } else {
    const cz = (z0 + z1) / 2;
    const xMin = Math.min(x0, x1), xMax = Math.max(x0, x1);
    const sxw = xMax - xMin;
    const cy = y0 + (y1 - y0) / 2;
    addBoxVisual(scene, mats.red, (xMin + xMax) / 2, cy, cz + 0.06, sxw * 0.96, 2.4, 0.06, false, false);
    addBoxVisual(scene, mats.red, (xMin + xMax) / 2, cy, cz - 0.06, sxw * 0.96, 2.4, 0.06, false, false);
  }
}

function addACUnit(
  scene: THREE.Scene, world: CollisionWorld, mats: ReturnType<typeof makeMaterials>,
  cx: number, cy: number, cz: number,
  sx = 2.4, sy = 1.3, sz = 1.6,
): void {
  world.addFromCenter(cx, cy + sy / 2, cz, sx / 2, sy / 2, sz / 2, {
    solid: true, vault: true, tag: "acunit",
  });
  addBoxVisual(scene, mats.dark, cx, cy + sy / 2, cz, sx, sy, sz, true, true);
  // Grill stripes
  for (let i = 0; i < 4; i++) {
    const y = cy + 0.2 + i * (sy - 0.4) / 3;
    addBoxVisual(scene, mats.grating, cx, y, cz + sz / 2 + 0.005, sx * 0.88, 0.12, 0.01, false, false);
  }
}

function addGrating(
  scene: THREE.Scene, mats: ReturnType<typeof makeMaterials>,
  cx: number, cy: number, cz: number, sx: number, sz: number,
): void {
  addBoxVisual(scene, mats.grating, cx, cy + 0.01, cz, sx, 0.015, sz, false, true);
}

function addArrow(scene: THREE.Scene, mats: ReturnType<typeof makeMaterials>,
  cx: number, cy: number, cz: number, dirZ: number): void {
  // Simple chevron: three red stripes
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * 0.6 * -dirZ;
    const taper = 0.9 - i * 0.2;
    addBoxVisual(scene, mats.red, cx, cy + 0.015, cz + off, taper * 1.8, 0.015, 0.25, false, true);
  }
}

function addFlag(scene: THREE.Scene, mats: ReturnType<typeof makeMaterials>,
  cx: number, cy: number, cz: number, h = 2.2): void {
  // Pole
  addBoxVisual(scene, mats.rail, cx, cy + h / 2, cz, 0.05, h, 0.05, false, false);
  // Flag cloth (small red rectangle)
  addBoxVisual(scene, mats.red, cx + 0.45, cy + h - 0.3, cz, 0.9, 0.5, 0.02, false, false);
}

function addRamp(scene: THREE.Scene, mats: ReturnType<typeof makeMaterials>,
  cx: number, cy: number, cz: number, len = 3.5, w = 2.0, h = 1.1): void {
  // A visual-only red ramp wedge (skewed box). No collision; the player cannot climb it.
  const geom = new THREE.BufferGeometry();
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const z0 = cz - len / 2, z1 = cz + len / 2;
  const yLow = cy;
  const yHigh = cy + h;
  // 6 vertices: bottom rectangle + a sloped top
  const positions = new Float32Array([
    // bottom quad
    x0, yLow, z0,  x1, yLow, z0,  x1, yLow, z1,  x0, yLow, z1,
    // top sloped quad (rises z0 -> z1)
    x0, yLow, z0,  x1, yLow, z0,  x1, yHigh, z1,  x0, yHigh, z1,
  ]);
  const indices = [
    // bottom
    0, 2, 1,  0, 3, 2,
    // top ramp
    4, 5, 6,  4, 6, 7,
    // sides
    4, 7, 3,  4, 3, 0,
    5, 1, 2,  5, 2, 6,
    // front (at z1)
    7, 6, 2,  7, 2, 3,
    // back (at z0) is degenerate
  ];
  geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, mats.red);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function addPipe(scene: THREE.Scene, mats: ReturnType<typeof makeMaterials>,
  x0: number, y0: number, z0: number,
  x1: number, y1: number, z1: number, radius = 0.1): void {
  const dir = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0);
  const len = dir.length();
  const mid = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const geom = new THREE.CylinderGeometry(radius, radius, len, 8);
  const mesh = new THREE.Mesh(geom, mats.red);
  mesh.position.copy(mid);
  // Orient cylinder (default +Y) along dir
  const axis = new THREE.Vector3(0, 1, 0);
  const rot = new THREE.Quaternion().setFromUnitVectors(axis, dir.clone().normalize());
  mesh.quaternion.copy(rot);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  scene.add(mesh);
}

/* ------------------------------------------------------------------ */
/* The level                                                           */
/* ------------------------------------------------------------------ */

export interface LevelBuildResult {
  startPosition: THREE.Vector3;
  startYaw: number;
  checkpoints: CheckpointSystem;
  sectionLabels: { z: number; label: string }[];
}

export function buildLevel(scene: THREE.Scene, world: CollisionWorld): LevelBuildResult {
  const mats = makeMaterials();
  const cps = new CheckpointSystem();

  // ------------- Section 1: Tutorial rooftop ----------------
  // Big plaza, z from +4 to -44, topY = 1
  addRooftop(scene, world, mats, {
    x0: -16, x1: 16, z0: -44, z1: 4, topY: 1, bottomY: -26,
  }, { facade: "glass", rim: true });

  // Starting marker arrow on floor
  addArrow(scene, mats, 0, 1, -3, 1);
  // Tutorial accents: a rail railing at z=4 (front edge, to prevent walking off backward... but player can also just not go back)
  // Low vault crate in middle
  addVaultCrate(scene, world, mats, 0, 1, -18, 3.2, 1.0, 1.0);
  // Red arrow before the vault
  addArrow(scene, mats, 0, 1, -14, 1);
  // AC unit on the side (for visual interest)
  addACUnit(scene, world, mats, -10, 1, -30, 2.4, 1.3, 1.6);
  // A grating pad near center (purely visual, per reference)
  addGrating(scene, mats, 6, 1, -8, 2.5, 2.5);
  // A tall red structure/antenna
  addFlag(scene, mats, -14, 1, -4);
  addFlag(scene, mats, 14, 1, -4);
  // Pipe along the side
  addPipe(scene, mats, -16, 0.5, 0, -16, 7, 0);
  addPipe(scene, mats, 16, 0.5, 0, 16, 9, 0);

  // ------------- Section 2: Rooftop jumps -------------
  // Island A: topY=1.5, gap 4m from section 1
  addRooftop(scene, world, mats, { x0: -10, x1: 10, z0: -72, z1: -48, topY: 1.5, bottomY: -26 });
  addArrow(scene, mats, 0, 1.5, -52, 1);
  addACUnit(scene, world, mats, -7, 1.5, -60, 2.0, 1.3, 1.4);

  // Island B: topY=3, gap 5m
  addRooftop(scene, world, mats, { x0: -9, x1: 9, z0: -100, z1: -77, topY: 3, bottomY: -26 });
  addArrow(scene, mats, 0, 3, -82, 1);
  addRamp(scene, mats, 0, 3, -95, 3, 2.4, 0.7); // visual
  // Red post markers at the near edge of island B for jump cue
  addFlag(scene, mats, -9, 3, -77, 1.6);
  addFlag(scene, mats, 9, 3, -77, 1.6);

  // Island C: topY=2.0, gap 6m (step down)
  addRooftop(scene, world, mats, { x0: -8, x1: 8, z0: -130, z1: -106, topY: 2.0, bottomY: -26 });
  addArrow(scene, mats, 0, 2, -110, 1);

  // ------------- CHECKPOINT 1 ----------------
  // Place on island C, just past its middle
  cps.add({
    label: "SECTION 2 CLEARED",
    position: new THREE.Vector3(0, 2.01, -120),
    yaw: 0,
    triggerMin: new THREE.Vector3(-8, 1.9, -125),
    triggerMax: new THREE.Vector3(8, 4.5, -115),
    isFinish: false,
  });
  // Visual: red floor arch marking the checkpoint
  addBoxVisual(scene, mats.red, 0, 2.03, -120, 4, 0.06, 0.4, false, true);
  addBoxVisual(scene, mats.red, -4, 2.8, -120, 0.15, 1.5, 0.15, true, true);
  addBoxVisual(scene, mats.red, 4, 2.8, -120, 0.15, 1.5, 0.15, true, true);
  addBoxVisual(scene, mats.red, 0, 3.55, -120, 4.3, 0.15, 0.15, true, true);

  // ------------- Section 3: Slide tunnel ----------------
  // Slide platform: continues from island C? Place new rooftop just past checkpoint
  // Actually extend island C by placing another rooftop at same height for the slide section.
  addRooftop(scene, world, mats, { x0: -8, x1: 8, z0: -170, z1: -135, topY: 2.0, bottomY: -26 });
  // Slide beams: multiple ducts over the path, bottom at y = 2 + 1.4 = 3.4 (beam bottom)
  // Beam: y top = 4.4
  const slideY0 = 2.0 + 1.4;
  const slideY1 = 4.4;
  addSlideBeam(scene, world, mats, 0, slideY0, -145, 10, slideY1 - slideY0, 1.4);
  addSlideBeam(scene, world, mats, 0, slideY0, -155, 10, slideY1 - slideY0, 1.4);
  addSlideBeam(scene, world, mats, 0, slideY0, -165, 10, slideY1 - slideY0, 1.4);
  // Hint arrows under them
  addArrow(scene, mats, 0, 2, -140, 1);
  addArrow(scene, mats, 0, 2, -159, 1);

  // Visual side pillars to frame it
  addFlag(scene, mats, -8, 2, -140);
  addFlag(scene, mats, 8, 2, -140);
  addFlag(scene, mats, -8, 2, -170);
  addFlag(scene, mats, 8, 2, -170);

  // ------------- Section 4: Wall-run ----------------
  // Launch platform from slide exit: still y=2, we step up to y=3 just after.
  // Place a short pad y=3, z=-175..-186 adjacent to the slide exit at y=2
  addRooftop(scene, world, mats, { x0: -8, x1: 8, z0: -186, z1: -174, topY: 3, bottomY: -26 });
  // Red ramp between y=2 and y=3? Just let the player mantle / step up.
  addRamp(scene, mats, 0, 2, -173, 2.5, 3.0, 1.0); // visual-only ramp decoration

  // Big gap: no rooftop between z=-186 and z=-212
  // Wall-run wall on the +X side, spanning z=-190 to z=-212, y=3..9
  addWallRunWall(scene, world, mats, 7.8, 3, -212, 8.4, 9, -190);

  // Hint flags before the wall-run gap
  addFlag(scene, mats, 7.8, 3, -187, 1.8);
  addFlag(scene, mats, -8, 3, -187, 1.8);

  // Landing platform past the wall
  addRooftop(scene, world, mats, { x0: -8, x1: 8, z0: -234, z1: -212, topY: 3, bottomY: -26 });
  addArrow(scene, mats, 0, 3, -218, 1);

  // ------------- CHECKPOINT 2 ----------------
  cps.add({
    label: "WALL-RUN CLEARED",
    position: new THREE.Vector3(0, 3.01, -224),
    yaw: 0,
    triggerMin: new THREE.Vector3(-8, 2.9, -228),
    triggerMax: new THREE.Vector3(8, 5.5, -218),
    isFinish: false,
  });
  addBoxVisual(scene, mats.red, 0, 3.03, -224, 4, 0.06, 0.4, false, true);
  addBoxVisual(scene, mats.red, -4, 3.8, -224, 0.15, 1.5, 0.15, true, true);
  addBoxVisual(scene, mats.red, 4, 3.8, -224, 0.15, 1.5, 0.15, true, true);
  addBoxVisual(scene, mats.red, 0, 4.55, -224, 4.3, 0.15, 0.15, true, true);

  // ------------- Section 5: Combination ----------------
  // Platform P1 continues to z=-250 (y=3)
  // Platform P2: y=4, z=-260..-250 (gap 0 - they're adjacent at step up)
  // We want: vault obstacle on P2, then jump to P3 (y=5, requires sprint jump)
  // P2 — small narrow platform forcing precision
  addRooftop(scene, world, mats, { x0: -6, x1: 6, z0: -260, z1: -246, topY: 4.0, bottomY: -26 });
  // Vault crate on P2
  addVaultCrate(scene, world, mats, 0, 4, -253, 2.8, 1.1, 1.0);
  addArrow(scene, mats, 0, 4.015, -249, 1);

  // P3 - mantle target: y=5, gap 4m (jumpable), top-reachable via mantle too
  addRooftop(scene, world, mats, { x0: -5, x1: 5, z0: -276, z1: -264, topY: 5.0, bottomY: -26 });
  addArrow(scene, mats, 0, 5.015, -267, 1);
  // Flags marking the gap
  addFlag(scene, mats, -5, 5, -264, 1.4);
  addFlag(scene, mats, 5, 5, -264, 1.4);

  // P4 - slide-under obstacle: y=4, gap 4m (step down)
  addRooftop(scene, world, mats, { x0: -6, x1: 6, z0: -292, z1: -280, topY: 4.0, bottomY: -26 });
  // Low beam forcing slide
  addSlideBeam(scene, world, mats, 0, 4.0 + 1.4, -286, 10, 1.0, 1.4);

  // ------------- Section 6: Final sprint ----------------
  // P5: y=4, gap 5m, wider for big sprint
  addRooftop(scene, world, mats, { x0: -8, x1: 8, z0: -316, z1: -297, topY: 4, bottomY: -26 });
  addArrow(scene, mats, 0, 4.015, -302, 1);
  addArrow(scene, mats, 0, 4.015, -308, 1);
  addFlag(scene, mats, -8, 4, -297, 1.8);
  addFlag(scene, mats, 8, 4, -297, 1.8);

  // P6: y=5, big jump 7m - requires sprint jump
  addRooftop(scene, world, mats, { x0: -8, x1: 8, z0: -345, z1: -323, topY: 5, bottomY: -26 });
  addArrow(scene, mats, 0, 5.015, -330, 1);

  // P7 - final: y=5, gap 5m, wide finish pad
  addRooftop(scene, world, mats, { x0: -12, x1: 12, z0: -378, z1: -350, topY: 5, bottomY: -26 });
  addArrow(scene, mats, 0, 5.015, -358, 1);

  // Finish gate
  // Red arch + horizontal bar
  addBoxVisual(scene, mats.finishGate, -8, 7, -372, 0.4, 4, 0.4, true, true);
  addBoxVisual(scene, mats.finishGate, 8, 7, -372, 0.4, 4, 0.4, true, true);
  addBoxVisual(scene, mats.finishGate, 0, 9.1, -372, 16.4, 0.4, 0.4, true, true);
  addBoxVisual(scene, mats.finishGate, 0, 5.03, -372, 16.4, 0.06, 0.6, false, true);
  // "FINISH" marker on the ground
  addBoxVisual(scene, mats.red, 0, 5.02, -374, 12, 0.04, 2, false, true);

  // Finish trigger
  cps.add({
    label: "FINISH",
    position: new THREE.Vector3(0, 5.01, -372),
    yaw: 0,
    triggerMin: new THREE.Vector3(-8, 5.0, -374),
    triggerMax: new THREE.Vector3(8, 9.5, -370),
    isFinish: true,
  });

  // Background city (visual only)
  buildCity(scene, {
    center: new THREE.Vector3(0, 0, -180),
    innerRadius: 55,
    outerRadius: 420,
    count: 110,
  });

  return {
    startPosition: new THREE.Vector3(0, 1, -3),
    startYaw: 0,
    checkpoints: cps,
    sectionLabels: [
      { z: 0, label: "01 · TUTORIAL" },
      { z: -48, label: "02 · ROOFTOP JUMPS" },
      { z: -135, label: "03 · SLIDE TUNNEL" },
      { z: -186, label: "04 · WALL RUN" },
      { z: -244, label: "05 · PARKOUR COMBO" },
      { z: -297, label: "06 · FINAL SPRINT" },
    ],
  };
}
