export class CollisionWorld {
    constructor() {
        Object.defineProperty(this, "staticMeshes", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: []
        });
    }
    addStaticMesh(mesh) {
        this.staticMeshes.push(mesh);
    }
    getCollidableObjects() {
        return this.staticMeshes;
    }
    clear() {
        this.staticMeshes = [];
    }
}
