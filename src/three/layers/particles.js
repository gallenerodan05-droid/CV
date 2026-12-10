import * as THREE from 'three';
import common from '../shaders/common.glsl?raw';
import particlesVert from '../shaders/particles.vert?raw';
import particlesFrag from '../shaders/particles.frag?raw';

/**
 * GPU particle swarm. Each particle only stores its orbit seed; the vertex
 * shader moves it, so the CPU cost is zero no matter the count.
 * Quality tiers shrink the draw range instead of rebuilding buffers.
 */
export function createParticles(shared, maxCount) {
  const seeds = new Float32Array(maxCount * 3);
  const rand = new Float32Array(maxCount);
  for (let i = 0; i < maxCount; i++) {
    const radius = 2.2 + Math.pow(Math.random(), 1.6) * 8.5;
    // Box-Muller: a gaussian spread keeps the disc thick in the middle, thin at the edges
    const g = Math.sqrt(-2 * Math.log(Math.random() + 1e-6)) * Math.cos(Math.PI * 2 * Math.random());
    seeds[i * 3] = Math.random() * Math.PI * 2;
    seeds[i * 3 + 1] = radius;
    seeds[i * 3 + 2] = g * 0.35 * (0.4 + radius * 0.12);
    rand[i] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: common + particlesVert,
    fragmentShader: common + particlesFrag,
    uniforms: { ...shared, uSize: { value: 2.4 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    premultipliedAlpha: true
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;                  // real positions only exist on the GPU
  points.rotation.set(0.38, 0, -0.22);

  return {
    points,
    setCount(n) { geometry.setDrawRange(0, Math.min(n, maxCount)); },
    dispose() {
      geometry.dispose();
      material.dispose();
    }
  };
}
