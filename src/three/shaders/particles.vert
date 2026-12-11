// ~18k particles orbit the formation along a noise flow field and flee the cursor.
// Positions are computed here every frame: no CPU work per particle.
// position = (start angle, orbit radius, height); aRand = random 0..1
attribute float aRand;
uniform float uTime, uFlow, uPixelRatio, uSize;
uniform vec3 uLight;         // cursor point in world space
uniform float uLightForce;
varying float vAlpha;
varying float vTint;

void main() {
  float r = aRand;
  float ang = position.x + uFlow * (0.35 / (0.5 + position.y * 0.35));   // inner orbits run faster
  vec3 p = vec3(cos(ang) * position.y, position.z, sin(ang) * position.y);
  vec3 nq = p * 0.28 + vec3(0.0, 0.0, uTime * 0.06);
  p += vec3(snoise(nq), snoise(nq + vec3(19.1, 0.0, 0.0)), snoise(nq + vec3(0.0, 47.3, 0.0)))
       * (0.5 + position.y * 0.12);

  vec4 world = modelMatrix * vec4(p, 1.0);
  vec3 d = world.xyz - uLight;
  float flee = uLightForce * exp(-dot(d, d) * 0.45);
  world.xyz += normalize(d + vec3(1e-4)) * flee * 1.6;

  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(uSize * (0.55 + r * 0.9) * uPixelRatio * (8.0 / -mv.z), 1.0);

  vAlpha = (0.35 + 0.65 * r) * smoothstep(11.0, 4.0, position.y) + flee * 0.6;
  vTint = fract(r * 7.13);
}
