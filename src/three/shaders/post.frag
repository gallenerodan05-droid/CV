// Post passes. MODE 0: bright-pass downsample, 1: separable blur, 2: composite.
uniform sampler2D tMap;
uniform sampler2D tField;
uniform sampler2D tBloom;
uniform vec2 uTexel;      // 1 / source size
uniform vec2 uDir;        // blur direction
uniform float uBloom;     // bloom strength (0 = off)
uniform float uMaxAlpha;
uniform vec2 uCalm;       // reading-column ellipse radii
varying vec2 vUv;

void main() {
#if MODE == 0
  vec4 s = texture2D(tMap, vUv + uTexel * vec2(-1.0, -1.0))
         + texture2D(tMap, vUv + uTexel * vec2( 1.0, -1.0))
         + texture2D(tMap, vUv + uTexel * vec2(-1.0,  1.0))
         + texture2D(tMap, vUv + uTexel * vec2( 1.0,  1.0));
  s *= 0.25;
  gl_FragColor = s * smoothstep(0.12, 0.6, s.a);
#elif MODE == 1
  vec2 o = uDir * uTexel;
  vec4 c = texture2D(tMap, vUv) * 0.2270270270;
  c += (texture2D(tMap, vUv + o * 1.3846153846) + texture2D(tMap, vUv - o * 1.3846153846)) * 0.3162162162;
  c += (texture2D(tMap, vUv + o * 3.2307692308) + texture2D(tMap, vUv - o * 3.2307692308)) * 0.0702702703;
  gl_FragColor = c;
#else
  vec4 s = texture2D(tMap, vUv);
  vec4 f = texture2D(tField, vUv);
  vec4 c = s + f * (1.0 - min(s.a, 1.0));               // scene over field (premultiplied)
  c += texture2D(tBloom, vUv) * uBloom;
  // Quieter behind the reading column, livelier toward the edges
  float e = length((vUv - vec2(0.5, 0.48)) / uCalm);
  c *= mix(0.45, 1.0, smoothstep(0.2, 1.0, e));
  c.a = clamp(c.a, 0.0, uMaxAlpha);
  c.rgb = min(c.rgb, vec3(c.a));                       // keep it valid premultiplied colour
  gl_FragColor = c;
#endif
}
