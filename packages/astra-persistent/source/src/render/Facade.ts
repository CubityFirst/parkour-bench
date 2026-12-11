import { ShaderMaterial, type Texture } from 'three'

/** One instanced box per building mass. Window layout is measured in world metres. */
export function createFacade(panorama: Texture) {
  const facade = new ShaderMaterial({
    uniforms: { panorama: { value: panorama } },
    vertexShader: `
      varying vec3 vPosition;
      flat varying vec3 vNormal;
      varying vec2 vGrid;
      flat varying vec2 vDimensions;
      flat varying vec3 vStyle;
      void main() {
        vec4 world = instanceMatrix * vec4(position,1.);
        vPosition = world.xyz;
        vNormal = normalize(mat3(instanceMatrix) * normal);
        vec3 size = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vDimensions = vec2(abs(normal.x) > .5 ? size.z : size.x, size.y);
        vGrid = vec2(uv.x, 1.-uv.y) * vDimensions;
        vStyle = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform sampler2D panorama;
      varying vec3 vPosition;
      flat varying vec3 vNormal;
      varying vec2 vGrid;
      flat varying vec2 vDimensions;
      flat varying vec3 vStyle;

      float hash(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * vec3(.1031,.103,.0973));
        q += dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float line(float x, float width, float feather) {
        return 1. - smoothstep(max(0.,width-feather*.5),width+feather*.5,x);
      }
      void main() {
        vec3 eye = vPosition-cameraPosition;
        vec3 n = normalize(vNormal);
        float dist = length(eye);
        float style = vStyle.r;
        float seed = vStyle.g;
        float lit = smoothstep(-.05,.55, dot(n, normalize(vec3(52.,64.,-41.))));
        float depth = smoothstep(-90., 4., vPosition.y);
        vec3 cement = mix(vec3(.67,.77,.89),vec3(1.,.992,.976),lit);
        cement *= .965+.035*seed;
        vec3 color = cement;
        if(abs(n.y) < .5) {
          float floorHeight = 3.42 + seed*.66;
          float width = vDimensions.x / max(2., floor(vDimensions.x/(1.42+seed*.56)));
          vec2 cell = vec2(width, floorHeight);
          vec2 grid = (vGrid-vec2(0.,.4)) / cell;
          vec2 pixel = abs(fract(grid)-.5)*2.;
          vec2 panel = floor(grid);
          vec2 aa = clamp(fwidth(grid)*2.,vec2(.002),vec2(.9));
          float edge = min(vGrid.x, vDimensions.x-vGrid.x);
          float glassy = float(style>0.5 && style<5.5 && abs(style-2.)>.1 && abs(style-4.)>.1);
          // Blend out individual pane reflections as the glass recedes into the haze.
          vec3 distant = mix(vec3(.19,.28,.37), vec3(.34,.55,.72), glassy);
          distant *= .84 + .24*lit + .16*seed;
          vec3 glass = distant;
          if(dist < 218.) {
            float h = hash(panel+seed*55.);
            float vertical = hash(vec2(seed, panel.x));
            float curtain = hash(floor(panel * vec2(.25,1.)) + seed);
            float interior = mix(.74,1.,smoothstep(.12,.97,h+curtain*.2));
            float transom = line(abs(fract(grid.y)-.31),.009,aa.y*.5);

            // Reflections of the sky and a second skyline. Each pane perturbs the reflected ray.
            vec3 r = reflect(eye/dist, n);
            float u = atan(r.x,-r.z)*.15915494+.5;
            float v = r.y + (h-.5)*.021 + (vertical-.5)*.015;
            vec3 reflected = sqrt(texture2D(panorama, vec2(u, clamp(v+.06,.0,.999))).rgb);
            float block = floor(u*61.+seed*9.);
            float mirror = hash(vec2(block,33.))* .41 - .22;
            float reflectedTower = 1.-smoothstep(mirror-.018,mirror+.018,v);
            float reflectedFloors = smoothstep(.3,.96,fract(v*56.+seed));
            vec3 skyline = vec3(.08,.33,.52) + vec3(.15)*hash(vec2(block,4.)) - .07*reflectedFloors;
            reflected = mix(reflected,skyline,reflectedTower*.86);
            float fresnel = pow(1.-abs(dot(n,eye/dist)),3.);
            vec3 tint = mix(vec3(.085,.18,.27),vec3(.02,.38,.59),glassy);
            tint += vec3(-.03,.024,.035)*(seed-.45)*2.;
            glass = mix(tint,reflected,.11+glassy*.34+fresnel*.35);
            glass *= interior*(.94+.26*lit+.1*vertical);
            glass += vec3(.025,.055,.095)*smoothstep(-.4,.53,v);
            glass *= 1.-transom*.14;
            glass = mix(glass, distant, smoothstep(143., 218., dist));
          }
          vec3 trim = mix(vec3(.42,.54,.67),cement,.47+lit*.23);

          float verticalBar = line(1.-pixel.x,.035,aa.x);
          float horizontalBar = line(1.-pixel.y,.025,aa.y);
          float frame = max(verticalBar,horizontalBar);
          float wall = 0.;
          float jamb = 0.;
          if(style<.5) {
            wall = line(1.-pixel.y,.34,aa.y);
            jamb = line(1.-pixel.x,.052,aa.x);
          } else if(style<1.5) {
            glass *= .83+.11*mod(panel.y,2.);
            jamb = line(1.-pixel.x,.035,aa.x);
          } else if(style<2.5) {
            wall = line(1.-pixel.y,.5,aa.y);
            jamb = line(1.-pixel.x,.115,aa.x);
          } else if(style<3.5) {
            jamb = line(1.-pixel.x,.17,aa.x);
            glass *= .86;
          } else if(style<4.5) {
            // Pale service cores with a narrow slot of glazing.
            float band = abs(vGrid.x/vDimensions.x-.26);
            wall = max(smoothstep(.04,.05,band),line(1.-pixel.y,.23,aa.y));
            cement *= 1.-.065*frame;
          } else if(style<5.5) {
            float cross = abs(abs(fract(grid.x/10.)-.5)-abs(fract(grid.y/8.)-.5));
            jamb = line(cross,.016,aa.x*.06);
          } else {
            wall = line(1.-pixel.y,.31,aa.y);
            jamb = line(1.-pixel.x,.30,aa.x);
          }
          float border = max(line(edge,.24,.08),line(vGrid.y,.53,.1));
          float shade = .8+.2*smoothstep(.1,.32,fract(grid.y));
          color = mix(glass * shade,trim,frame*.64);
          color = mix(color,cement*(.92+.08*smoothstep(.04,.09,fract(grid.y))),max(max(wall,jamb),border));
          color *= mix(vec3(.37,.51,.62),vec3(1.),.20+.80*depth);
          color *= .92+.08*smoothstep(0.,1.4,vGrid.y);
        } else {
          color *= n.y>0. ? 1. : .45;
        }
        float atmospheric = 1.-exp(-pow(dist*.0038,2.) - .00108*dist);
        vec3 haze = mix(vec3(.56,.76,.93),vec3(.84,.937,1.),smoothstep(-100.,0.,vPosition.y));
        color = mix(color,haze,atmospheric);
        gl_FragColor = vec4(pow(max(color,vec3(.0)),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  })
  facade.userData.noShadow = true
  return facade
}
