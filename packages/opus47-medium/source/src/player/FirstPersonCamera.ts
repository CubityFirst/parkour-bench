import * as THREE from 'three';
import { PlayerController } from './PlayerController';

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;
  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(78, aspect, 0.05, 1200);
  }

  update(p: PlayerController) {
    const eye = new THREE.Vector3();
    p.getEyePos(eye);
    eye.y += p.getHeadBobOffset();
    this.camera.position.copy(eye);

    const euler = new THREE.Euler(p.pitch, p.yaw, p.cameraRoll + p.wallTilt, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);

    const targetFov = p.fovBase + p.fovBoost;
    this.camera.fov += (targetFov - this.camera.fov) * 0.1;
    this.camera.updateProjectionMatrix();
  }
}
