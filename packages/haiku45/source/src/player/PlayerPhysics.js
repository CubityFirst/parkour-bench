import * as THREE from 'three';
export class PlayerPhysics {
    constructor(startPos) {
        Object.defineProperty(this, "state", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "height", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 1.7
        });
        Object.defineProperty(this, "radius", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0.3
        });
        Object.defineProperty(this, "slideHeight", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 1.0
        });
        // Movement
        Object.defineProperty(this, "moveSpeed", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 7.0
        });
        Object.defineProperty(this, "sprintSpeed", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 11.0
        });
        Object.defineProperty(this, "acceleration", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 20.0
        });
        Object.defineProperty(this, "friction", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 15.0
        });
        Object.defineProperty(this, "airFriction", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 2.0
        });
        // Jumping
        Object.defineProperty(this, "jumpForce", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 10.0
        });
        Object.defineProperty(this, "maxJumpDuration", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0.1
        });
        Object.defineProperty(this, "jumpDuration", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0
        });
        Object.defineProperty(this, "gravity", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 25.0
        });
        Object.defineProperty(this, "coyoteTime", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0.1
        });
        // Wall running
        Object.defineProperty(this, "wallRunGravity", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 3.0
        });
        Object.defineProperty(this, "wallRunDuration", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0
        });
        Object.defineProperty(this, "maxWallRunTime", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 2.0
        });
        // Sliding
        Object.defineProperty(this, "slideFriction", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 8.0
        });
        Object.defineProperty(this, "fixedDeltaTime", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 1 / 60
        });
        Object.defineProperty(this, "groundRayDistance", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 2.0
        });
        this.state = {
            position: startPos.clone(),
            velocity: new THREE.Vector3(),
            isGrounded: false,
            isWallRunning: false,
            wallRunDirection: 0,
            canDoubleJump: true,
            coyoteCounter: 0,
            jumpBufferCounter: 0
        };
    }
    update(input, terrain, deltaTime) {
        this.state.coyoteCounter += deltaTime;
        this.state.jumpBufferCounter += deltaTime;
        const targetSpeed = input.isSprinting ? this.sprintSpeed : this.moveSpeed;
        const currentHeight = input.isSliding ? this.slideHeight : this.height;
        // Check ground
        this.checkGround(terrain);
        // Handle wall running
        if (this.state.isWallRunning) {
            this.updateWallRun(input, terrain, deltaTime);
        }
        else {
            this.wallRunDuration = 0;
        }
        // Apply gravity
        if (this.state.isWallRunning) {
            this.state.velocity.y -= this.wallRunGravity * deltaTime;
        }
        else {
            this.state.velocity.y -= this.gravity * deltaTime;
        }
        // Movement
        const direction = new THREE.Vector3();
        direction.x = input.forward * Math.sin(this.state.position.z) * 0.1 + input.right;
        direction.z = input.forward * Math.cos(this.state.position.z) * 0.1;
        direction.normalize();
        const targetVelocity = direction.multiplyScalar(targetSpeed);
        const moveAccel = this.state.isGrounded ? this.acceleration : this.airFriction;
        this.state.velocity.x += (targetVelocity.x - this.state.velocity.x) * moveAccel * this.fixedDeltaTime;
        this.state.velocity.z += (targetVelocity.z - this.state.velocity.z) * moveAccel * this.fixedDeltaTime;
        if (input.isSliding && this.state.isGrounded) {
            this.state.velocity.x *= (1 - this.slideFriction * this.fixedDeltaTime);
            this.state.velocity.z *= (1 - this.slideFriction * this.fixedDeltaTime);
        }
        else if (this.state.isGrounded) {
            this.state.velocity.x *= (1 - this.friction * this.fixedDeltaTime);
            this.state.velocity.z *= (1 - this.friction * this.fixedDeltaTime);
        }
        // Apply velocity
        this.state.position.add(this.state.velocity.clone().multiplyScalar(this.fixedDeltaTime));
        // Collision detection
        this.resolveCollisions(terrain, currentHeight);
        // Keep coyote time active
        if (this.state.isGrounded) {
            this.state.coyoteCounter = 0;
        }
    }
    jump(isSprinting) {
        const canJump = this.state.coyoteCounter <= this.coyoteTime || this.state.isGrounded;
        if (canJump) {
            this.jumpDuration = this.maxJumpDuration;
            this.state.velocity.y = this.jumpForce;
            this.state.isGrounded = false;
            this.state.coyoteCounter = this.coyoteTime + 0.01;
        }
    }
    updateJump() {
        if (this.jumpDuration > 0) {
            this.state.velocity.y += this.jumpForce * 0.5 * (1 / 60);
            this.jumpDuration -= 1 / 60;
        }
    }
    releaseJump() {
        this.jumpDuration = 0;
    }
    startWallRun(direction) {
        this.state.isWallRunning = true;
        this.state.wallRunDirection = direction;
        this.wallRunDuration = 0;
    }
    stopWallRun() {
        this.state.isWallRunning = false;
        this.wallRunDuration = 0;
    }
    updateWallRun(input, _terrain, deltaTime) {
        this.wallRunDuration += deltaTime;
        if (this.wallRunDuration > this.maxWallRunTime) {
            this.stopWallRun();
            return;
        }
        const moveDir = new THREE.Vector3(input.forward, 0, input.right).normalize();
        if (moveDir.length() > 0) {
            this.state.velocity.copy(moveDir.multiplyScalar(this.moveSpeed));
        }
    }
    checkGround(terrain) {
        const rayOrigin = this.state.position.clone();
        const rayDir = new THREE.Vector3(0, -1, 0);
        this.state.isGrounded = false;
        for (const object of terrain) {
            const raycaster = new THREE.Raycaster(rayOrigin, rayDir, 0, this.groundRayDistance + 0.1);
            const intersects = raycaster.intersectObject(object, true);
            if (intersects.length > 0) {
                const hit = intersects[0];
                if (hit.distance <= this.groundRayDistance) {
                    this.state.isGrounded = true;
                    this.state.velocity.y = Math.max(this.state.velocity.y, 0);
                    this.state.position.y = hit.point.y + this.height * 0.5;
                }
            }
        }
    }
    resolveCollisions(terrain, _height) {
        for (const object of terrain) {
            const raycaster = new THREE.Raycaster(this.state.position.clone(), new THREE.Vector3(this.state.velocity.x, 0, this.state.velocity.z).normalize(), 0, this.radius);
            const intersects = raycaster.intersectObject(object, true);
            if (intersects.length > 0) {
                const hit = intersects[0];
                if (hit.distance < this.radius && hit.normal) {
                    this.state.position.sub(new THREE.Vector3(hit.normal.x, 0, hit.normal.z)
                        .normalize()
                        .multiplyScalar(this.radius - hit.distance + 0.01));
                    this.state.velocity.x = 0;
                    this.state.velocity.z = 0;
                }
            }
        }
    }
    reset(position) {
        this.state.position.copy(position);
        this.state.velocity.set(0, 0, 0);
        this.state.isGrounded = false;
        this.state.isWallRunning = false;
        this.state.coyoteCounter = 0;
        this.jumpDuration = 0;
    }
}
