import * as THREE from 'three';

export interface CheckpointMarker {
  position: THREE.Vector3;
  yaw: number;
  radius: number;
  mesh: THREE.Object3D;
  reached: boolean;
}

export class Checkpoints {
  markers: CheckpointMarker[] = [];
  activeIndex = 0;

  register(position: THREE.Vector3, yaw: number, mesh: THREE.Object3D, radius = 3.5) {
    this.markers.push({ position: position.clone(), yaw, radius, mesh, reached: false });
  }

  /** Call every frame with the player's feet position; returns the marker just reached, if any. */
  update(playerPos: THREE.Vector3): CheckpointMarker | null {
    for (let i = this.activeIndex; i < this.markers.length; i++) {
      const marker = this.markers[i];
      if (marker.reached) continue;
      const dx = playerPos.x - marker.position.x;
      const dz = playerPos.z - marker.position.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < marker.radius * marker.radius) {
        marker.reached = true;
        this.activeIndex = i + 1;
        return marker;
      }
      break; // checkpoints must be reached in order
    }
    return null;
  }

  getRespawn(): { position: THREE.Vector3; yaw: number } {
    const idx = Math.max(0, this.activeIndex - 1);
    if (this.markers.length === 0) return { position: new THREE.Vector3(0, 1, 0), yaw: 0 };
    const marker = this.markers[Math.min(idx, this.markers.length - 1)];
    return { position: marker.position.clone(), yaw: marker.yaw };
  }

  reset() {
    this.activeIndex = 0;
    for (const m of this.markers) m.reached = false;
  }
}
