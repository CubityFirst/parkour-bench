import * as THREE from 'three';
export class ParkourSystem {
    constructor(physics, camera) {
        Object.defineProperty(this, "physics", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "camera", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        this.physics = physics;
        this.camera = camera;
    }
    checkVault(terrain) {
        if (!this.physics.state.isGrounded)
            return false;
        const rayOrigin = this.physics.state.position.clone();
        const rayDir = new THREE.Vector3();
        this.camera.getWorldDirection(rayDir);
        rayDir.normalize();
        for (const object of terrain) {
            const raycaster = new THREE.Raycaster(rayOrigin, rayDir, 0, 2);
            const intersects = raycaster.intersectObject(object, true);
            if (intersects.length > 0) {
                const hit = intersects[0];
                if (hit.distance > 0.3 && hit.distance < 1.5 && hit.normal && Math.abs(hit.normal.y) < 0.5) {
                    this.performVault();
                    return true;
                }
            }
        }
        return false;
    }
    performVault() {
        const rayDir = new THREE.Vector3();
        this.camera.getWorldDirection(rayDir);
        rayDir.y = 0;
        rayDir.normalize();
        this.physics.state.velocity.copy(rayDir.multiplyScalar(8));
        this.physics.state.velocity.y = 5;
    }
    checkWallRun(terrain) {
        if (this.physics.state.isGrounded || Math.abs(this.physics.state.velocity.y) < 2) {
            this.physics.stopWallRun();
            return;
        }
        const speed = new THREE.Vector2(this.physics.state.velocity.x, this.physics.state.velocity.z).length();
        if (speed < 6) {
            this.physics.stopWallRun();
            return;
        }
        const rayDir = new THREE.Vector3();
        this.camera.getWorldDirection(rayDir);
        rayDir.y = 0;
        rayDir.normalize();
        const rightDir = new THREE.Vector3(-rayDir.z, 0, rayDir.x).normalize();
        const leftDir = rightDir.clone().negate();
        let hitRight = false;
        let hitLeft = false;
        for (const object of terrain) {
            const rightRay = new THREE.Raycaster(this.physics.state.position.clone(), rightDir, 0, 1.2);
            const leftRay = new THREE.Raycaster(this.physics.state.position.clone(), leftDir, 0, 1.2);
            const rightHits = rightRay.intersectObject(object, true);
            const leftHits = leftRay.intersectObject(object, true);
            if (rightHits.length > 0 && rightHits[0].normal && Math.abs(rightHits[0].normal.y) < 0.5) {
                hitRight = true;
            }
            if (leftHits.length > 0 && leftHits[0].normal && Math.abs(leftHits[0].normal.y) < 0.5) {
                hitLeft = true;
            }
        }
        if (hitRight) {
            this.physics.startWallRun(1);
        }
        else if (hitLeft) {
            this.physics.startWallRun(-1);
        }
        else {
            this.physics.stopWallRun();
        }
    }
    checkLedgeRecovery(terrain) {
        if (this.physics.state.isGrounded)
            return;
        const rayOrigin = this.physics.state.position.clone();
        rayOrigin.y -= 0.5;
        const rayDir = new THREE.Vector3();
        this.camera.getWorldDirection(rayDir);
        rayDir.y = 0;
        rayDir.normalize();
        for (const object of terrain) {
            const raycaster = new THREE.Raycaster(rayOrigin, rayDir, 0, 2);
            const intersects = raycaster.intersectObject(object, true);
            if (intersects.length > 0) {
                const hit = intersects[0];
                const surface = hit.point.y;
                const playerBottom = this.physics.state.position.y - this.physics.height * 0.5;
                if (surface > playerBottom && surface < playerBottom + 1.5) {
                    this.physics.state.position.y = surface + this.physics.height * 0.5;
                    this.physics.state.velocity.y = 0;
                    this.physics.state.isGrounded = true;
                }
            }
        }
    }
}
