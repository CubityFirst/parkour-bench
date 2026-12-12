import * as THREE from 'three';

export interface Checkpoint {
  position: THREE.Vector3;
  yaw: number;
  radius: number;
  activated: boolean;
  indicator: THREE.Mesh;
  beam: THREE.Mesh;
  group: THREE.Group;
}

export class CheckpointSystem {
  readonly checkpoints: Checkpoint[] = [];
  lastActive = 0;
  private onActivateCb: ((cp: Checkpoint, index: number) => void) | null = null;

  constructor(private scene: THREE.Scene) {}

  onActivate(cb: (cp: Checkpoint, index: number) => void): void {
    this.onActivateCb = cb;
  }

  add(position: THREE.Vector3, yaw: number, radius = 3): Checkpoint {
    const group = new THREE.Group();

    // Flat ring on the ground — more readable than a solid cylinder.
    const ringGeom = new THREE.RingGeometry(radius - 0.25, radius, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff2a2a, side: THREE.DoubleSide, transparent: true, opacity: 0.75,
    });
    const indicator = new THREE.Mesh(ringGeom, ringMat);
    indicator.rotation.x = -Math.PI / 2;
    indicator.position.set(0, 0.06, 0);
    group.add(indicator);

    // Four thin vertical bars at ring quadrants, narrow enough not to blind the player.
    const barMat = new THREE.MeshBasicMaterial({
      color: 0xff2a2a, transparent: true, opacity: 0.6,
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 6, 0.08), barMat);
    beam.position.set(0, 3, 0);
    for (let q = 0; q < 4; q++) {
      const b = beam.clone();
      const a = (q / 4) * Math.PI * 2;
      b.position.set(Math.cos(a) * radius, 3, Math.sin(a) * radius);
      group.add(b);
    }
    // The returned 'beam' is just a handle to one of the bars for material changes.

    group.position.copy(position);
    this.scene.add(group);

    const cp: Checkpoint = {
      position: position.clone(),
      yaw,
      radius,
      activated: false,
      indicator,
      beam,
      group,
    };
    this.checkpoints.push(cp);
    return cp;
  }

  update(playerPos: THREE.Vector3): void {
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (cp.activated) continue;
      const dx = playerPos.x - cp.position.x;
      const dz = playerPos.z - cp.position.z;
      const dy = playerPos.y - cp.position.y;
      if (Math.abs(dy) > 4) continue;
      if (dx * dx + dz * dz <= cp.radius * cp.radius) {
        cp.activated = true;
        this.lastActive = i;
        cp.group.visible = false;
        if (this.onActivateCb) this.onActivateCb(cp, i);
      }
    }
  }

  reset(): void {
    this.lastActive = 0;
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      cp.activated = false;
      cp.group.visible = true;
    }
    // The spawn checkpoint stays "activated" (invisible) so the player
    // can leave it without re-triggering sound.
    if (this.checkpoints.length) {
      this.checkpoints[0].activated = true;
      this.checkpoints[0].group.visible = false;
    }
  }

  getRespawn(): { position: THREE.Vector3; yaw: number } {
    const cp = this.checkpoints[this.lastActive];
    return { position: cp.position.clone(), yaw: cp.yaw };
  }
}
