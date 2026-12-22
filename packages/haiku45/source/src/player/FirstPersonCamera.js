import * as THREE from 'three';
export class FirstPersonCamera {
    constructor(canvas) {
        Object.defineProperty(this, "camera", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "euler", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: new THREE.Euler(0, 0, 0, 'YXZ')
        });
        Object.defineProperty(this, "lookSensitivity", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 1.0
        });
        Object.defineProperty(this, "baseFieldOfView", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 70
        });
        Object.defineProperty(this, "maxFieldOfView", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 85
        });
        Object.defineProperty(this, "motionIntensity", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 1.0
        });
        // Head bob
        Object.defineProperty(this, "bobCycle", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0
        });
        Object.defineProperty(this, "bobAmount", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0.015
        });
        Object.defineProperty(this, "bobFrequency", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 7
        });
        // Landing
        Object.defineProperty(this, "landingImpact", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0
        });
        this.camera = new THREE.PerspectiveCamera(this.baseFieldOfView, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
    }
    update(playerPos, playerVel, isGrounded, deltaTime) {
        this.camera.position.copy(playerPos);
        // Speed-based FOV
        const speed = new THREE.Vector2(playerVel.x, playerVel.z).length();
        const targetFOV = this.baseFieldOfView + (speed / 15) * (this.maxFieldOfView - this.baseFieldOfView);
        this.camera.fov += (targetFOV - this.camera.fov) * 5 * deltaTime;
        // Head bob
        if (isGrounded && speed > 2) {
            this.bobCycle += deltaTime * this.bobFrequency;
            const bobY = Math.sin(this.bobCycle) * this.bobAmount * this.motionIntensity * (speed / 10);
            const bobX = Math.cos(this.bobCycle * 0.5) * this.bobAmount * 0.5 * this.motionIntensity;
            this.camera.position.y += bobY;
            this.euler.z = bobX * this.motionIntensity;
        }
        else {
            this.bobCycle = 0;
            this.euler.z += (0 - this.euler.z) * 5 * deltaTime;
        }
        // Landing impact
        if (this.landingImpact > 0) {
            this.camera.position.y -= this.landingImpact * 0.1 * this.motionIntensity;
            this.landingImpact -= deltaTime * 10;
        }
        this.camera.updateProjectionMatrix();
        this.camera.quaternion.setFromEuler(this.euler);
    }
    setLookSensitivity(sensitivity) {
        this.lookSensitivity = sensitivity;
    }
    setMotionIntensity(intensity) {
        this.motionIntensity = intensity;
    }
    rotate(deltaX, deltaY) {
        this.euler.setFromQuaternion(this.camera.quaternion);
        this.euler.y -= deltaX * this.lookSensitivity * 0.001;
        this.euler.x -= deltaY * this.lookSensitivity * 0.001;
        this.euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.euler.x));
    }
    triggerLanding() {
        this.landingImpact = 0.5;
    }
    onWindowResize(width, height) {
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }
}
