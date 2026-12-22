import * as THREE from 'three';
import type { FacadeStyle } from '../world/types';
import { createFacadeMaps, FACADE_STYLES, varyWindows } from './facades';
import { PALETTE } from './palette';
import { canvasTexture, gray, speckle } from './textures';

/**
 * All shared materials. Everything uses vertex colours as a tint, so one material covers many
 * objects and GeometryBatch can merge them. UVs are in metres.
 */
export class Materials {
  /** White roofing membrane with welded seams. */
  readonly roof: THREE.MeshStandardMaterial;
  /** Plain painted surface; tint with the vertex colour. The workhorse for props. */
  readonly paint: THREE.MeshStandardMaterial;
  /** Brushed / galvanised metal; tint with the vertex colour. */
  readonly metal: THREE.MeshStandardMaterial;
  /** The route red. Slightly self-lit so it stays saturated in the shade. */
  readonly red: THREE.MeshStandardMaterial;
  /** Dark grille / vent slats. */
  readonly grille: THREE.MeshStandardMaterial;
  /** Painted floor markings; flat, never casts a shadow. */
  readonly decalRed: THREE.MeshStandardMaterial;

  private readonly facades = new Map<FacadeStyle, THREE.MeshStandardMaterial>();
  private readonly owned = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();

  constructor() {
    const roofMap = this.track(
      canvasTexture(1024, 1024, { x: 12, y: 12 }, 11, (ctx, { w, h }, random) => {
        ctx.fillStyle = gray(0.965);
        ctx.fillRect(0, 0, w, h);
        // Slightly different sheets, seams, water stains.
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 2; j++) {
            ctx.fillStyle = gray(random() < 0.5 ? 0.9 : 1, 0.25 * random());
            ctx.fillRect((i * w) / 4, (j * h) / 2, w / 4, h / 2);
          }
        }
        for (let i = 0; i < 26; i++) {
          const x = random() * w;
          const y = random() * h;
          const r = 20 + random() * 90;
          const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
          g.addColorStop(0, gray(0.55, 0.05));
          g.addColorStop(0.85, gray(0.5, 0.045));
          g.addColorStop(1, gray(0.5, 0));
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        speckle(ctx, w, h, random, 9000, 0.45, 0.1);
        ctx.fillStyle = gray(0.5, 0.34);
        for (let i = 0; i < 4; i++) ctx.fillRect((i * w) / 4, 0, 3, h);
        for (let j = 0; j < 2; j++) ctx.fillRect(0, (j * h) / 2, w, 3);
        ctx.fillStyle = gray(1, 0.5);
        for (let i = 0; i < 4; i++) ctx.fillRect((i * w) / 4 + 3, 0, 2, h);
      }),
    );
    const metalMap = this.track(
      canvasTexture(512, 512, { x: 2, y: 2 }, 31, (ctx, { w, h }, random) => {
        ctx.fillStyle = gray(0.94);
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) {
          ctx.fillStyle = gray(random(), 0.035);
          ctx.fillRect(0, random() * h, w, 1 + random() * 2);
        }
      }),
    );
    const grilleMap = this.track(
      canvasTexture(128, 128, { x: 0.6, y: 0.6 }, 41, (ctx, { w, h }) => {
        ctx.fillStyle = gray(0.16);
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = gray(0.5);
          ctx.fillRect(0, (i * h) / 6, w, h / 12);
          ctx.fillStyle = gray(0.72);
          ctx.fillRect(0, (i * h) / 6, w, 2);
        }
      }),
    );

    this.roof = this.standard({ map: roofMap, roughness: 0.86 });
    this.paint = this.standard({ roughness: 0.62 });
    this.metal = this.standard({ map: metalMap, roughness: 0.42, metalness: 0.55 });
    const red = { color: PALETTE.red, emissive: PALETTE.red, emissiveIntensity: 0.2 };
    this.red = this.standard({ ...red, roughness: 0.46 });
    this.grille = this.standard({ map: grilleMap, roughness: 0.55, metalness: 0.3 });
    this.decalRed = this.decal({ ...red, roughness: 0.75 });
  }

  /** Window-grid material for building walls. Tint with an accent only on small parts. */
  facade(style: FacadeStyle): THREE.MeshStandardMaterial {
    let material = this.facades.get(style);
    if (!material) {
      const maps = createFacadeMaps(style, 100 + FACADE_STYLES.indexOf(style));
      this.track(maps.map);
      this.track(maps.orm);
      this.track(maps.normal);
      material = this.standard({
        map: maps.map,
        roughnessMap: maps.orm,
        metalnessMap: maps.orm,
        normalMap: maps.normal,
        roughness: 1,
        metalness: 1,
      });
      varyWindows(material);
      this.facades.set(style, material);
    }
    return material;
  }

  /** Registers a material that a module created itself, so it is disposed with the rest. */
  own<T extends THREE.Material>(material: T): T {
    this.owned.add(material);
    return material;
  }

  track<T extends THREE.Texture>(texture: T): T {
    this.textures.add(texture);
    return texture;
  }

  standard(parameters: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    return this.own(new THREE.MeshStandardMaterial({ vertexColors: true, ...parameters }));
  }

  /** Flat marking drawn slightly in front of the surface it lies on. */
  decal(parameters: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    const material = this.standard({
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      ...parameters,
    });
    material.userData.flat = true;
    return material;
  }

  dispose(): void {
    this.owned.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
  }
}
