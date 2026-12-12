import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';

const matWhite    = new THREE.MeshLambertMaterial({ color: 0xf0f0ee });
const matGray     = new THREE.MeshLambertMaterial({ color: 0xd8d8d5 });
const matRed      = new THREE.MeshLambertMaterial({ color: 0xe63e3e });
const matGlass    = new THREE.MeshLambertMaterial({ color: 0x7ab8d8, transparent: true, opacity: 0.5 });
const matDark     = new THREE.MeshLambertMaterial({ color: 0x444444 });
const matConcrete = new THREE.MeshLambertMaterial({ color: 0xc0bebb });
const matYellow   = new THREE.MeshLambertMaterial({ color: 0xf5c842 });

function mesh(scene: THREE.Scene, cx: number, cy: number, cz: number,
              sx: number, sy: number, sz: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  m.position.set(cx, cy, cz);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m); return m;
}

function solid(scene: THREE.Scene, coll: CollisionWorld,
               cx: number, cy: number, cz: number,
               sx: number, sy: number, sz: number,
               mat: THREE.Material,
               wallRun = false, vault = false) {
  mesh(scene, cx, cy, cz, sx, sy, sz, mat);
  coll.addBox(cx, cy, cz, sx, sy, sz, { isWallRunnable: wallRun, isVaultable: vault });
}

// Roof: `top` = top surface Y
function roof(scene: THREE.Scene, coll: CollisionWorld,
              cx: number, top: number, cz: number,
              sx: number, sz: number, h = 2,
              mat: THREE.Material = matWhite) {
  solid(scene, coll, cx, top - h / 2, cz, sx, h, sz, mat);
}

// Red accent/marker box
function red(scene: THREE.Scene, coll: CollisionWorld,
             cx: number, cy: number, cz: number,
             sx: number, sy: number, sz: number,
             vault = false) {
  solid(scene, coll, cx, cy, cz, sx, sy, sz, matRed, false, vault);
}

// Elevated duct (players slide underneath, can't walk through)
// legH must be > 2*SLIDE_H (0.8m) so bottom clearance > 0.8m
function duct(scene: THREE.Scene, coll: CollisionWorld,
              cx: number, floorY: number, cz: number,
              w: number, d: number) {
  const legH = 1.0; // clearance below duct
  const bodyH = 0.5;
  const bodyCy = floorY + legH + bodyH / 2;
  for (const [ox, oz] of [[-w/2+0.2, d/2-0.2],[w/2-0.2, d/2-0.2],
                           [-w/2+0.2,-d/2+0.2],[w/2-0.2,-d/2+0.2]]) {
    solid(scene, coll, cx+ox as number, floorY+legH/2, cz+oz as number, 0.14, legH, 0.14, matDark);
  }
  solid(scene, coll, cx, bodyCy, cz, w, bodyH, d, matDark);
}

// Arrow marker (flat on floor)
function arrow(scene: THREE.Scene, x: number, y: number, z: number) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.5, 4), matRed);
  m.position.set(x, y, z);
  m.rotation.set(-Math.PI / 2, Math.PI / 4, 0);
  scene.add(m);
}

