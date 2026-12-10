uniform vec3 uC1, uC2, uC3;
uniform float uHue, uStrength;
varying float vAlpha;
varying float vTint;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  float a = (1.0 - d);
  a *= a * vAlpha * uStrength * 0.55;
  vec3 col = mix(uC1, uC3, smoothstep(0.45, 0.7, vTint));
  col = mix(col, uC2, smoothstep(0.82, 0.95, vTint));
  col = hueShift(col, uHue);
  gl_FragColor = vec4(col * a, a);
}
