varying vec3 vWorld;
varying vec3 face;
varying vec4 design;
varying vec2 grid;
varying vec2 st;
varying float halfWidth;
uniform vec3 haze;
uniform float fogDensity;
uniform sampler2D reflection;

float hash(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  p3 += dot(p3,p3.yzx+33.33);
  return fract((p3.x + p3.y)*p3.z);
}
float below(float t, float p, float aa) { return 1.-smoothstep(t-aa, t+aa, p); }
void main() {
  vec3 view = vWorld - cameraPosition;
  float distanceToEye = length(view);
  vec2 aa = clamp(fwidth(grid)*.56, vec2(.001), vec2(.23));
  vec2 q = fract(grid);
  float cell = hash(floor(grid)+floor(design.w+.5));
  vec2 edge = min(q,1.-q);
  float rim = min(st.x,1.-st.x)*halfWidth*2.;
  float sunlight = clamp(dot(face,normalize(vec3(-.74,.94,-.45))),0.,1.);
  float light = .15 + sunlight*.98 + max(face.y,0.)*.4;
  vec3 white = mix(vec3(.51,.623,.75),vec3(1.06,1.07,1.064),light);
  white *= .93 + hash(vec2(floor(design.w+.5)))*0.09;
  vec3 r = reflect(normalize(view), face);
  float a = atan(r.x, r.z) * .51;
  vec3 horizon = texture2D(reflection,vec2(a, clamp(.49 + r.y*.86,0.,1.))).rgb;
  float glass = .29*cell + .715;
  if(cell < .08) glass *= .65;
  float gradient = smoothstep(-.36,.63,r.y);
  vec3 blue = mix(vec3(.03,.133,.3),vec3(.19,.674,.94),gradient);
  vec3 window = mix(blue, horizon * vec3(.73,.91,1.), .53) * glass;
  float blinds = hash(floor(grid) + 791.);
  window += vec3(.13,.12,.11)*step(.86,blinds)*below((blinds-.86)*5.8+.16,q.y,aa.y);
  window *= .9 + .23*sunlight;
  window += vec3(.54,.51,.48) * pow(max(dot(r,normalize(vec3(-.44,.34,.82))),0.),61.);
  window += vec3(.34,.23,.115) * pow(max(dot(r,normalize(vec3(-.54,.42,-.71))),0.),19.);
  window += vec3(.45,.55,.61) * pow(max(dot(r,normalize(vec3(.36,.32,-.69))),0.),42.);
  float edgeX = below(.031, edge.x, aa.x);
  float edgeY = below(.025, edge.y, aa.y);
  float mullion = max(edgeX,edgeY);
  vec3 col;
  if (design.x < .5) {
    // Deep horizontal ribbon windows with a shadow under the concrete return.
    float panel = below(.231, edge.y, aa.y);
    window *= .63 + .27*smoothstep(.22,.36,q.y);
    window = mix(window,white*.76,edgeX);
    col = mix(window,white,panel);
    col *= 1. - .17*below(.009,edge.x,aa.x);
    col = mix(col,white,1.-step(.36,rim));
  } else if(design.x < 1.5) {
    col = mix(window*1.09, white*.74,mullion*.86);
    col = mix(col,white*.48,below(.014,edge.y,aa.y));
    col = mix(col,white,below(.051,abs(fract(grid.y*.166667)-.5)*6.,aa.y)*.9);
    col = mix(col,white,1.-step(.62,rim));
  } else if (design.x < 2.5) {
    float frame = max(below(.125,edge.x,aa.x),below(.175,edge.y,aa.y));
    col = mix(window*(.52+.28*smoothstep(.19,.45,q.y)),white,frame);
    col *= 1.-.11*edgeY;
  } else {
    col = mix(window*.83,vec3(.19,.3,.435),edgeY*.7);
    col = mix(col,white,below(.078,edge.x,aa.x));
    col = mix(col,white,1.-step(.46,rim));
  }
  if(abs(face.y)>.1) col = white;
  // Thin shade lines from the head of each window and reflected sky at glancing angles.
  float fresnel = pow(1.-abs(dot(normalize(view),face)),2.);
  col += vec3(.025,.067,.1)*fresnel;
  col *= 1.-.086*below(.042,abs(q.y-.075),aa.y);
  float depthShade = .72 + .28 * smoothstep(-49.,7.,vWorld.y);
  col = pow(max(col*depthShade, vec3(0.)),vec3(2.2));
  float fog = 1. - exp(-pow(distanceToEye*fogDensity,2.));
  gl_FragColor = vec4(mix(col,haze,fog),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}

