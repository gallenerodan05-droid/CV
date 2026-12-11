// Energy field: domain-warped fBm with topographic contour lines.
// Output is premultiplied alpha, so it layers over the page like CSS.
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uPointer;       // smoothed cursor, NDC
uniform float uLightForce;   // 0..1, cursor presence
uniform vec3 uBase, uC1, uC2, uC3;
uniform float uHue, uStrength, uScroll;
varying vec2 vUv;

float fbm(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < OCTAVES; i++) {
    s += a * snoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return s;
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 scale = vec2(aspect, 1.0) * 1.05;
  vec2 p = (vUv - 0.5) * scale;
  vec2 m = uPointer * 0.5 * scale;
  p.y -= uScroll; m.y -= uScroll;

  float t = uTime * 0.035;
  vec2 dm = p - m;
  float pull = exp(-dot(dm, dm) * 3.0) * uLightForce;

  vec3 q = vec3(p, t);
  vec2 w1 = vec2(fbm(q), fbm(q + vec3(5.2, 1.3, 0.0)));
  vec2 w2 = vec2(fbm(vec3(p + 2.2 * w1 + vec2(1.7, 9.2), t * 1.4)),
                 fbm(vec3(p + 2.2 * w1 + vec2(8.3, 2.8), t * 1.4)));
  w2 += normalize(dm + 1e-4) * pull * 0.35;          // the cursor bends the field
  float f = fbm(vec3(p + 2.4 * w2, t * 0.8));

  vec3 col = mix(uC2, uC1, smoothstep(-0.35, 0.45, f));
  col = mix(col, uC3, smoothstep(0.35, 1.1, length(w1)) * 0.7);

  // Contour lines, anti-aliased with screen-space derivatives
  float v = f * 3.2;
  float d = abs(fract(v + 0.5) - 0.5);
  float contour = 1.0 - smoothstep(0.0, fwidth(v) * 1.1, d);

  float isDark = step(luma(uBase), 0.5);
  float band = smoothstep(0.0, 0.8, f * 0.5 + 0.5);
  float glow = band * band * mix(0.025, 0.07, isDark);
  float lines = contour * (0.10 + 0.16 * smoothstep(-0.2, 0.6, f));
  float a = (glow + lines + pull * 0.18) * uStrength;

  col = hueShift(col, uHue);
  gl_FragColor = vec4(col * a, a);
}
