import * as T from 'three'

// The facade shader works in display colours. Facade subdivisions use physical
// panel dimensions, so towers of different sizes share a single draw call.
const noise = `
float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float clouds(vec2 p){
  float n=0.,a=.54;
  for(int i=0;i<5;i++){
    n+=a*noise(p);
    p=mat2(1.68,1.22,-1.22,1.68)*p+4.;
    a*=.5;
  }
  return n;
}
`
export function sky(scene: T.Scene) {
  const dome = new T.Mesh(
    new T.SphereGeometry(680, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
      fragmentShader:
        noise +
        `
      varying vec3 dir;
      void main(){
        vec3 v=normalize(dir);
        float h=max(0.,v.y);
        vec3 col=mix(vec3(.88,.965,1.),vec3(.035,.56,.95),smoothstep(-.08,.53,pow(h,.72)));
        col=mix(col,vec3(.035,.33,.72),smoothstep(.38,1.,h));
        vec2 p=v.xz*1.85/(h+.045);
        float n=clouds(p*.73);
        float cover=smoothstep(.53,.73,n)*(1.-smoothstep(.18,.61,h));
        col=mix(col,mix(vec3(.67,.83,.96),vec3(1.),smoothstep(.46,.68,n)),cover);
        col+=vec3(.25,.18,.11)*pow(max(0.,dot(v,normalize(vec3(-.7,.4,-.9)))),6.);
        gl_FragColor=vec4(col,1.);
      }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = -10
  scene.add(dome)
}
export function towers(scene: T.Scene, buildings: number[][]) {
  const shader = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 pos, norm;
      varying vec2 panel;
      varying float kind, seed;
      void main(){
        vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        pos=(instanceMatrix*vec4(position,1.)).xyz;
        norm=normal;
        panel=vec2(uv.x*(abs(normal.x)>.5?size.z:size.x), (position.y-.5)*size.y);
        seed=instanceColor.g;
        kind=instanceColor.r;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:
      noise +
      `
      varying vec3 pos,norm;
      varying vec2 panel;
      varying float kind,seed;
      float line(float coord,float width,float aa) {
        return 1.-smoothstep(width-aa*.5,width+aa*.5,abs(fract(coord+.5)-.5));
      }
      void main(){
        vec3 v=pos-cameraPosition;
        float dist=length(v);
        vec3 dir=normalize(v);
        float front=dot(norm,normalize(vec3(-.65,.75,.52)));
        vec2 p=panel/vec2(kind<1.5?1.68:2.3,kind<1.5?3.5:3.9);
        vec2 f=fract(p);
        vec2 a=max(fwidth(p),vec2(.0001));
        float rnd=hash(floor(p)+seed);
        float side=abs(norm.x);
        float light=clamp(.74+front*.46,0.,1.);
        vec3 reflected=reflect(dir,norm);
        float angle=reflected.x+reflected.z+seed*9.;
        float edge=hash(vec2(floor(angle*9.),seed))*.31-.15;
        float env=smoothstep(edge-.01,edge+.025,dir.y+.055);
        float cloud=noise(vec2(angle*4.,dir.y*7.));
        vec3 glass=mix(vec3(.05,.15,.27),vec3(.10,.30,.5),light);
        if(kind>1.5) glass*=.65;
        glass+=env*(.11+cloud*.56)*vec3(.44,.49,.49);
        glass+=.065*rnd+.05*hash(vec2(floor(p.y),seed));
        glass+=.1*pow(1.-abs(dot(dir,norm)),3.);
        glass*=.8+.2*smoothstep(.02,.48,1.-f.y);
        vec3 trim=mix(vec3(.39,.54,.68),vec3(.98,.99,1.),light);
        float vertical=line(p.x,.028,a.x);
        float horizontal=line(p.y,.024,a.y);
        if(kind<.5) {
          vertical=max(vertical,line(p.x/6.,.013,a.x/6.));
          horizontal=max(horizontal,line(p.y/9.,.007,a.y/9.));
        } else if(kind<1.5){
          vertical=max(vertical,line(p.x/4.,.049,a.x/4.));
          horizontal=max(horizontal,line(p.y,.065,a.y));
          trim*=.84;
        } else {
          horizontal=line(p.y,.19,a.y);
          if(kind>2.5) vertical=line(p.x,.155,a.x);
          trim*=.89+.11*smoothstep(.12,.2,abs(f.y-.5));
          trim*=1.-.27*line(p.y-.152,.012,a.y);
          trim*=1.-.19*line(p.x,.014,a.x);
        }
        vec3 col=mix(glass,trim,max(vertical,horizontal));
        if(norm.y>.5 || panel.y>-.38) col=trim;
        col*=mix(vec3(.46,.57,.72),vec3(1.),smoothstep(-58.,6.,pos.y));
        float fog=1.-exp(-pow(.00385*dist,1.7));
        gl_FragColor=vec4(mix(col,vec3(.79,.913,.988),fog),1.);
      }`,
  })
  const tower = new T.InstancedMesh(new T.BoxGeometry(), shader, buildings.length)
  buildings.forEach(([x, d, h, w, l, kind], i) => {
    tower.setMatrixAt(i, new T.Matrix4().makeScale(w, h + 108, l).setPosition(x, (h - 108) / 2, -d))
    tower.setColorAt(i, new T.Color(kind, i * 0.37, 0))
  })
  scene.add(tower)
}
