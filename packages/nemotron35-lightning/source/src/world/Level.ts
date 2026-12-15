import * as THREE from 'three';

export class Level {
  private scene: THREE.Scene;
  private ground: THREE.Mesh;
  private rooftops: THREE.Group;
  private obstacles: THREE.Object3D[];
  private checkpoints: THREE.Vector3[];
  private redIndicators: THREE.Group;
  private backgroundBuildings: THREE.Group;
  
  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.obstacles = [];
    this.checkpoints = [];
    this.redIndicators = new THREE.Group();
    this.backgroundBuildings = new THREE.Group();
    this.scene.add(this.redIndicators);
    this.scene.add(this.backgroundBuildings);
  }
  
  generate(): void {
    this.createGround();
    this.createRooftops();
    this.createObstacles();
    this.createCheckpoints();
    this.createRedIndicators();
    this.createBackgroundBuildings();
  }
  
  /** Get collision data for a player position */
  public getCollisionData(position: THREE.Vector3): {
    forward: boolean;
    backward: boolean;
    left: boolean;
    right: boolean;
    canJump: boolean;
    ledgeAvailable: THREE.Vector3 | null;
    wallNormal: THREE.Vector3 | null;
  } {
    // Simple collision detection - cast rays from player position
    // to check in each direction
    
    const rayLength = 1.5; // Check distance
    const playerRadius = 0.3; // Player capsule radius
    
    // Get the rooftop group for collision checking
    let rooftopBounds: THREE.Box3 | null = null;
    for (const rooftop of this.rooftops.children) {
      const box = new THREE.Box3().setFromObject(rooftop);
      if (!rooftopBounds) rooftopBounds = new THREE.Box3();
      rooftopBounds.merge(box);
    }
    
    // Also check background buildings
    for (const building of this.backgroundBuildings.children) {
      const box = new THREE.Box3().setFromObject(building);
      if (box.containsPoint(position)) {
        // Player is inside a building - treat as collision
      }
    }
    
    // If no bounds, assume safe
    if (!rooftopBounds) {
      return {
        forward: true,
        backward: true,
        left: true,
        right: true,
        canJump: true,
        ledgeAvailable: null,
        wallNormal: null,
      };
    }
    
    // Check collision in each direction using raycasts
    const forwardDir = new THREE.Vector3(0, 0, -1); // Forward is -Z in Three.js
    const backwardDir = new THREE.Vector3(0, 0, 1);
    const leftDir = new THREE.Vector3(-1, 0, 0);
    const rightDir = new THREE.Vector3(1, 0, 0);
    
    // Start rays slightly above ground
    const rayOrigin = position.clone().add(new THREE.Vector3(0, 1.5, 0));
    
    // Check forward
    const forwardRay = new THREE.Raycaster(rayOrigin, forwardDir, 0, rayLength);
    const forwardHits = forwardRay.intersectObjects(this.getCollidableObjects());
    const forwardClear = forwardHits.length === 0 && !this.pointCollidesWithBounds(rayOrigin.clone().add(forwardDir.clone().multiplyScalar(rayLength)), rooftopBounds);
    
    // Check backward
    const backwardRay = new THREE.Raycaster(rayOrigin, backwardDir, 0, rayLength);
    const backwardHits = backwardRay.intersectObjects(this.getCollidableObjects());
    const backwardClear = backwardHits.length === 0 && !this.pointCollidesWithBounds(rayOrigin.clone().add(backwardDir.clone().multiplyScalar(rayLength)), rooftopBounds);
    
    // Check left
    const leftRay = new THREE.Raycaster(rayOrigin, leftDir, 0, rayLength);
    const leftHits = leftRay.intersectObjects(this.getCollidableObjects());
    const leftClear = leftHits.length === 0 && !this.pointCollidesWithBounds(rayOrigin.clone().add(leftDir.clone().multiplyScalar(rayLength)), rooftopBounds);
    
    // Check right
    const rightRay = new THREE.Raycaster(rayOrigin, rightDir, 0, rayLength);
    const rightHits = rightRay.intersectObjects(this.getCollidableObjects());
    const rightClear = rightHits.length === 0 && !this.pointCollidesWithBounds(rayOrigin.clone().add(rightDir.clone().multiplyScalar(rayLength)), rooftopBounds);
    
    // Can jump if player is grounded (standing on something)
    const canJump = this.isPlayerGrounded(position);
    
    // Check for ledge and wall
    const ledgeInfo = this.checkLedge(position);
    const wallInfo = this.checkWall(position);
    
    return {
      forward: forwardClear,
      backward: backwardClear,
      left: leftClear,
      right: rightClear,
      canJump,
      ledgeAvailable: ledgeInfo.available ? ledgeInfo.position : null,
      wallNormal: wallInfo.normal || null,
    };
  }
  
  /** Get all collidable objects in the scene */
  private getCollidableObjects(): THREE.Object3D[] {
    const objects: THREE.Object3D[] = [];
    
    // Add rooftop meshes
    for (const rooftop of this.rooftops.children) {
      if (rooftop.isMesh) {
        objects.push(rooftop);
      }
    }
    
    // Add obstacle meshes
    for (const obs of this.obstacles) {
      if (obs.isMesh) {
        objects.push(obs);
      }
    }
    
    return objects;
  }
  
  /** Check if a point collides with the rooftop bounds */
  private pointCollidesWithBounds(point: THREE.Vector3, bounds: THREE.Box3): boolean {
    return bounds.containsPoint(point);
  }
  
  /** Check if player is grounded */
  private isPlayerGrounded(position: THREE.Vector3): boolean {
    // Cast a short downward ray to check if player is on ground
    const rayOrigin = position.clone().add(new THREE.Vector3(0, 0.5, 0)); // Bottom of capsule
    const rayDown = new THREE.Vector3(0, -1, 0);
    
    const ray = new THREE.Raycaster(rayOrigin, rayDown, 0, 0.6);
    const hits = ray.intersectObjects(this.getCollidableObjects());
    
    return hits.length > 0; // Grounded if something hit
  }
  
  /** Check for ledge grab opportunity */
  private checkLedge(position: THREE.Vector3): { available: boolean; position: THREE.Vector3 } | null {
    // Check if there's a ledge nearby that the player can grab
    // Cast rays downward from player sides to detect overhangs
    
    const checkPositions = [
      position.clone().add(new THREE.Vector3(-0.3, 1, 0)), // left side
      position.clone().add(new THREE.Vector3(0.3, 1, 0)),  // right side
    ];
    
    for (const checkPos of checkPositions) {
      // Raycast down
      const ray = new THREE.Raycaster(checkPos, new THREE.Vector3(0, -1, 0), 0, 2.0);
      const hits = ray.intersectObjects(this.getCollidableObjects());
      
      if (hits.length > 0) {
        const hitDistance = hits[0].distance;
        const hitPoint = hits[0].point.clone();
        
        // Check if there's space beside the player at the same height
        // This is a simplified check - if we hit something below us and there's
        // a ledge edge nearby, it's grabable
        if (hitDistance < 1.5) {
          return { available: true, position: hitPoint };
        }
      }
    }
    
    return null;
  }
  
  /** Check for wall run surface */
  private checkWall(position: THREE.Vector3): { normal: THREE.Vector3 } | null {
    // Simple wall detection - cast rays from player sides
    // to detect nearby vertical surfaces
    
    const checkPositions = [
      position.clone().add(new THREE.Vector3(-0.4, 0, 0)), // left
      position.clone().add(new THREE.Vector3(0.4, 0, 0)),  // right
    ];
    
    for (const checkPos of checkPositions) {
      // Raycast horizontally forward and backward
      const forwardRay = new THREE.Raycaster(checkPos, new THREE.Vector3(0, 0, -1), 0, 3.0);
      const backwardRay = new THREE.Raycaster(checkPos, new THREE.Vector3(0, 0, 1), 0, 3.0);
      
      const forwardHits = forwardRay.intersectObjects(this.getCollidableObjects());
      const backwardHits = backwardRay.intersectObjects(this.getCollidableObjects());
      
      // If we hit something on both sides at similar distances, it's a wall
      if (forwardHits.length > 0 && backwardHits.length > 0) {
        const forwardDist = forwardHits[0].distance;
        const backwardDist = backwardHits[0].distance;
        const avgDist = (forwardDist + backwardDist) / 2;
        
        if (avgDist < 3.0) {
          // Calculate wall normal approximately
          const normal = new THREE.Vector3(0, 0, forwardDist > backwardDist ? 1 : -1);
          return { normal };
        }
      }
    }
    
    return null;
  }
  
  /** Dispose of level resources */
  dispose(): void {
    this.scene.remove(this.ground);
    this.rooftops.children.forEach(child => this.scene.remove(child));
    this.scene.remove(this.redIndicators);
    this.scene.remove(this.backgroundBuildings);
  }
}