import * as THREE from 'three';

export interface CollisionInfo {
  colliding: boolean;
  normal: THREE.Vector3;
  depth: number;
  point: THREE.Vector3;
}

export interface RaycastResult {
  hit: boolean;
  distance: number;
  normal: THREE.Vector3;
  point: THREE.Vector3;
  object: THREE.Object3D | null;
}

export interface Collider {
  type: 'box' | 'cylinder' | 'plane';
  position: THREE.Vector3;
  rotation: THREE.Euler;
  size: THREE.Vector3; // For box: half-extents. For cylinder: x=radius, y=halfHeight. For plane: x=width, z=depth
  isTrigger?: boolean;
  userData?: unknown;
}

export class CollisionWorld {
  private colliders: Collider[] = [];
  private raycastTargets: THREE.Mesh[] = [];
  private scene: THREE.Scene;

  constructor(scene?: THREE.Scene) {
    this.scene = scene || new THREE.Scene();
  }

  public setScene(scene: THREE.Scene): void {
    this.scene = scene;
  }

  public addBoxCollider(position: THREE.Vector3, size: THREE.Vector3, rotation: THREE.Euler = new THREE.Euler(), isTrigger: boolean = false, userData?: unknown): void {
    this.colliders.push({
      type: 'box',
      position: position.clone(),
      rotation: rotation.clone(),
      size: size.clone(),
      isTrigger,
      userData
    });
  }

  public addCylinderCollider(position: THREE.Vector3, radius: number, halfHeight: number, isTrigger: boolean = false, userData?: unknown): void {
    this.colliders.push({
      type: 'cylinder',
      position: position.clone(),
      rotation: new THREE.Euler(),
      size: new THREE.Vector3(radius, halfHeight, 0),
      isTrigger,
      userData
    });
  }

  public addPlaneCollider(position: THREE.Vector3, width: number, depth: number, rotation: THREE.Euler = new THREE.Euler(), isTrigger: boolean = false, userData?: unknown): void {
    this.colliders.push({
      type: 'plane',
      position: position.clone(),
      rotation: rotation.clone(),
      size: new THREE.Vector3(width, 0, depth),
      isTrigger,
      userData
    });
  }

  public addMeshCollider(mesh: THREE.Mesh): void {
    this.raycastTargets.push(mesh);
  }

  public removeMeshCollider(mesh: THREE.Mesh): void {
    const index = this.raycastTargets.indexOf(mesh);
    if (index !== -1) {
      this.raycastTargets.splice(index, 1);
    }
  }

  public clear(): void {
    this.colliders = [];
    this.raycastTargets = [];
  }

  public getCollisionInfo(position: THREE.Vector3, radius: number): CollisionInfo {
    let closestNormal = new THREE.Vector3();
    let closestDepth = 0;
    let closestPoint = new THREE.Vector3();
    let colliding = false;

    for (const collider of this.colliders) {
      if (collider.isTrigger) continue;

      let normal = new THREE.Vector3();
      let depth = 0;
      let point = new THREE.Vector3();

      if (this.checkSphereCollider(position, radius, collider, normal, depth, point)) {
        if (!colliding || depth > closestDepth) {
          colliding = true;
          closestNormal.copy(normal);
          closestDepth = depth;
          closestPoint.copy(point);
        }
      }
    }

    return {
      colliding,
      normal: closestNormal,
      depth: closestDepth,
      point: closestPoint
    };
  }

  private checkSphereCollider(
    spherePos: THREE.Vector3,
    sphereRadius: number,
    collider: Collider,
    outNormal: THREE.Vector3,
    outDepth: number,
    outPoint: THREE.Vector3
  ): boolean {
    switch (collider.type) {
      case 'box':
        return this.checkSphereBox(spherePos, sphereRadius, collider, outNormal, outDepth, outPoint);
      case 'cylinder':
        return this.checkSphereCylinder(spherePos, sphereRadius, collider, outNormal, outDepth, outPoint);
      case 'plane':
        return this.checkSpherePlane(spherePos, sphereRadius, collider, outNormal, outDepth, outPoint);
    }
    return false;
  }

