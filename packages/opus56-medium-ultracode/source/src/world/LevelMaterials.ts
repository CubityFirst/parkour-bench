import {
  Color, DoubleSide, FrontSide, type IUniform, type Material, MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial, type Texture, Vector3,
} from 'three';
import { paintCladding, paintDetails, paintRoof, paintSigns } from './LevelArtwork';
import { PALETTE } from './Palette';

/** Route objects start to brighten this far ahead of the runner, in metres. */
const GLOW_RANGE = 34;

/** Every material of the course except the shared facades. */
export class LevelMaterials {
  /** Shared by all animated shaders, so one write per frame drives them all. */
  readonly time: IUniform<number> = { value: 0 };
  readonly runner: IUniform<Vector3> = { value: new Vector3() };

  private readonly textures: Texture[] = [];
  /** Roof slabs. */
  readonly roof = this.standard('roof', { map: this.keep(paintRoof()), roughness: 0.92 });
  /** Panelled walls of plant rooms. */
  readonly cladding = this.standard('cladding', { map: this.keep(paintCladding()), roughness: 0.8 });
  /** Plain painted parts and metalwork. */
  readonly paint = this.standard('paint', { roughness: 0.58 });
  /** Grilles, hatches and panels laid onto other surfaces. */
  readonly details = this.overlay('details', { map: this.keep(paintDetails()), roughness: 0.7 });
  private readonly signArtwork = this.keep(paintSigns());
  /** Slightly self-lit, so boards keep their colour on the shaded side. */
  readonly signs = this.overlay('signs', {
    map: this.signArtwork, emissiveMap: this.signArtwork, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.55, alphaTest: 0.5,
  });
  /** Things to run on, jump from or slide under. */
  readonly route = this.addRouteGlow(this.standard('route', { roughness: 0.42 }));
  /** The same, painted flat onto a surface. */
  readonly markings = this.addRouteGlow(this.overlay('markings', { roughness: 0.6 }));
  readonly flags = this.createFlags();
  /**
   * Checkpoint lights and rings. Their colour is set per instance. Offset less
   * than the markings, so a ring passes under a turn arrow it touches.
   */
  readonly signal = new MeshBasicMaterial({ name: 'signal', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  readonly beam = this.createBeam();

  dispose(): void {
    const materials: Material[] = [
      this.roof, this.cladding, this.paint, this.details, this.signs, this.route, this.markings, this.flags, this.signal, this.beam,
    ];
    for (const material of materials) material.dispose();
    for (const texture of this.textures) texture.dispose();
  }

  private keep(texture: Texture): Texture {
    this.textures.push(texture);
    return texture;
  }

  /**
   * Shadows come from the sunlit faces. Three would use the faces behind them,
   * which end exactly at the roof and let light in at the foot of every kerb.
   */
  private standard(name: string, options: ConstructorParameters<typeof MeshStandardMaterial>[0]): MeshStandardMaterial {
    return new MeshStandardMaterial({ name, vertexColors: true, metalness: 0, shadowSide: FrontSide, ...options });
  }

  /** Drawn a touch nearer than it is, so thin layers never flicker far away. */
  private overlay(name: string, options: ConstructorParameters<typeof MeshStandardMaterial>[0]): MeshStandardMaterial {
    return this.standard(name, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...options });
  }

  /**
   * Lifts the next few route objects out of their own shade. Those underfoot
   * stay plain: by then the runner has already read them.
   */
  private addRouteGlow(material: MeshStandardMaterial): MeshStandardMaterial {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.routeTime = this.time;
      shader.uniforms.routeRunner = this.runner;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRoutePosition;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvRoutePosition = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float routeTime;\nuniform vec3 routeRunner;\nvarying vec3 vRoutePosition;')
        .replace('#include <emissivemap_fragment>', `
          float routeDistance = distance(vRoutePosition.xz, routeRunner.xz);
          float routeGlow = smoothstep(${GLOW_RANGE.toFixed(1)}, ${(GLOW_RANGE * 0.6).toFixed(1)}, routeDistance) * smoothstep(2.0, 8.0, routeDistance);
          routeGlow *= 0.3 + 0.1 * sin(routeTime * 3.0 - routeDistance * 0.3);
          totalEmissiveRadiance += diffuseColor.rgb * (0.1 + routeGlow);`);
    };
    material.customProgramCacheKey = () => 'route-glow';
    return material;
  }

  /** Cloth moves in the vertex shader. uv.x runs from the pole to the free end. */
  private createFlags(): MeshStandardMaterial {
    const material = this.standard('flags', { roughness: 0.85, side: DoubleSide });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.flagTime = this.time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float flagTime;')
        .replace('#include <beginnormal_vertex>', `
          float cloth = uv.x;
          float flagPhase = flagTime * 7.0 - cloth * 5.2 + position.z * 1.7 + position.y * 0.8;
          vec3 objectNormal = normalize(vec3(-cos(flagPhase) * 0.75 * cloth, 0.0, 1.0));`)
        .replace('#include <begin_vertex>', `
          vec3 transformed = position;
          transformed.z += sin(flagPhase) * 0.2 * cloth;
          transformed.y -= cloth * cloth * 0.16;`);
      // Sunlight shining through thin cloth.
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.55;');
    };
    return material;
  }

  /** A column of light, solid at its core and gone at its edges and top. */
  private createBeam(): ShaderMaterial {
    return new ShaderMaterial({
      name: 'beam',
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { beamTime: this.time, beamColour: { value: new Color(PALETTE.red) } },
      vertexShader: `
        varying vec2 vBeamUv;
        varying vec3 vBeamNormal;
        varying vec3 vBeamView;
        void main() {
          vBeamUv = uv;
          vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
          vBeamNormal = normalMatrix * normal;
          vBeamView = -viewPosition.xyz;
          gl_Position = projectionMatrix * viewPosition;
        }`,
      fragmentShader: `
        uniform float beamTime;
        uniform vec3 beamColour;
        varying vec2 vBeamUv;
        varying vec3 vBeamNormal;
        varying vec3 vBeamView;
        void main() {
          float core = pow(abs(dot(normalize(vBeamNormal), normalize(vBeamView))), 1.6);
          float pulse = 0.88 + 0.12 * sin(beamTime * 2.2 - vBeamUv.y * 42.0);
          gl_FragColor = vec4(beamColour * 1.25, core * pow(1.0 - vBeamUv.y, 1.3) * 0.42 * pulse);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }
}
