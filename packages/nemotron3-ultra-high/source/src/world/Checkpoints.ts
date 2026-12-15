import * as THREE from 'three';
import { Level } from './Level';

export interface CheckpointData {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  index: number;
  activated: boolean;
}

export class CheckpointSystem {
  private level: Level;
  private checkpoints: CheckpointData[] = [];
  private latestActivatedIndex: number = -1;
  private checkpointMeshes: THREE.Mesh[] = [];
  private activationEffects: Map<number, { timer: number; mesh: THREE.Mesh }> = new Map();

  constructor(level: Level) {
    this.level = level;
  }

  public addCheckpoint(position: THREE.Vector3, rotation: THREE.Euler, index: number): void {
    this.checkpoints.push({
      position: position.clone(),
      rotation: rotation.clone(),
      index,
      activated: false
    });

    // Create visual checkpoint marker
    this.createCheckpointMarker(position, index);
  }

  private createCheckpointMarker(position: THREE.Vector3, index: number): void {
    const geometry = new THREE.CylinderGeometry(2, 2, 0.3, 8);
    const material = new THREE.MeshStandardMaterial({
      color: 0x00FF88,
      emissive: 0x00FF88,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.position.y += 0.15;
    this.level.getScene().add(mesh);
    this.checkpointMeshes.push(mesh);

    // Pillar
    const pillarGeo = new THREE.CylinderGeometry(0.3, 0.3, 3, 6);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x00FF88,
      emissive: 0x00FF88,
      emissiveIntensity: 0.8,
      metalness: 0.5,
      roughness: 0.3
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.copy(position);
    pillar.position.y += 1.5;
    this.level.getScene().add(pillar);
    this.checkpointMeshes.push(pillar);

    // Top glow
    const glowGeo = new THREE.SphereGeometry(0.5, 16, 16);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x00FF88,
      transparent: true,
      opacity: 0.8,
      depthWrite: false
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.copy(position);
    glow.position.y += 3.2;
    this.level.getScene().add(glow);
    this.checkpointMeshes.push(glow);

    // Store reference for animation
    (mesh as any).userData = { index, baseY: mesh.position.y, glow };
  }

  public update(dt: number): void {
    const time = performance.now() * 0.001;

    // Animate checkpoint markers
    this.checkpointMeshes.forEach(mesh => {
      const userData = mesh.userData;
      if (userData && userData.baseY !== undefined) {
        if (mesh.geometry.type === 'CylinderGeometry' && mesh.scale.y === 1) {
          mesh.position.y = userData.baseY + Math.sin(time * 3 + userData.index) * 0.15;
        }
        if (userData.glow) {
          userData.glow.scale.setScalar(1 + Math.sin(time * 4 + userData.index) * 0.2);
          userData.glow.material.opacity = 0.5 + Math.sin(time * 4 + userData.index) * 0.3;
        }
      }
    });

    // Update activation effects
    for (const [index, effect] of this.activationEffects.entries()) {
      effect.timer -= dt;
      if (effect.timer <= 0) {
        this.level.getScene().remove(effect.mesh);
        effect.mesh.geometry.dispose();
        if (Array.isArray(effect.mesh.material)) {
          effect.mesh.material.forEach(m => m.dispose());
        } else {
          effect.mesh.material.dispose();
        }
        this.activationEffects.delete(index);
      } else {
        const scale = 1 + (1 - effect.timer) * 3;
        effect.mesh.scale.setScalar(scale);
        (effect.mesh.material as THREE.MeshBasicMaterial).opacity = effect.timer * 2;
      }
    }
  }

  public checkActivation(playerPos: THREE.Vector3): number | null {
    for (const cp of this.checkpoints) {
      if (!cp.activated) {
        const dist = playerPos.distanceTo(cp.position);
        if (dist < 4) {
          this.activateCheckpoint(cp.index);
          return cp.index;
        }
      }
    }
    return null;
  }

  private activateCheckpoint(index: number): void {
    const cp = this.checkpoints.find(c => c.index === index);
    if (!cp || cp.activated) return;

    cp.activated = true;
    this.latestActivatedIndex = index;

    // Visual activation effect
    const effectGeo = new THREE.RingGeometry(2, 5, 16);
    const effectMat = new THREE.MeshBasicMaterial({
      color: 0x00FF88,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const effectMesh = new THREE.Mesh(effectGeo, effectMat);
    effectMesh.position.copy(cp.position);
    effectMesh.position.y += 0.2;
    effectMesh.rotation.x = -Math.PI / 2;
    this.level.getScene().add(effectMesh);

    this.activationEffects.set(index, { timer: 1.0, mesh: effectMesh });

    // Change checkpoint color to activated
    this.checkpointMeshes.forEach(mesh => {
      const userData = mesh.userData;
      if (userData && userData.index === index) {
        const mat = mesh.material as THREE.Material;
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.color.setHex(0x00FF88);
          mat.emissive.setHex(0x00FF88);
        } else if (mat instanceof THREE.MeshBasicMaterial) {
          mat.color.setHex(0x00FF88);
        }
      }
    });

    // Play sound via event
    window.dispatchEvent(new CustomEvent('checkpoint-activated', { detail: { index } }));
  }

  public getLatestCheckpoint(): CheckpointData | null {
    if (this.latestActivatedIndex >= 0) {
      return this.checkpoints[this.latestActivatedIndex] || null;
    }
    return this.checkpoints[0] || null;
  }

  public respawnAtLatest(): void {
    const cp = this.getLatestCheckpoint();
    if (cp) {
      window.dispatchEvent(new CustomEvent('respawn', { detail: { position: cp.position, rotation: cp.rotation } }));
    }
  }

  public getActivatedCount(): number {
    return this.checkpoints.filter(c => c.activated).length;
  }

  public getTotalCount(): number {
    return this.checkpoints.length;
  }

  public reset(): void {
    this.checkpoints.forEach(cp => cp.activated = false);
    this.latestActivatedIndex = -1;
    
    this.checkpointMeshes.forEach(mesh => {
      const userData = mesh.userData;
      if (userData) {
        const mat = mesh.material as THREE.Material;
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.color.setHex(0x00FF88);
          mat.emissive.setHex(0x00FF88);
        } else if (mat instanceof THREE.MeshBasicMaterial) {
          mat.color.setHex(0x00FF88);
        }
      }
    });

    this.activationEffects.forEach(effect => {
      this.level.getScene().remove(effect.mesh);
      effect.mesh.geometry.dispose();
      if (Array.isArray(effect.mesh.material)) {
        effect.mesh.material.forEach(m => m.dispose());
      } else {
        effect.mesh.material.dispose();
      }
    });
    this.activationEffects.clear();
  }
}