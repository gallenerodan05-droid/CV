// Orbit rings with signal pulses travelling around them.
uniform vec3 uC1, uC3, uLight;
uniform float uTime, uHue, uStrength, uSpeed, uArcs, uOpacity;
varying float vAng;
varying vec3 vWorld;

void main() {
  float pulse = pow(0.5 + 0.5 * sin(vAng * uArcs - uTime * uSpeed), 10.0);
  vec3 L = uLight - vWorld;
  float li = 1.0 / (1.0 + dot(L, L) * 0.3);
  vec3 col = hueShift(mix(uC3, uC1, pulse), uHue);
  float a = (0.08 + pulse * 0.7 + li * 0.3) * uOpacity * uStrength;
  gl_FragColor = vec4(col * a, a);
}
