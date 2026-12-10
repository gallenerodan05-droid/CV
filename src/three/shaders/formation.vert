// Displaced wireframe icosahedron. It swells toward the cursor light.
uniform float uTime;
uniform vec3 uLight;
uniform float uLightForce;
varying vec3 vWorld;
varying float vFres;
varying float vDisp;

void main() {
  vec3 n = normalize(position);
  float disp = snoise(n * 1.4 + vec3(0.0, uTime * 0.12, 0.0)) * 0.22
             + snoise(n * 3.1 - uTime * 0.08) * 0.08;
  vec3 w0 = (modelMatrix * vec4(position, 1.0)).xyz - uLight;
  disp += exp(-dot(w0, w0) * 0.35) * uLightForce * 0.35;

  vec4 world = modelMatrix * vec4(position * (1.0 + disp), 1.0);
  vWorld = world.xyz;
  vec3 wn = normalize(mat3(modelMatrix) * n);
  vFres = pow(1.0 - abs(dot(wn, normalize(cameraPosition - world.xyz))), 2.0);
  vDisp = disp;
  gl_Position = projectionMatrix * viewMatrix * world;
}
