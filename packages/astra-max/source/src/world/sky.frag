uniform sampler2D field;
uniform float drift;
varying vec3 ray;
float n(vec2 p) { return texture2D(field, p / 256.).r; }
float clouds(vec2 p) {
  float f = 0.;
  float a = .54;
  mat2 rot = mat2(1.67, 1.21, -1.21, 1.67);
  for(int i = 0; i < 6; ++i) {
    f += n(p) * a;
    p = rot*p;
    a *= .5;
  }
  return f;
}
void main() {
  vec3 d = normalize(ray);
  float y = max(d.y, 0.);
  vec3 sun = normalize(vec3(-.68, .67, -.32));
  float light = max(0., dot(d, sun));
  vec3 horizon = vec3(.835,.933,.998);
  vec3 blue = mix(vec3(.19,.675,.984),vec3(.024,.275,.723),smoothstep(.21,1.,y));
  vec3 sky = mix(horizon,blue,1.-exp(-y*5.9));
  sky += vec3(.36,.26,.15) * pow(light, 9.);
  if (d.y > 0.) {
    vec2 p = d.xz / (y+.115) * 2.6 + vec2(drift + 54.2, 8.4);
    float f = clouds(p);
    float f2 = n(p*.43+5.);
    float mass = f + (f2-.48)*.31 - y*.23;
    float alpha = smoothstep(.48, .605, mass) * smoothstep(0.,.12,y);
    vec3 shade = mix(vec3(.81,.897,.975),vec3(1.,1.,1.), smoothstep(.43,.68,f + .21*(n(p+vec2(.33,.12))-.32)));
    shade += smoothstep(.1,.38,y)*.055 + light*.055;
    sky = mix(sky, shade, alpha*.97);
    float trail = abs(dot(d,normalize(vec3(.38,.9,.248))) + .067);
    float flight = (1.-smoothstep(.0006,.0035,trail)) + .26*(1.-smoothstep(.003,.009,trail));
    sky += vec3(.42,.36,.23)*flight*smoothstep(.21,.6,y);
    float mist = smoothstep(.54,.83,clouds(p*vec2(.63,1.65)+19.4));
    sky = mix(sky, vec3(.98,1.,1.), mist*.23);
  }
  sky += vec3(.92,.85,.73)*pow(light,44.) + vec3(1.)*pow(light,800.);
  gl_FragColor = vec4(sky,1.);
}

