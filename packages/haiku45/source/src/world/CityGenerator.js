import * as THREE from 'three';
export class CityGenerator {
    static generateBackgroundCity() {
        const cityGroup = new THREE.Group();
        for (let x = -5; x < 5; x++) {
            for (let z = -5; z < 5; z++) {
                if (Math.abs(x) < 2 && Math.abs(z) < 2)
                    continue;
                const buildingGeometry = new THREE.BoxGeometry(8 + Math.random() * 4, 20 + Math.random() * 40, 8 + Math.random() * 4);
                const hue = 0.55 + Math.random() * 0.15;
                const buildingMaterial = new THREE.MeshStandardMaterial({
                    color: new THREE.Color().setHSL(hue, 0.6, 0.65),
                    roughness: 0.6,
                    metalness: 0.1
                });
                const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
                building.position.set(x * 50 + Math.random() * 20, buildingGeometry.parameters.height / 2, z * 50 + Math.random() * 20);
                building.castShadow = true;
                building.receiveShadow = true;
                cityGroup.add(building);
            }
        }
        return cityGroup;
    }
}