export function buildLevel(scene: THREE.Scene, coll: CollisionWorld, cp: CheckpointSystem) {

  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0xc7e8f5, 100, 380);

  const hemi = new THREE.HemisphereLight(0xddeeff, 0x887766, 0.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff5e0, 1.4);
  sun.position.set(60, 80, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 450;
  sun.shadow.camera.left = -130; sun.shadow.camera.right = 130;
  sun.shadow.camera.top = 130; sun.shadow.camera.bottom = -130;
  sun.shadow.bias = -0.001;
  scene.add(sun);

  // ── SECTION 1: Tutorial rooftop ───────────────────────────────────────
  // Large flat roof; teaches sprinting, jumping, vaulting
  // Rooftop top at Y=0, center at (0,0,0), 22×32
  roof(scene, coll,  0, 0,   0, 22, 32, 2, matConcrete);
  // Railings (non-collidable, visual only)
  mesh(scene, -11, 0.5, 0, 0.3, 1, 32, matGray);
  mesh(scene,  11, 0.5, 0, 0.3, 1, 32, matGray);
  // A/C units
  solid(scene, coll, -6, 0.4, 2, 1.4, 0.8, 1.6, matDark);
  solid(scene, coll,  7, 0.4, 5, 1.4, 0.8, 1.6, matDark);
  solid(scene, coll, -5, 0.4,-4, 1.4, 0.8, 1.6, matDark);
  // Red vault obstacle (height 1.0m, bottom at floor → vaultable)
  red(scene, coll, 0, 0.5, -7, 5, 1.0, 0.8, true);
  arrow(scene, 0, 0.02, -13);
  // Checkpoint 0 = spawn
  cp.add(0, 1.5, 6, 6);  // spawn near north end of roof

  // ── SECTION 2: Rooftop Jumps ───────────────────────────────────────────
  // Three platforms with 4–6 m gaps
  // At full sprint (10 m/s) + jump (7.5): air ~0.68s → ~6.8m max
  // Platform A: gap 4m (Z=-16 to -20)
  roof(scene, coll,  0, 0, -26, 12, 12);           // Z=-20 to -32
  // Platform B: gap 5m (Z=-32 to -37)
  roof(scene, coll,  0, 0, -43, 12, 12);           // Z=-37 to -49
  // Platform C: gap 5m (Z=-49 to -54), wider landing
  roof(scene, coll,  0, 0, -60, 14, 12);           // Z=-54 to -66
  // Red jump markers
  red(scene, coll, 0, 0.3, -18, 2, 0.6, 0.6);
  red(scene, coll, 0, 0.3, -34, 2, 0.6, 0.6);
  red(scene, coll, 0, 0.3, -51, 2, 0.6, 0.6);
  cp.add(0, 1.5, -43, 6);  // checkpoint 1

  // ── SECTION 3: Slide Challenge ─────────────────────────────────────────
  // Platform top Y=0, connects from platform C (Z=-66) with 2m gap
  // Duct legH=1.0 → clearance 1.0m > slide height 0.8m → player slides under
  roof(scene, coll, 0, 0, -82, 16, 24, 2, matConcrete); // Z=-70 to -94
  duct(scene, coll, 0, 0, -74, 11, 2.0);  // duct 1
  duct(scene, coll, 0, 0, -81, 11, 2.0);  // duct 2
  duct(scene, coll, 0, 0, -88, 11, 2.0);  // duct 3
  arrow(scene, 0, 0.02, -72);
  cp.add(0, 1.5, -90, 6);  // checkpoint 2

  // ── SECTION 4: Wall Run ────────────────────────────────────────────────
  // Approach platform (Z=-96 to -106) → 2m gap → wall-run gap → landing
  // The wall-run wall is at X = 5 to 6.5
  // Approach right edge at X = 5; wall left face at X = 5
  // After jump player drifts right → proximity detection triggers wall run
  //
  // Gap: Z=-106 to Z=-122 = 16m  (at 9m/s wall-run, takes 1.78s < 2.0s max)
  roof(scene, coll, 1, 0, -101, 12, 10);   // approach Z=-96 to -106
  // Wall-run wall: starts AFTER the approach platform (Z=-108 so no overlap)
  solid(scene, coll, 5.75, 3.5, -115, 1.5, 9, 22, matGray, true);
  red(scene, coll,   5.1,  2.0, -115, 0.1, 4, 20);  // red accent on wall
  roof(scene, coll, 1, 0, -128, 12, 10);   // landing Z=-122 to -133
  cp.add(1, 1.5, -126, 6);  // checkpoint 3

  // ── SECTION 5: Parkour Combo ───────────────────────────────────────────
  // Sprint → Jump → Vault → wall-run → Slide
  roof(scene, coll, 1, 0, -141, 10, 14);   // combo approach Z=-133 to -148
  // Red vault obstacle (h=1.0, vault=true)
  red(scene, coll, 1, 0.5, -150, 6, 1.0, 0.8, true);
  // Platform after vault (same height)
  roof(scene, coll, 1, 0, -159, 10, 10);   // Z=-153 to -163
  // Wall-run section: wall at X=5 (right side), gap Z=-163 to -177
  solid(scene, coll, 5.75, 3.5, -170, 1.5, 9, 18, matGray, true);
  red(scene, coll,   5.1,  2.0, -170, 0.1, 4, 16);
  roof(scene, coll, 1, 0, -183, 10, 10);   // Z=-177 to -188
  // Slide duct on this platform
  duct(scene, coll, 1, 0, -184, 8, 2.0);
  cp.add(1, 1.5, -185, 6);  // checkpoint 4

  // ── SECTION 6: Final Sprint ────────────────────────────────────────────
  // Multiple jumps with 4–5m gaps finishing at red platform
  roof(scene, coll, 1, 0,   -198, 10, 10);  // Z=-192 to -203
  roof(scene, coll, 1, 0.5, -212, 10, 10);  // Z=-207 to -217 (slightly higher)
  roof(scene, coll, 1, 1.0, -226, 10, 10);  // Z=-221 to -231 (higher again)
  roof(scene, coll, 1, 1.5, -240, 14, 14, 2, matRed); // FINISH — red platform
  // Jump markers
  red(scene, coll, 1, 0.8, -205, 2, 0.4, 0.4);
  red(scene, coll, 1, 1.3, -219, 2, 0.4, 0.4);
  cp.add(1, 1.5, -212, 6);  // checkpoint 5
  cp.setFinish(1, 2.5, -240, 7);
  finishGate(scene, 1, 2.5, -240);

  // ── Background city ────────────────────────────────────────────────────
  buildCity(scene);

  // ── Decorations ────────────────────────────────────────────────────────
  addPipes(scene);

  // invisible death-catch floor
  coll.addBox(0, -55, -120, 800, 1, 800);
}