  private checkSphereBox(
    spherePos: THREE.Vector3,
    sphereRadius: number,
    box: Collider,
    outNormal: THREE.Vector3,
    outDepth: number,
    outPoint: THREE.Vector3
  ): boolean {
    const invRot = new THREE.Quaternion().setFromEuler(box.rotation).invert();
    const localPos = spherePos.clone().sub(box.position).applyQuaternion(invRot);
    
    const halfExtents = box.size;
    const closest = new THREE.Vector3(
      THREE.MathUtils.clamp(localPos.x, -halfExtents.x, halfExtents.x),
      THREE.MathUtils.clamp(localPos.y, -halfExtents.y, halfExtents.y),
      THREE.MathUtils.clamp(localPos.z, -halfExtents.z, halfExtents.z)
    );

    const diff = localPos.clone().sub(closest);
    const distSq = diff.lengthSq();
    const radiusSq = sphereRadius * sphereRadius;

    if (distSq >= radiusSq) return false;

    const dist = Math.sqrt(distSq);
    if (dist > 0) {
      outNormal.copy(diff).normalize().applyQuaternion(new THREE.Quaternion().setFromEuler(box.rotation));
    } else {
      const faceDists = [
        halfExtents.x - Math.abs(localPos.x),
        halfExtents.y - Math.abs(localPos.y),
        halfExtents.z - Math.abs(localPos.z)
      ];
      let minFace = 0;
      for (let i = 1; i < 3; i++) {
        if (faceDists[i] < faceDists[minFace]) minFace = i;
      }
      const normals = [
        new THREE.Vector3(localPos.x > 0 ? 1 : -1, 0, 0),
        new THREE.Vector3(0, localPos.y > 0 ? 1 : -1, 0),
        new THREE.Vector3(0, 0, localPos.z > 0 ? 1 : -1)
      ];
      outNormal.copy(normals[minFace]).applyQuaternion(new THREE.Quaternion().setFromEuler(box.rotation));
    }

    outDepth = sphereRadius - dist;
    // Compute the actual surface point on the box
    const surfacePoint = new THREE.Vector3();
    const absNormal = new THREE.Vector3(Math.abs(outNormal.x), Math.abs(outNormal.y), Math.abs(outNormal.z));
    if (absNormal.x > absNormal.y && absNormal.x > absNormal.z) {
      surfacePoint.set(outNormal.x > 0 ? halfExtents.x : -halfExtents.x, localPos.y, localPos.z);
    } else if (absNormal.y > absNormal.z) {
      surfacePoint.set(localPos.x, outNormal.y > 0 ? halfExtents.y : -halfExtents.y, localPos.z);
    } else {
      surfacePoint.set(localPos.x, localPos.y, outNormal.z > 0 ? halfExtents.z : -halfExtents.z);
    }
    surfacePoint.applyQuaternion(new THREE.Quaternion().setFromEuler(box.rotation)).add(box.position);
    outPoint.copy(surfacePoint);
    return true;
  }

  private checkSphereCylinder(
    spherePos: THREE.Vector3,
    sphereRadius: number,
    cyl: Collider,
    outNormal: THREE.Vector3,
    outDepth: number,
    outPoint: THREE.Vector3
  ): boolean {
    const radius = cyl.size.x;
    const halfHeight = cyl.size.y;
    
    const localPos = spherePos.clone().sub(cyl.position);
    const distXZ = Math.sqrt(localPos.x * localPos.x + localPos.z * localPos.z);
    
    if (localPos.y < -halfHeight || localPos.y > halfHeight) {
      if (distXZ > radius + sphereRadius) return false;
      
      const yDist = localPos.y > 0 ? localPos.y - halfHeight : -halfHeight - localPos.y;
      if (yDist > sphereRadius) return false;
      
      outNormal.set(0, localPos.y > 0 ? 1 : -1, 0);
      outDepth = sphereRadius - yDist;
      outPoint.copy(cyl.position).add(new THREE.Vector3(0, localPos.y > 0 ? halfHeight : -halfHeight, 0));
      return true;
    }

    if (distXZ > radius + sphereRadius) return false;
    
    if (distXZ > 0) {
      outNormal.set(localPos.x / distXZ, 0, localPos.z / distXZ);
    } else {
      outNormal.set(1, 0, 0);
    }
    
    outDepth = radius + sphereRadius - distXZ;
    outPoint.copy(cyl.position).addScaledVector(outNormal, radius);
    return true;
  }

