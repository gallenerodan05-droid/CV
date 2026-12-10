import * as THREE from 'three';
import common from '../shaders/common.glsl?raw';
import formationVert from '../shaders/formation.vert?raw';
import formationFrag from '../shaders/formation.frag?raw';
import ringVert from '../shaders/ring.vert?raw';
import ringFrag from '../shaders/ring.frag?raw';

const glow = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  premultipliedAlpha: true
};

function circle(radius, segments) {
  const pts = new Float32Array(segments * 3);
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts[i * 3] = Math.cos(a) * radius;
    pts[i * 3 + 2] = Math.sin(a) * radius;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  return g;
}

/** The centrepiece: a displaced wireframe icosahedron, an inner core and orbit rings. */
export function createFormation(shared, detail) {
  const group = new THREE.Group();
  const geometries = [];
  const materials = [];

  const shellMat = new THREE.ShaderMaterial({
    vertexShader: common + formationVert,
    fragmentShader: common + formationFrag,
    uniforms: { ...shared, uOpacity: { value: 1 } },
    wireframe: true,
    ...glow
  });
  const shellGeo = new THREE.IcosahedronGeometry(1.7, detail);
  const shell = new THREE.Mesh(shellGeo, shellMat);

  const coreMat = new THREE.ShaderMaterial({
    vertexShader: common + formationVert,
    fragmentShader: common + formationFrag,
    uniforms: { ...shared, uOpacity: { value: 0.55 } },
    wireframe: true,
    ...glow
  });
  const coreGeo = new THREE.IcosahedronGeometry(0.72, 1);
  const core = new THREE.Mesh(coreGeo, coreMat);

  group.add(shell, core);
  geometries.push(shellGeo, coreGeo);
  materials.push(shellMat, coreMat);

  const RINGS = [
    { radius: 2.5, tilt: [1.2, 0, 0.3], speed: 1.6, arcs: 3, opacity: 0.9 },
    { radius: 3.0, tilt: [1.45, 0.5, -0.4], speed: -1.1, arcs: 2, opacity: 0.7 },
    { radius: 3.6, tilt: [1.0, -0.6, 0.1], speed: 0.8, arcs: 5, opacity: 0.5 }
  ];
  const rings = RINGS.map((r) => {
    const geo = circle(r.radius, 256);
    const mat = new THREE.ShaderMaterial({
      vertexShader: ringVert,
      fragmentShader: common + ringFrag,
      uniforms: {
        ...shared,
        uSpeed: { value: r.speed },
        uArcs: { value: r.arcs },
        uOpacity: { value: r.opacity }
      },
      ...glow
    });
    const line = new THREE.LineLoop(geo, mat);
    line.rotation.set(...r.tilt);
    line.userData.baseY = r.tilt[1];
    group.add(line);
    geometries.push(geo);
    materials.push(mat);
    return line;
  });

  return {
    group,
    update(time, orbit) {
      shell.rotation.set(time * 0.03, time * 0.06 + orbit, 0);
      core.rotation.set(time * 0.07, -time * 0.11, 0);
      rings.forEach((ring, i) => {
        ring.rotation.y = ring.userData.baseY + time * (0.02 + i * 0.012) * (i % 2 ? -1 : 1) + orbit * 0.4;
      });
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    }
  };
}
