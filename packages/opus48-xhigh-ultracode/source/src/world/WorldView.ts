/* ============================================================================
   WorldView — builds every visible mesh for the playable course from the Level
   data: rooftops, red traversal props, wall-run walls, runner-vision marks,
   checkpoint pylons, the finish gate and ambient rooftop decoration.

   Collision is built separately (Level.buildCollision); everything added here
   that is not in that set is therefore non-colliding decoration.
   ========================================================================== */

import * as THREE from 'three';
import { Materials } from './Materials';
import {
  PLATFORMS, PROPS, WALLS, RUNNER_MARKS, CHECKPOINTS, FINISH, Platform, Prop,
} from './Level';

function mulberry32(seed: number): () => number {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function arrowTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);
  ctx.fillStyle = '#ff2b2b';
  // double chevron pointing up (−Z once laid flat)
  for (let k = 0; k < 2; k++) {
    const off = k * 34;
    ctx.beginPath();
    ctx.moveTo(24, 92 - off);
    ctx.lineTo(64, 52 - off);
    ctx.lineTo(104, 92 - off);
    ctx.lineTo(104, 74 - off);
    ctx.lineTo(64, 34 - off);
    ctx.lineTo(24, 74 - off);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function bannerTexture(text: string): THREE.CanvasTexture {
  const w = 512, h = 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f02a1e';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 76px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '10px';
  ctx.fillText(text, w / 2, h / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface CheckpointMarker {
  index: number;
  mat: THREE.MeshBasicMaterial;
  group: THREE.Group;
}

export class WorldView {
  readonly group = new THREE.Group();
  readonly checkpointMarkers: CheckpointMarker[] = [];
  private box = new THREE.BoxGeometry(1, 1, 1);
  private rng = mulberry32(1337);
  private flags: THREE.Mesh[] = [];
  private finishCurtain!: THREE.Mesh;

  constructor(private mats: Materials) {
    this.buildPlatforms();
    this.buildProps();
    this.buildWalls();
    this.buildRunnerMarks();
    this.buildCheckpoints();
    this.buildFinish();
    this.buildDecoration();
  }

  private addBox(
    sx: number, sy: number, sz: number, material: THREE.Material,
    cx: number, cy: number, cz: number, cast = true, receive = true,
  ): THREE.Mesh {
    const m = new THREE.Mesh(this.box, material);
    m.scale.set(sx, sy, sz);
    m.position.set(cx, cy, cz);
    m.castShadow = cast;
    m.receiveShadow = receive;
    this.group.add(m);
    return m;
  }

  private buildPlatforms(): void {
    const depth = 46;
    for (const p of PLATFORMS) {
      const h = depth;
      this.addBox(p.sx, h, p.sz, this.mats.get(p.mat), p.cx, p.top - h / 2, p.cz, false, true);
      // a thin dark trim line around the roof edge for crisp readability
      const trim = this.mats.get('dark');
      this.addBox(p.sx + 0.08, 0.12, 0.2, trim, p.cx, p.top + 0.02, p.cz - p.sz / 2, false, false);
      this.addBox(p.sx + 0.08, 0.12, 0.2, trim, p.cx, p.top + 0.02, p.cz + p.sz / 2, false, false);
      this.addBox(0.2, 0.12, p.sz, trim, p.cx - p.sx / 2, p.top + 0.02, p.cz, false, false);
      this.addBox(0.2, 0.12, p.sz, trim, p.cx + p.sx / 2, p.top + 0.02, p.cz, false, false);
    }
  }

  private buildProps(): void {
    for (const pr of PROPS) {
      const mesh = this.addBox(pr.sx, pr.sy, pr.sz, this.mats.get(pr.mat), pr.cx, pr.cy, pr.cz);
      if (pr.tag === 'ac') {
        // grated vent top for the air-conditioning units
        this.addBox(pr.sx * 0.86, 0.06, pr.sz * 0.86, this.mats.get('grate'),
          pr.cx, pr.cy + pr.sy / 2 + 0.03, pr.cz, false, false);
      }
      if (pr.tag === 'slidebar') {
        // supporting posts at each end of the bar
        const postMat = this.mats.get('red');
        const topY = pr.cy - pr.sy / 2; // bottom of bar
        const baseY = topY - 1.1;
        this.addBox(0.18, (pr.cy + pr.sy / 2) - (baseY), 0.18, postMat,
          pr.cx - pr.sx / 2 + 0.2, (baseY + pr.cy + pr.sy / 2) / 2, pr.cz);
        this.addBox(0.18, (pr.cy + pr.sy / 2) - (baseY), 0.18, postMat,
          pr.cx + pr.sx / 2 - 0.2, (baseY + pr.cy + pr.sy / 2) / 2, pr.cz);
      }
      void mesh;
    }
  }

  private buildWalls(): void {
    for (const w of WALLS) {
      this.addBox(w.sx, w.sy, w.sz, this.mats.get('red'), w.cx, w.cy, w.cz);
      // white bands help read the wall as runnable, like painted guidance
      const band = this.mats.get('roof');
      for (const fy of [-0.28, 0.28]) {
        this.addBox(w.sx + 0.06, 0.5, w.sz * 0.96, band, w.cx, w.cy + fy * w.sy, w.cz, false, false);
      }
    }
  }

  private buildRunnerMarks(): void {
    const tex = arrowTexture();
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.9 });
    const geo = new THREE.PlaneGeometry(2.0, 2.4);
    for (const m of RUNNER_MARKS) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      // point the chevron: forward (-Z) by default, or toward +X for arrowRight
      mesh.rotation.z = m.kind === 'arrowRight' ? -Math.PI / 2 : 0;
      mesh.position.set(m.x, m.y + 0.04, m.z);
      this.group.add(mesh);
    }
  }

  private buildCheckpoints(): void {
    for (const cp of CHECKPOINTS) {
      if (cp.index === 0) continue; // no pylon on the spawn
      const g = new THREE.Group();
      const postMat = this.mats.get('red');
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: 0.35 });
      const p = cp.respawn;
      for (const dx of [-1.3, 1.3]) {
        const post = new THREE.Mesh(this.box, postMat);
        post.scale.set(0.14, 3.0, 0.14);
        post.position.set(p.x + dx, p.y + 1.5, p.z);
        post.castShadow = true;
        g.add(post);
      }
      const beam = new THREE.Mesh(this.box, postMat);
      beam.scale.set(2.74, 0.14, 0.14);
      beam.position.set(p.x, p.y + 3.0, p.z);
      g.add(beam);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.0), glowMat);
      glow.position.set(p.x, p.y + 1.5, p.z + 0.1);
      g.add(glow);
      this.group.add(g);
      this.checkpointMarkers.push({ index: cp.index, mat: glowMat, group: g });
    }
  }

  private buildFinish(): void {
    const red = this.mats.get('red');
    const x = FINISH.x, z = FINISH.markerZ, top = FINISH.top;
    // gate posts + beam
    for (const dx of [-5, 5]) {
      this.addBox(0.5, 6.5, 0.5, red, x + dx, top + 3.25, z);
    }
    this.addBox(11, 0.6, 0.6, red, x, top + 6.2, z);
    // finish banner
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 1.8),
      new THREE.MeshBasicMaterial({ map: bannerTexture('FINISH'), side: THREE.DoubleSide }),
    );
    banner.position.set(x, top + 5.0, z);
    this.group.add(banner);
    // red floor line
    this.addBox(10.4, 0.06, 0.6, red, x, top + 0.03, z, false, false);
    // translucent curtain the player passes through
    this.finishCurtain = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 6),
      new THREE.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.finishCurtain.position.set(x, top + 3, z);
    this.group.add(this.finishCurtain);
  }

  /* ---------------------- ambient rooftop decoration -------------------- */

  private buildDecoration(): void {
    const white = this.mats.get('roof');
    const dark = this.mats.get('dark');
    const red = this.mats.get('red');
    const metal = this.mats.get('metal');

    for (const p of PLATFORMS) {
      // side railings (±X edges), leaving the route (±Z) open
      for (const sx of [-1, 1]) {
        this.railing(p.cx + sx * (p.sx / 2 - 0.1), p.cz, p.sz - 1.5, p.top, true);
      }
      // a couple of orange flags on poles near the back corners
      if (this.rng() < 0.75) {
        this.flag(p.cx - p.sx / 2 + 0.6, p.top, p.cz + p.sz / 2 - 0.6);
      }
      if (this.rng() < 0.55) {
        this.flag(p.cx + p.sx / 2 - 0.6, p.top, p.cz - p.sz / 2 + 0.6);
      }
      // grate vent mats on larger roofs
      if (p.sx * p.sz > 260) {
        const gx = p.cx + (this.rng() - 0.5) * p.sx * 0.4;
        const gz = p.cz + (this.rng() - 0.5) * p.sz * 0.4;
        this.addBox(2.4, 0.05, 1.8, this.mats.get('grate'), gx, p.top + 0.03, gz, false, true);
      }
      // rooftop housing with a red door on big roofs
      if (p.sx * p.sz > 380) {
        const hx = p.cx + (this.rng() < 0.5 ? -1 : 1) * (p.sx / 2 - 2.4);
        const hz = p.cz - p.sz / 2 + 2.4;
        this.addBox(3.2, 2.6, 2.4, white, hx, p.top + 1.3, hz);
        this.addBox(0.9, 1.7, 0.1, red, hx, p.top + 0.85, hz + 1.25, false, false);
        this.addBox(1.6, 0.4, 2.6, dark, hx, p.top + 2.7, hz, false, false);
      }
      // antenna
      if (this.rng() < 0.5) {
        const ax = p.cx + (this.rng() - 0.5) * p.sx * 0.5;
        const az = p.cz + (this.rng() - 0.5) * p.sz * 0.5;
        this.addBox(0.08, 3.5 + this.rng() * 2, 0.08, metal, ax, p.top + 2.5, az);
      }
    }

    // a red pipe running along a couple of roofs
    this.redPipe(-8.5, 45, 10, 45, -40);
    this.redPipe(7.5, 42.1, -112, 42.1, -136);

    // start-area set-pieces echoing the references: a red crane tower + ramp
    this.redCrane(-10.5, 45, 6);
    this.redRamp(6.5, 45, -8);
  }

  private railing(x: number, cz: number, length: number, top: number, red = false): void {
    const mat = red && this.rng() < 0.4 ? this.mats.get('red') : this.mats.get('roof');
    this.addBox(0.08, 0.08, length, mat, x, top + 0.95, cz, false, false); // top rail
    const posts = Math.max(2, Math.round(length / 2.2));
    for (let i = 0; i <= posts; i++) {
      const z = cz - length / 2 + (length * i) / posts;
      this.addBox(0.08, 0.95, 0.08, mat, x, top + 0.47, z, false, false);
    }
  }

  private flag(x: number, top: number, z: number): void {
    const pole = new THREE.Mesh(this.box, this.mats.get('dark'));
    pole.scale.set(0.08, 3.2, 0.08);
    pole.position.set(x, top + 1.6, z);
    this.group.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), this.mats.flag);
    cloth.position.set(x + 0.58, top + 2.9, z);
    cloth.castShadow = false;
    this.group.add(cloth);
    this.flags.push(cloth);
  }

  private redPipe(x1: number, y: number, z1: number, x2: number, z2: number): void {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const geo = new THREE.CylinderGeometry(0.16, 0.16, len, 10);
    const pipe = new THREE.Mesh(geo, this.mats.get('red'));
    pipe.position.set((x1 + x2) / 2, y + 0.2, (z1 + z2) / 2);
    pipe.rotation.z = Math.PI / 2;
    pipe.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
    pipe.castShadow = true;
    this.group.add(pipe);
  }

  private redCrane(x: number, baseY: number, z: number): void {
    const red = this.mats.get('red');
    const h = 11;
    for (const dx of [-0.9, 0.9]) for (const dz of [-0.9, 0.9]) {
      this.addBox(0.18, h, 0.18, red, x + dx, baseY + h / 2, z + dz);
    }
    for (let i = 1; i <= 4; i++) {
      const y = baseY + (h * i) / 5;
      this.addBox(2.0, 0.12, 0.12, red, x, y, z - 0.9, false, false);
      this.addBox(2.0, 0.12, 0.12, red, x, y, z + 0.9, false, false);
      this.addBox(0.12, 0.12, 2.0, red, x - 0.9, y, z, false, false);
      this.addBox(0.12, 0.12, 2.0, red, x + 0.9, y, z, false, false);
    }
    // a small red control box on one leg (echoing the ref)
    this.addBox(1.0, 1.4, 0.8, red, x - 1.1, baseY + 1.6, z);
  }

  private redRamp(x: number, baseY: number, z: number): void {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 4.0), this.mats.get('red'));
    ramp.position.set(x, baseY + 0.55, z);
    ramp.rotation.x = -0.42;
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    this.group.add(ramp);
  }

  /** Subtle animation: pulse checkpoint glows and wave flags. */
  update(t: number, currentCheckpoint: number): void {
    for (const m of this.checkpointMarkers) {
      const reached = m.index <= currentCheckpoint;
      const pulse = 0.25 + 0.2 * Math.sin(t * 3 + m.index);
      m.mat.opacity = reached ? 0.12 : pulse;
    }
    for (let i = 0; i < this.flags.length; i++) {
      this.flags[i].rotation.y = Math.sin(t * 2 + i) * 0.25;
    }
    if (this.finishCurtain) {
      (this.finishCurtain.material as THREE.MeshBasicMaterial).opacity = 0.1 + 0.06 * Math.sin(t * 2.5);
    }
  }

  dispose(): void {
    this.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry && mesh.geometry !== this.box) mesh.geometry.dispose();
    });
    this.box.dispose();
  }
}
