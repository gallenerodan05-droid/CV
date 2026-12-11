uniform vec3 uC1, uC2, uC3, uLight;
uniform float uHue, uStrength, uOpacity;
varying vec3 vWorld;
varying float vFres;
varying float vDisp;

void main() {
  vec3 L = uLight - vWorld;
  float li = 1.0 / (1.0 + dot(L, L) * 0.25);           // cursor-driven point light
  vec3 col = mix(uC2, uC1, smoothstep(-0.15, 0.25, vDisp));
  col = mix(col, uC3, vFres * 0.6);
  col = hueShift(col, uHue);
  float a = (0.10 + vFres * 0.45 + li * 0.55) * uOpacity * uStrength;
  gl_FragColor = vec4(col * a, a);
}
