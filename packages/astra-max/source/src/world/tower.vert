attribute vec4 facade;
varying vec4 design;
varying vec3 vWorld;
varying vec3 face;
varying vec2 grid;
varying vec2 st;
varying float halfWidth;
void main(){
  vec4 p = instanceMatrix * vec4(position, 1.);
  vWorld = p.xyz;
  design = facade;
  face = normal;
  float side = abs(normal.x);
  st = uv;
  halfWidth = mix(instanceMatrix[0].x, instanceMatrix[2].z, side) * .5;
  float cols = max(floor(2.*halfWidth/facade.y), 1.);
  grid = vec2(uv.x * cols, (1.-uv.y) * instanceMatrix[1].y / facade.z);
  gl_Position = projectionMatrix * viewMatrix * p;
}

