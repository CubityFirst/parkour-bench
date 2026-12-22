import * as THREE from 'three';
import { PhysicsImproved } from './PhysicsImproved';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourSystem } from './ParkourSystem';
export class PlayerControllerV2 {
    constructor(canvas, startPos) {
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
        Object.defineProperty(this, "parkour", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "input", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: {
                forward: 0,
                right: 0,
                isSprinting: false,
                isSliding: false,
                cameraForward: new THREE.Vector3(0, 0, -1),
                cameraRight: new THREE.Vector3(1, 0, 0)
            }
        });
        Object.defineProperty(this, "keys", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: {}
        });
        Object.defineProperty(this, "mouseMovement", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: { x: 0, y: 0 }
        });
        Object.defineProperty(this, "isJumpPressed", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: false
        });
        Object.defineProperty(this, "jumpPressedLastFrame", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: false
        });
        Object.defineProperty(this, "isSliding", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: false
        });
        Object.defineProperty(this, "lastGroundedState", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: false
        });
        this.physics = new PhysicsImproved(startPos);
        this.camera = new FirstPersonCamera(canvas);
        this.camera.camera.position.copy(startPos);
        this.parkour = new ParkourSystem(this.physics, this.camera.camera);
        this.setupInputListeners(canvas);
    }
    setupInputListeners(canvas) {
        document.addEventListener('keydown', (e) => {
            const key = e.key.toLowerCase();
            this.keys[key] = true;
            if (e.key === ' ') {
                this.isJumpPressed = true;
                e.preventDefault();
            }
            if (key === 'c') {
                this.startSlide();
            }
            if (key === 'e') {
                this.parkour.checkVault(this.getTerrain());
            }
        });
        document.addEventListener('keyup', (e) => {
            const key = e.key.toLowerCase();
            this.keys[key] = false;
            if (e.key === ' ') {
                this.isJumpPressed = false;
                this.physics.releaseJump();
            }
        });
        canvas.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement) {
                this.mouseMovement.x = e.movementX;
                this.mouseMovement.y = e.movementY;
            }
        });
        document.addEventListener('pointerlockchange', () => {
            const isLocked = document.pointerLockElement === canvas;
            document.getElementById('crosshair')?.classList.toggle('visible', isLocked);
        });
    }
    getTerrain() {
        return [];
    }
    update(terrain, deltaTime) {
        // Parse input
        this.input.forward = (this.keys['w'] ? 1 : 0) - (this.keys['s'] ? 1 : 0);
        this.input.right = (this.keys['d'] ? 1 : 0) - (this.keys['a'] ? 1 : 0);
        this.input.isSprinting = this.keys['shift'] && this.physics.state.isGrounded;
        // Update camera direction vectors
        this.camera.camera.getWorldDirection(this.input.cameraForward);
        // Project forward to horizontal plane
        this.input.cameraForward.y = 0;
        this.input.cameraForward.normalize();
        // Calculate right vector (up × forward in right-handed coords)
        this.input.cameraRight.crossVectors(new THREE.Vector3(0, 1, 0), this.input.cameraForward).normalize();
        // Handle jumping
        if (this.isJumpPressed && !this.jumpPressedLastFrame) {
            this.physics.jump(this.input.isSprinting);
        }
        if (this.isJumpPressed) {
            this.physics.updateJump();
        }
        this.jumpPressedLastFrame = this.isJumpPressed;
        // Handle sliding
        if (this.keys['control'] || this.isSliding) {
            if (!this.isSliding && this.physics.state.isGrounded) {
                this.startSlide();
            }
            this.input.isSliding = true;
        }
        else {
            this.input.isSliding = false;
            this.isSliding = false;
        }
        // Update physics
        this.physics.update(this.input, terrain, deltaTime);
        // Check wall running and parkour
        this.parkour.checkWallRun(terrain);
        this.parkour.checkLedgeRecovery(terrain);
        // Landing detection for camera effect
        if (this.physics.state.isGrounded && !this.lastGroundedState) {
            this.camera.triggerLanding();
        }
        this.lastGroundedState = this.physics.state.isGrounded;
        // Update camera
        this.camera.rotate(this.mouseMovement.x, this.mouseMovement.y);
        this.camera.update(this.physics.state.position, this.physics.state.velocity, this.physics.state.isGrounded, deltaTime);
        this.mouseMovement.x = 0;
        this.mouseMovement.y = 0;
    }
    startSlide() {
        if (this.physics.state.isGrounded) {
            this.isSliding = true;
        }
    }
    setLookSensitivity(sensitivity) {
        this.camera.setLookSensitivity(sensitivity);
    }
    setMotionIntensity(intensity) {
        this.camera.setMotionIntensity(intensity);
    }
    reset(position) {
        this.physics.reset(position);
        this.camera.camera.position.copy(position);
        this.isSliding = false;
        this.isJumpPressed = false;
    }
    requestPointerLock(canvas) {
        canvas.requestPointerLock();
    }
    getPosition() {
        return this.physics.state.position.clone();
    }
    getVelocity() {
        return this.physics.state.velocity.clone();
    }
}
