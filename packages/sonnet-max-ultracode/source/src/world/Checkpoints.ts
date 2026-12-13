/**
 * Checkpoint gates and the finish line - the level's objective markers.
 *
 * Checkpoint gate: two white posts, a red top beam and a faint red light curtain. Once reached the curtain
 * flashes, then turns white and almost transparent so the player can see which gates are done.
 * Finish gate: a big red-glowing gate with a "FINISH" banner, a pulsing curtain and a chequered line on the roof.
 *
 * Purely visual (no collision). Uses its own small set of materials; nothing here depends on the world renderer.
 */
import * as THREE from 'three';
import { PALETTE } from '../config';
import type { LevelData } from '../types';

export interface GateSet {
  readonly root: THREE.Group;
  /** Activate gates 1..n (0 resets all of them). */
  setReached(n: number): void;
  /** Pulse / flash animation. `time` is seconds since start. */
  update(dt: number, time: number): void;
  dispose(): void;
}

interface Gate {
  curtain: THREE.Mesh;
  curtainMat: THREE.MeshBasicMaterial;
  beamMat: THREE.MeshStandardMaterial;
  active: boolean;
  flash: number;
  phase: number;
}

const POST = 0.34;

function canvasTexture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  if (!g) return null;
  draw(g);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createGates(level: LevelData): GateSet {
  const root = new THREE.Group();
  root.name = 'gates';
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const gates: Gate[] = [];
  let reached = 0;

  const track = <T extends THREE.BufferGeometry>(g: T): T => (geometries.push(g), g);
  const trackMat = <T extends THREE.Material>(m: T): T => (materials.push(m), m);

  const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: PALETTE.WHITE, roughness: 0.55, metalness: 0.05 }));
  const floorRed = trackMat(
    new THREE.MeshBasicMaterial({ color: PALETTE.RED, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  );

  /** One checkpoint gate in the gate's local frame (opening along +X, facing +Z). */
  const makeCheckpointGate = (width: number, height: number): Gate => {
    const g = new THREE.Group();
    const beamMat = trackMat(new THREE.MeshStandardMaterial({ color: PALETTE.RED, roughness: 0.5, metalness: 0.05, emissive: PALETTE.RED, emissiveIntensity: 0.12 }));
    const postGeo = track(new THREE.BoxGeometry(POST, height, POST));
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, whiteMat);
      post.position.set(s * (width / 2 + POST / 2), height / 2, 0);
      post.castShadow = true;
      post.receiveShadow = true;
      g.add(post);
    }
    const beam = new THREE.Mesh(track(new THREE.BoxGeometry(width + POST * 2, POST, POST)), beamMat);
    beam.position.set(0, height - POST / 2, 0);
    beam.castShadow = true;
    g.add(beam);
    // red line on the roof across the opening
    const line = new THREE.Mesh(track(new THREE.PlaneGeometry(width, 0.5)), floorRed);
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.045, 0);
    g.add(line);
    // light curtain
    const curtainMat = trackMat(
      new THREE.MeshBasicMaterial({ color: PALETTE.RED, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    );
    const curtain = new THREE.Mesh(track(new THREE.PlaneGeometry(width, height - POST)), curtainMat);
    curtain.position.set(0, (height - POST) / 2, 0);
    curtain.renderOrder = 2;
    g.add(curtain);
    root.add(g);
    return { curtain, curtainMat, beamMat, active: false, flash: 0, phase: Math.random() * 6 };
  };

  level.checkpoints.forEach((cp) => {
    const gate = makeCheckpointGate(cp.gate.width, cp.gate.height);
    const group = gate.curtain.parent as THREE.Group;
    group.position.set(cp.gate.x, cp.gate.y, cp.gate.z);
    group.rotation.y = cp.gate.axis === 'x' ? 0 : Math.PI / 2;
    group.name = `checkpoint-${cp.id}`;
    gates.push(gate);
  });

  /* ------------------------------------------ finish ------------------------------------------ */
  const f = level.finish.gate;
  let finishCurtain: THREE.MeshBasicMaterial | null = null;
  {
    const g = new THREE.Group();
    g.name = 'finish';
    const glow = trackMat(new THREE.MeshBasicMaterial({ color: PALETTE.RED }));
    const postGeo = track(new THREE.BoxGeometry(0.9, f.height, 0.9));
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, glow);
      post.position.set(s * (f.width / 2 + 0.45), f.height / 2, 0);
      g.add(post);
      // white collar near the foot so the posts read as structures
      const collar = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.5, 1.15)), whiteMat);
      collar.position.set(s * (f.width / 2 + 0.45), 0.25, 0);
      collar.castShadow = true;
      g.add(collar);
    }
    const banner = canvasTexture(1024, 160, (c) => {
      c.fillStyle = '#e3262b';
      c.fillRect(0, 0, 1024, 160);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(24 + i * 26, 40);
        c.lineTo(50 + i * 26, 80);
        c.lineTo(24 + i * 26, 120);
        c.lineTo(34 + i * 26, 120);
        c.lineTo(60 + i * 26, 80);
        c.lineTo(34 + i * 26, 40);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(1000 - i * 26, 40);
        c.lineTo(974 - i * 26, 80);
        c.lineTo(1000 - i * 26, 120);
        c.lineTo(990 - i * 26, 120);
        c.lineTo(964 - i * 26, 80);
        c.lineTo(990 - i * 26, 40);
        c.closePath();
        c.fill();
      }
      c.fillStyle = '#ffffff';
      c.font = '800 104px "Helvetica Neue", Helvetica, Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if ('letterSpacing' in c) (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '22px';
      c.fillText('FINISH', 524, 86);
    });
    if (banner) textures.push(banner);
    const bannerMat = banner ? trackMat(new THREE.MeshBasicMaterial({ map: banner })) : glow;
    const beamH = 1.5;
    const beam = new THREE.Mesh(
      track(new THREE.BoxGeometry(f.width + 1.8, beamH, 0.9)),
      [glow, glow, glow, glow, bannerMat, bannerMat],
    );
    beam.position.set(0, f.height - beamH / 2, 0);
    beam.castShadow = true;
    g.add(beam);

    finishCurtain = trackMat(new THREE.MeshBasicMaterial({ color: PALETTE.RED, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    const curtain = new THREE.Mesh(track(new THREE.PlaneGeometry(f.width, f.height - beamH)), finishCurtain);
    curtain.position.set(0, (f.height - beamH) / 2, 0);
    curtain.renderOrder = 2;
    g.add(curtain);

    // chequered line on the roof
    const cols = Math.max(2, Math.round(f.width / 0.6 / 2) * 2);
    const checker = canvasTexture(64, 64, (c) => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#e3262b';
      c.fillRect(0, 0, 32, 32);
      c.fillRect(32, 32, 32, 32);
    });
    if (checker) {
      checker.wrapS = checker.wrapT = THREE.RepeatWrapping;
      checker.repeat.set(cols / 2, 2);
      textures.push(checker);
    }
    const checkerMat = trackMat(
      new THREE.MeshBasicMaterial({ map: checker ?? null, color: checker ? 0xffffff : PALETTE.RED, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    );
    const strip = new THREE.Mesh(track(new THREE.PlaneGeometry(f.width, 2.4)), checkerMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(0, 0.05, 0);
    g.add(strip);

    g.position.set(f.x, f.y, f.z);
    g.rotation.y = f.axis === 'x' ? 0 : Math.PI / 2;
    root.add(g);
  }

  const apply = (): void => {
    gates.forEach((gate, i) => {
      const on = i < reached;
      if (on && !gate.active) gate.flash = 1;
      gate.active = on;
    });
  };

  return {
    root,
    setReached(n: number): void {
      reached = Math.max(0, Math.min(gates.length, Math.floor(n)));
      // resetting: snap everything back without a flash
      if (reached === 0) gates.forEach((g) => ((g.active = false), (g.flash = 0)));
      apply();
    },
    update(dt: number, time: number): void {
      for (const gate of gates) {
        gate.flash = Math.max(0, gate.flash - dt * 1.6);
        if (gate.active) {
          gate.curtainMat.color.setHex(0xffffff);
          gate.curtainMat.opacity = 0.03 + gate.flash * 0.45;
          gate.beamMat.color.setHex(PALETTE.WHITE);
          gate.beamMat.emissive.setHex(0xffffff);
          gate.beamMat.emissiveIntensity = 0.05 + gate.flash * 0.6;
        } else {
          gate.curtainMat.color.setHex(PALETTE.RED);
          gate.curtainMat.opacity = 0.09 + 0.05 * Math.sin(time * 2.4 + gate.phase);
          gate.beamMat.color.setHex(PALETTE.RED);
          gate.beamMat.emissive.setHex(PALETTE.RED);
          gate.beamMat.emissiveIntensity = 0.12;
        }
      }
      if (finishCurtain) finishCurtain.opacity = 0.15 + 0.07 * Math.sin(time * 3.1);
    },
    dispose(): void {
      root.removeFromParent();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
      geometries.length = materials.length = textures.length = 0;
    },
  };
}
