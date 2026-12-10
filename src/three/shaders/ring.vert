varying float vAng;
varying vec3 vWorld;
void main() {
  vAng = atan(position.z, position.x);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
