import * as THREE from 'three';
import common from '../shaders/common.glsl?raw';
import fullscreenVert from '../shaders/fullscreen.vert?raw';
import fieldFrag from '../shaders/field.frag?raw';

/** Screen-space energy field (drawn into its own low-res target by renderer.js). */
export function createField(shared, octaves) {
  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    vertexShader: fullscreenVert,
    fragmentShader: common + fieldFrag,
    defines: { OCTAVES: octaves },
    uniforms: {
      ...shared,                                 // same uniform objects, updated once per frame
      uRes: { value: new THREE.Vector2(1, 1) },
      uPointer: { value: new THREE.Vector2() },
      uScroll: { value: 0 }
    },
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  return {
    mesh,
    setOctaves(n) {
      if (material.defines.OCTAVES === n) return;
      material.defines.OCTAVES = n;
      material.needsUpdate = true;
    },
    setSize(w, h) { material.uniforms.uRes.value.set(w, h); },
    update(px, py, scroll) {
      material.uniforms.uPointer.value.set(px, py);
      material.uniforms.uScroll.value = scroll;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    }
  };
}
