import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  RingGeometry,
  Scene,
  TorusGeometry,
} from 'three';
import { CHECKPOINTS, type CheckpointDef } from './LevelData';
import {
  PALETTE,
  createCheckpointLabelTexture,
  type MaterialLibrary,
} from './Materials';

interface CheckpointVisual {
  def: CheckpointDef;
  group: Group;
  hover: Group;
  diamond: Mesh;
  ringA: Mesh;
  ringB: Mesh;
  padMat: MeshStandardMaterial;
  diamondMat: MeshStandardMaterial;
  ringMat: MeshStandardMaterial;
  beamMat: MeshBasicMaterial;
  labelMat: MeshBasicMaterial;
  pulseMat: MeshBasicMaterial;
  pulseMesh: Mesh;
  pulseTimer: number;
  pulseActive: boolean;
}

/**
 * Checkpoint gates placed after each major section. Checkpoints must be reached in order;
 * touching the next gate saves it as the new respawn point and fires a visual/audio cue.
 */
export class CheckpointSystem {
  private readonly visuals: CheckpointVisual[] = [];
  private passedCount = 0;

  constructor(
    scene: Scene,
    private readonly mats: MaterialLibrary,
  ) {
    const padGeo = new RingGeometry(0.98, 1.24, 48);
    const innerGeo = new RingGeometry(0.24, 0.34, 28);
    const diamondGeo = new OctahedronGeometry(0.38, 0);
    const ringGeo = new TorusGeometry(0.66, 0.045, 10, 44);
    const beamGeo = new CylinderGeometry(0.42, 0.6, 6.6, 24, 1, true);
    const labelGeo = new PlaneGeometry(2.85, 0.67);
    const pulseGeo = new RingGeometry(1.0, 1.14, 48);

    for (const def of CHECKPOINTS) {
      const group = new Group();
      group.position.set(def.x, def.y, def.z);

      const padMat = new MeshStandardMaterial({
        color: PALETTE.red,
        emissive: 0xff2632,
        emissiveIntensity: 0.6,
        roughness: 0.4,
        metalness: 0.1,
      });
      const diamondMat = new MeshStandardMaterial({
        color: 0xff3038,
        emissive: 0xff1f2b,
        emissiveIntensity: 0.85,
        roughness: 0.3,
        metalness: 0.15,
      });
      const ringMat = new MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.4,
        roughness: 0.35,
        metalness: 0.15,
      });
      const beamMat = new MeshBasicMaterial({
        color: 0xff3340,
        transparent: true,
        opacity: 0.11,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
        fog: false,
      });
      const labelMat = new MeshBasicMaterial({
        map: createCheckpointLabelTexture(def.index, this.mats.anisotropy),
        transparent: true,
        depthWrite: false,
        toneMapped: true,
      });

      const padOuter = new Mesh(padGeo, padMat);
      padOuter.rotation.x = -Math.PI / 2;
      padOuter.position.y = 0.025;
      group.add(padOuter);

      const padInner = new Mesh(innerGeo, padMat);
      padInner.rotation.x = -Math.PI / 2;
      padInner.position.y = 0.028;
      group.add(padInner);

      const beam = new Mesh(beamGeo, beamMat);
      beam.position.y = 3.3;
      beam.renderOrder = 2;
      group.add(beam);

      const hover = new Group();
      hover.position.y = 3.15;
      group.add(hover);

      const diamond = new Mesh(diamondGeo, diamondMat);
      hover.add(diamond);

      const ringA = new Mesh(ringGeo, ringMat);
      hover.add(ringA);

      const ringB = new Mesh(ringGeo, ringMat);
      ringB.rotation.x = Math.PI / 2;
      hover.add(ringB);

      const label = new Mesh(labelGeo, labelMat);
      label.position.set(0, 1.04, 0);
      label.renderOrder = 3;
      hover.add(label);