function finishGate(scene: THREE.Scene, x: number, y: number, z: number) {
  for (const dx of [-5.5, 5.5]) {
    mesh(scene, x+dx, y+2.5, z, 0.4, 5, 0.4, matRed);
  }
  mesh(scene, x, y+5.1, z, 11, 0.5, 0.4, matRed);
  mesh(scene, x, y+0.03, z, 10, 0.05, 2, matRed); // floor stripe
}

function buildCity(scene: THREE.Scene) {
  const bldgs: [number,number,number,number,number,number,boolean][] = [
    [-50,20,-60, 18,40,18,false], [-50,15,-130,16,32,16,true],
    [-50,28,-200,22,58,22,true],  [-50,20,-265,15,42,15,false],
    [ 55,22,-60, 18,46,18,true],  [ 55,18,-130,16,38,16,false],
    [ 55,30,-200,24,62,24,true],  [ 55,22,-265,16,44,16,false],
    [-85,32,-110,26,66,26,true],  [ 85,28,-110,22,58,22,false],
    [-35,38,-310,20,78,20,true],  [ 38,35,-310,22,72,22,false],
    [  0,44,-380,28,90,28,true],  [-110,28,-220,30,58,30,false],
    [ 110,32,-220,26,66,26,true], [-65,18, 25,18,38,18,false],
    [  65,20,  25,20,42,20,true],
  ];
  for (const [cx,cy,cz,sx,sy,sz,glass] of bldgs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz), glass ? matGlass : matGray);
    m.position.set(cx, cy-sy/2, cz); scene.add(m);
    if (Math.random()>0.5) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(sx+0.1,0.9,sz+0.1), matYellow);
      s.position.set(cx, cy-6, cz); scene.add(s);
    }
  }
  const towers: [number,number,number,number,number,number][] = [
    [-130,65,-320,16,130,16],[140,60,-300,18,120,18],
    [-95,55,-430,20,110,20],[110,70,-410,17,142,17],[5,75,-480,24,152,24],
  ];
  for (const [cx,cy,cz,sx,sy,sz] of towers) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz), matGlass);
    m.position.set(cx, cy-sy/2, cz); scene.add(m);
  }
}

function addPipes(scene: THREE.Scene) {
  for (const [x,z] of [[-3,-15],[3,-15],[-2,-50],[4,-50]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,2.5,8), matRed);
    m.position.set(x,1.25,z); scene.add(m);
  }
  // Floor arrows at section starts
  for (const z of [-26,-44,-82,-101,-141,-198,-212]) {
    arrow(scene, 1, 0.02, z+2);
  }
}