  private checkSpherePlane(
    spherePos: THREE.Vector3,
    sphereRadius: number,
    plane: Collider,
    outNormal: THREE.Vector3,
    outDepth: number,
    outPoint: THREE.Vector3
  ): boolean {
    const planeNormal = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion().setFromEuler(plane.rotation));
    const planePoint = plane.position.clone();
    
    const dist = (spherePos.clone().sub(planePoint)).dot(planeNormal);
    
    if (dist > sphereRadius || dist < -sphereRadius) return false;
    
    const proj = spherePos.clone().sub(planePoint).addScaledVector(planeNormal, -dist);
    const halfWidth = plane.size.x * 0.5;
    const halfDepth = plane.size.z * 0.5;
    
    const right = new THREE.Vector3().crossVectors(planeNormal, new THREE.Vector3(0, 1, 0)).normalize();
    if (right.lengthSq() === 0) right.set(1, 0, 0);
    const forward = new THREE.Vector3().crossVectors(right, planeNormal).normalize();
    
    const localX = proj.dot(right);
    const localZ = proj.dot(forward);
    
    if (Math.abs(localX) > halfWidth || Math.abs(localZ) > halfDepth) return false;
    
    outNormal.copy(planeNormal);
    outDepth = sphereRadius - dist;
    outPoint.copy(spherePos).addScaledVector(planeNormal, -dist);
    return true;
  }

  public castRay(origin: THREE.Vector3, direction: THREE.Vector3, maxDistance: number): RaycastResult {
    const ray = new THREE.Raycaster(origin, direction.normalize(), 0, maxDistance);
    
    let closestResult: RaycastResult = {
      hit: false,
      distance: maxDistance,
      normal: new THREE.Vector3(),
      point: new THREE.Vector3(),
      object: null
    };

    for (const collider of this.colliders) {
      if (collider.isTrigger) continue;
      
      const result = this.raycastCollider(ray, collider);
      if (result.hit && result.distance < closestResult.distance) {
        closestResult = result;
      }
    }

    for (const mesh of this.raycastTargets) {
      const intersects = ray.intersectObject(mesh, true);
      if (intersects.length > 0 && intersects[0].distance < closestResult.distance) {
        const hit = intersects[0];
        closestResult = {
          hit: true,
          distance: hit.distance,
          normal: hit.face?.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)).normalize() || new THREE.Vector3(0, 1, 0),
          point: hit.point.clone(),
          object: mesh
        };
      }
    }

    return closestResult;
  }

  private raycastCollider(ray: THREE.Raycaster, collider: Collider): RaycastResult {
    const result: RaycastResult = {
      hit: false,
      distance: 0,
      normal: new THREE.Vector3(),
      point: new THREE.Vector3(),
      object: null
    };

    switch (collider.type) {
      case 'box':
        return this.raycastBox(ray, collider);
      case 'cylinder':
        return this.raycastCylinder(ray, collider);
      case 'plane':
        return this.raycastPlane(ray, collider);
    }
    return result;
  }

  private raycastBox(ray: THREE.Raycaster, box: Collider): RaycastResult {
    const invRot = new THREE.Quaternion().setFromEuler(box.rotation).invert();
    const localOrigin = ray.ray.origin.clone().sub(box.position).applyQuaternion(invRot);
    const localDir = ray.ray.direction.clone().applyQuaternion(invRot);
    
    const halfExtents = box.size;
    const tMin = new THREE.Vector3();
    const tMax = new THREE.Vector3();
    
    for (let i = 0; i < 3; i++) {
      const invDir = 1 / localDir.getComponent(i);
      const originComp = localOrigin.getComponent(i);
      const minComp = -halfExtents.getComponent(i);
      const maxComp = halfExtents.getComponent(i);
      
      let t1 = (minComp - originComp) * invDir;
      let t2 = (maxComp - originComp) * invDir;
      
      tMin.setComponent(i, Math.min(t1, t2));
      tMax.setComponent(i, Math.max(t1, t2));
    }
    
    const tEnter = Math.max(tMin.x, tMin.y, tMin.z);
    const tExit = Math.min(tMax.x, tMax.y, tMax.z);
    
    if (tEnter > tExit || tExit < 0 || tEnter > ray.far) {
      return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };
    }
    
    const t = tEnter > 0 ? tEnter : tExit;
    if (t < 0 || t > ray.far) {
      return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };
    }
    
    const localHit = localOrigin.clone().addScaledVector(localDir, t);
    let normal = new THREE.Vector3();
    
    const epsilon = 0.0001;
    if (Math.abs(localHit.x - halfExtents.x) < epsilon) normal.set(1, 0, 0);
    else if (Math.abs(localHit.x + halfExtents.x) < epsilon) normal.set(-1, 0, 0);
    else if (Math.abs(localHit.y - halfExtents.y) < epsilon) normal.set(0, 1, 0);
    else if (Math.abs(localHit.y + halfExtents.y) < epsilon) normal.set(0, -1, 0);
    else if (Math.abs(localHit.z - halfExtents.z) < epsilon) normal.set(0, 0, 1);
    else if (Math.abs(localHit.z + halfExtents.z) < epsilon) normal.set(0, 0, -1);
    
    normal.applyQuaternion(new THREE.Quaternion().setFromEuler(box.rotation));
    const worldHit = localHit.applyQuaternion(new THREE.Quaternion().setFromEuler(box.rotation)).add(box.position);
    
    return {
      hit: true,
      distance: t,
      normal,
      point: worldHit,
      object: null
    };
  }

  private raycastCylinder(ray: THREE.Raycaster, cyl: Collider): RaycastResult {
    const radius = cyl.size.x;
    const halfHeight = cyl.size.y;
    const pos = cyl.position;
    
    const dx = ray.ray.origin.x - pos.x;
    const dz = ray.ray.origin.z - pos.z;
    const ddx = ray.ray.direction.x;
    const ddz = ray.ray.direction.z;
    
    const a = ddx * ddx + ddz * ddz;
    const b = 2 * (dx * ddx + dz * ddz);
    const c = dx * dx + dz * dz - radius * radius;
    
    const disc = b * b - 4 * a * c;
    if (disc < 0) {
      return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };
    }
    
    const sqrtDisc = Math.sqrt(disc);
    const t1 = (-b - sqrtDisc) / (2 * a);
    const t2 = (-b + sqrtDisc) / (2 * a);
    
    let t = -1;
    if (t1 > 0 && t1 < ray.far) t = t1;
    if (t2 > 0 && t2 < ray.far && (t < 0 || t2 < t)) t = t2;
    
    if (t < 0) {
      const y1 = ray.ray.origin.y + ray.ray.direction.y * t1;
      const y2 = ray.ray.origin.y + ray.ray.direction.y * t2;
      return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };
    }
    
    const hitY = ray.ray.origin.y + ray.ray.direction.y * t;
    if (hitY < pos.y - halfHeight || hitY > pos.y + halfHeight) {
      return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };
    }
    
    const hitPoint = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
    const normal = new THREE.Vector3(hitPoint.x - pos.x, 0, hitPoint.z - pos.z).normalize();
    
    return {
      hit: true,
      distance: t,
      normal,
      point: hitPoint,
      object: null
    };
  }

  private raycastPlane(ray: THREE.Raycaster, plane: Collider): RaycastResult {
    const planeNormal = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion().setFromEuler(plane.rotation));
    const planePoint = plane.position.clone();
    
    const denom = ray.ray.direction.dot(planeNormal);
    if (Math.abs(denom) < 0.0001) {
      return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };
    }
    
    const t = planePoint.clone().sub(ray.ray.origin).dot(planeNormal) / denom;
    if (t < 0 || t > ray.far) {
      return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };
    }
    
    const hitPoint = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
    const proj = hitPoint.clone().sub(planePoint);
    
    const right = new THREE.Vector3().crossVectors(planeNormal, new THREE.Vector3(0, 1, 0)).normalize();
    if (right.lengthSq() === 0) right.set(1, 0, 0);
    const forward = new THREE.Vector3().crossVectors(right, planeNormal).normalize();
    
    const localX = proj.dot(right);
    const localZ = proj.dot(forward);
    
    const halfWidth = plane.size.x * 0.5;
    const halfDepth = plane.size.z * 0.5;
    
    if (Math.abs(localX) > halfWidth || Math.abs(localZ) > halfDepth) {
      return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };
    }
    
    return {
      hit: true,
      distance: t,
      normal: planeNormal,
      point: hitPoint,
      object: null
    };
  }

  public getColliders(): Collider[] {
    return this.colliders;
  }
}