      const pulseMat = new MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
        fog: false,
      });
      const pulseMesh = new Mesh(pulseGeo, pulseMat);
      pulseMesh.rotation.x = -Math.PI / 2;
      pulseMesh.position.y = 0.035;
      pulseMesh.visible = false;
      group.add(pulseMesh);

      scene.add(group);
      this.visuals.push({
        def,
        group,
        hover,
        diamond,
        ringA,
        ringB,
        padMat,
        diamondMat,
        ringMat,
        beamMat,
        labelMat,
        pulseMat,
        pulseMesh,
        pulseTimer: 0,
        pulseActive: false,
      });
    }

    this.applyStates();
  }

  get total(): number {
    return this.visuals.length;
  }

  reset(): void {
    this.passedCount = 0;
    for (const v of this.visuals) {
      v.pulseActive = false;
      v.pulseTimer = 0;
      v.pulseMesh.visible = false;
      v.pulseMat.opacity = 0;
    }
    this.applyStates();
  }

  /** Returns the next checkpoint if the player is inside its trigger volume. */
  tryActivate(x: number, y: number, z: number): CheckpointDef | null {
    if (this.passedCount >= this.visuals.length) return null;
    const next = this.visuals[this.passedCount];
    const dx = x - next.def.x;
    const dz = z - next.def.z;
    if (dx * dx + dz * dz <= next.def.radius * next.def.radius && Math.abs(y - next.def.y) < 2.8) {
      // Defer visual state changes to triggerPassed(), called by the game flow.
      return next.def;
    }
    return null;
  }

  triggerPassed(): CheckpointDef | null {
    if (this.passedCount >= this.visuals.length) return null;
    const current = this.visuals[this.passedCount];
    this.passedCount += 1;
    current.pulseActive = true;
    current.pulseTimer = 0;
    current.pulseMesh.visible = true;
    this.applyStates();
    return current.def;
  }

  private applyStates(): void {
    for (let i = 0; i < this.visuals.length; i++) {
      const v = this.visuals[i];
      const passed = i < this.passedCount;
      const isNext = i === this.passedCount;

      if (passed) {
        v.padMat.color.setHex(0xffffff);
        v.padMat.emissive.setHex(0xffffff);
        v.padMat.emissiveIntensity = 0.25;
        v.diamondMat.color.setHex(0xffffff);
        v.diamondMat.emissive.setHex(0xffffff);
        v.diamondMat.emissiveIntensity = 0.35;
        v.ringMat.color.setHex(0xe7edf2);
        v.ringMat.emissive.setHex(0xffffff);
        v.ringMat.emissiveIntensity = 0.18;
        v.beamMat.color.setHex(0xffffff);
        v.beamMat.opacity = 0.028;
        v.labelMat.opacity = 0.38;
      } else if (isNext) {
        v.padMat.color.setHex(PALETTE.red);
        v.padMat.emissive.setHex(0xff2632);
        v.padMat.emissiveIntensity = 0.75;
        v.diamondMat.color.setHex(0xff3038);
        v.diamondMat.emissive.setHex(0xff1f2b);
        v.diamondMat.emissiveIntensity = 0.9;
        v.ringMat.color.setHex(0xffffff);
        v.ringMat.emissive.setHex(0xffffff);
        v.ringMat.emissiveIntensity = 0.42;
        v.beamMat.color.setHex(0xff3340);
        v.beamMat.opacity = 0.115;
        v.labelMat.opacity = 1;
      } else {
        v.padMat.color.setHex(PALETTE.red);
        v.padMat.emissive.setHex(0xff2632);
        v.padMat.emissiveIntensity = 0.28;
        v.diamondMat.color.setHex(0xd8dee5);
        v.diamondMat.emissive.setHex(0xff4c55);
        v.diamondMat.emissiveIntensity = 0.15;
        v.ringMat.color.setHex(0xd2dae1);
        v.ringMat.emissive.setHex(0xffffff);
        v.ringMat.emissiveIntensity = 0.12;
        v.beamMat.color.setHex(0xff3340);
        v.beamMat.opacity = 0.045;
        v.labelMat.opacity = 0.72;
      }
    }
  }

  update(time: number, dt: number): void {
    for (let i = 0; i < this.visuals.length; i++) {
      const v = this.visuals[i];
      const passed = i < this.passedCount;
      const isNext = i === this.passedCount;
      const phase = time * 1.7 + i * 1.3;

      v.hover.position.y = 3.15 + Math.sin(phase) * 0.1;
      v.diamond.rotation.y += dt * (passed ? 0.5 : 1.25);
      v.diamond.rotation.x = Math.sin(time * 0.8 + i) * 0.12;
      v.ringA.rotation.z += dt * (passed ? 0.25 : 0.75);
      v.ringB.rotation.y += dt * (passed ? 0.3 : 0.55);
      const hoverPulse = 1 + Math.sin(phase * 1.6) * (isNext ? 0.05 : 0.02);
      v.hover.scale.setScalar(hoverPulse);

      if (isNext) {
        v.beamMat.opacity = 0.1 + Math.sin(phase * 1.8) * 0.025;
        v.padMat.emissiveIntensity = 0.68 + Math.sin(phase * 1.8) * 0.16;
      }

      if (v.pulseActive) {
        v.pulseTimer += dt;
        const t = Math.min(1, v.pulseTimer / 0.8);
        const eased = 1 - Math.pow(1 - t, 3);
        v.pulseMesh.scale.setScalar(1 + eased * 2.8);
        v.pulseMat.opacity = (1 - t) * 0.85;
        if (t >= 1) {
          v.pulseActive = false;
          v.pulseMesh.visible = false;
        }
      }
    }
  }
}
