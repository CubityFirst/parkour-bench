import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';
export class Level {
    constructor() {
        Object.defineProperty(this, "scene", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "collisionWorld", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "checkpoints", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "finishPosition", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: new THREE.Vector3(0, 0, 0)
        });
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87ceeb);
        this.scene.fog = new THREE.Fog(0x87ceeb, 150, 300);
        this.collisionWorld = new CollisionWorld();
        this.checkpoints = new CheckpointSystem();
        this.setup();
    }
    setup() {
        this.setupLighting();
        this.setupTerrain();
        this.setupCheckpoints();
    }
    setupLighting() {
        const sunLight = new THREE.DirectionalLight(0xffffff, 1.0);
        sunLight.position.set(50, 80, 30);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
        sunLight.shadow.camera.far = 200;
        sunLight.shadow.camera.left = -100;
        sunLight.shadow.camera.right = 100;
        sunLight.shadow.camera.top = 100;
        sunLight.shadow.camera.bottom = -100;
        this.scene.add(sunLight);
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);
        const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0xffffff, 0.3);
        this.scene.add(hemisphereLight);
    }
    setupTerrain() {
        // Section 1: Starting platform
        this.createPlatform(new THREE.Vector3(0, 0, 0), new THREE.Vector3(20, 1, 20), 0xffffff);
        // Section 2: First rooftop jump
        this.createPlatform(new THREE.Vector3(25, 2, 0), new THREE.Vector3(15, 1, 20), 0xf5f5f5);
        // Section 3: Higher rooftop
        this.createPlatform(new THREE.Vector3(50, 5, 0), new THREE.Vector3(15, 1, 20), 0xffffff);
        // Red platform indicator
        this.createPlatform(new THREE.Vector3(50, 5.1, -8), new THREE.Vector3(3, 0.2, 2), 0xff4444);
        // Section 4: Sliding challenge
        this.createPlatform(new THREE.Vector3(50, 5, 25), new THREE.Vector3(15, 1, 15), 0xf5f5f5);
        // Low obstacles for sliding
        for (let i = 0; i < 3; i++) {
            this.createPlatform(new THREE.Vector3(45 + i * 6, 6.5, 32), new THREE.Vector3(3, 0.5, 15), 0xdddddd);
        }
        // Section 5: Wall run gap
        this.createPlatform(new THREE.Vector3(50, 7, 50), new THREE.Vector3(15, 1, 10), 0xffffff);
        // Wall for wall running
        this.createPlatform(new THREE.Vector3(60, 8, 60), new THREE.Vector3(2, 10, 15), 0xff4444);
        // Platform after wall run
        this.createPlatform(new THREE.Vector3(65, 10, 60), new THREE.Vector3(10, 1, 15), 0xf5f5f5);
        // Section 6: Final sprint
        this.createPlatform(new THREE.Vector3(75, 10, 60), new THREE.Vector3(15, 1, 15), 0xffffff);
        // Finish platform
        const finishPos = new THREE.Vector3(90, 10, 60);
        this.createPlatform(finishPos, new THREE.Vector3(10, 1, 15), 0xffffff);
        this.createFinishMarker(new THREE.Vector3(90, 10.5, 60));
        this.finishPosition = finishPos.clone();
        // Background city
        this.createBackgroundCity();
    }
    setupCheckpoints() {
        this.checkpoints.addCheckpoint(new THREE.Vector3(0, 2, 0));
        this.checkpoints.addCheckpoint(new THREE.Vector3(25, 3, 0));
        this.checkpoints.addCheckpoint(new THREE.Vector3(50, 6, 0));
        this.checkpoints.addCheckpoint(new THREE.Vector3(50, 6, 25));
        this.checkpoints.addCheckpoint(new THREE.Vector3(50, 8, 50));
        this.checkpoints.addCheckpoint(new THREE.Vector3(75, 11, 60));
    }
    createPlatform(position, size, color) {
        const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
        const material = new THREE.MeshStandardMaterial({
            color,
            roughness: 0.7,
            metalness: 0.1
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.collisionWorld.addStaticMesh(mesh);
        return mesh;
    }
    createFinishMarker(position) {
        const geometry = new THREE.SphereGeometry(2, 16, 16);
        const material = new THREE.MeshBasicMaterial({ color: 0xffd700 });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(position);
        mesh.scale.set(1, 0.3, 1);
        this.scene.add(mesh);
    }
    createBackgroundCity() {
        const buildingCount = 15;
        for (let i = 0; i < buildingCount; i++) {
            const angle = (i / buildingCount) * Math.PI * 2;
            const distance = 150 + Math.random() * 50;
            const x = Math.cos(angle) * distance;
            const z = Math.sin(angle) * distance;
            const height = 40 + Math.random() * 60;
            const width = 15 + Math.random() * 20;
            const depth = 15 + Math.random() * 20;
            const geometry = new THREE.BoxGeometry(width, height, depth);
            const hue = 0.6 + Math.random() * 0.1;
            const material = new THREE.MeshStandardMaterial({
                color: new THREE.Color().setHSL(hue, 0.5, 0.7),
                roughness: 0.5,
                metalness: 0.2
            });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(x, height * 0.5, z);
            mesh.castShadow = true;
            this.scene.add(mesh);
        }
    }
    checkFinish(playerPos) {
        const distance = playerPos.distanceTo(this.finishPosition);
        return distance < 15;
    }
    checkCheckpoint(playerPos) {
        for (let i = this.checkpoints.currentCheckpoint; i < this.checkpoints.checkpoints.length; i++) {
            const checkpointPos = this.checkpoints.checkpoints[i].position;
            const distance = playerPos.distanceTo(checkpointPos);
            if (distance < 10) {
                this.checkpoints.setCurrentCheckpoint(i);
            }
        }
    }
    dispose() {
        this.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
                obj.geometry.dispose();
                if (obj.material instanceof THREE.Material) {
                    obj.material.dispose();
                }
            }
        });
    }
}
