import * as THREE from 'three';
import { gsap } from 'gsap';
import { createRenderer } from './renderer.js';
import { createInput } from './input.js';
import { TIERS, pickInitialTier, createGovernor } from './quality.js';
import { createField } from './layers/field.js';
import { createParticles } from './layers/particles.js';
import { createFormation } from './layers/formation.js';

// Colours come straight from CSS hex values and are written back out without
// conversion, so the 3D layer matches the page's palette exactly.
THREE.ColorManagement.enabled = false;

const PALETTE = { uBase: '--bg3d-base', uC1: '--bg3d-1', uC2: '--bg3d-2', uC3: '--bg3d-3' };

/**
 * Starts the WebGL background. Reads the shared state, never writes it.
 * One loop: gsap.ticker drives GSAP tweens, ScrollTrigger and this render.
 * @param {{ state: object, onFail: (reason: string) => void }} options
 * @returns {{ dispose(): void }}
 */
export function startBackground3D({ state, onFail }) {
  const root = document.documentElement;
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  let reduced = reducedQuery.matches;

  const canvas = document.createElement('canvas');
  canvas.className = 'bg3d-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const field2d = document.querySelector('.bg-field');
  if (field2d) field2d.after(canvas); else document.body.prepend(canvas);

  let disposed = false;
  const fail = (reason) => {
    if (disposed) return;
    dispose();
    onFail(reason);
  };

  let gl;
  try {
    gl = createRenderer(canvas, fail);
  } catch (err) {
    canvas.remove();
    throw err;
  }

  let tierIndex = pickInitialTier();
  let tier = TIERS[tierIndex];

  // Uniforms shared by every layer (same objects, so one write updates all).
  const shared = {
    uTime: { value: 0 },
    uFlow: { value: 0 },
    uHue: { value: 0 },
    uStrength: { value: 1 },
    uPixelRatio: { value: 1 },
    uLight: { value: new THREE.Vector3(0, 0, 2) },
    uLightForce: { value: 0 },
    uBase: { value: new THREE.Color() },
    uC1: { value: new THREE.Color() },
    uC2: { value: new THREE.Color() },
    uC3: { value: new THREE.Color() }
  };

  // ---- Palette (CSS variables -> uniforms, re-read when the theme flips)
  let paletteStrength = 1;
  let paletteVersion = 0;
  const tmp = new THREE.Color();
  function readPalette(instant) {
    const cs = getComputedStyle(root);
    Object.entries(PALETTE).forEach(([key, cssVar]) => {
      const raw = cs.getPropertyValue(cssVar).trim();
      if (!raw) return;
      tmp.setStyle(raw);
      const target = shared[key].value;
      if (instant || reduced) target.copy(tmp);
      else gsap.to(target, { r: tmp.r, g: tmp.g, b: tmp.b, duration: 0.6, ease: 'power2.out', overwrite: true });
    });
    paletteStrength = parseFloat(cs.getPropertyValue('--bg3d-strength')) || 1;
    paletteVersion++;
  }
  readPalette(true);
  const themeObserver = new MutationObserver(() => readPalette(false));
  themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  // ---- Scene
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const field = createField(shared, tier.octaves);
  const formation = createFormation(shared, tier.detail);
  const particles = createParticles(shared, tier.particles);
  scene.add(particles.points, formation.group);
  gl.setSamples(tier.samples);

  const input = createInput();

  // ---- Sizing
  let width = 0;
  let height = 0;
  let narrow = false;
  function resize(force) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Mobile URL bars change the height while scrolling: ignore small changes there.
    if (!force && coarse && w === width && Math.abs(h - height) < 150) return;
    width = w;
    height = h;
    narrow = w < 768 || w / h < 0.9;
    const dpr = Math.min(window.devicePixelRatio || 1, tier.dpr);
    gl.setSize(w, h, dpr, tier.fieldScale, narrow);
    field.setSize(w, h);
    shared.uPixelRatio.value = dpr;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    paletteVersion++;
  }
  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => resize(false), 150);
  };
  window.addEventListener('resize', onResize);
  resize(true);

  // ---- Adaptive quality
  function applyTier(index) {
    tierIndex = index;
    tier = TIERS[index];
    particles.setCount(tier.particles);
    field.setOctaves(tier.octaves);
    gl.setSamples(tier.samples);
    resize(true);
  }
  const governor = createGovernor(tierIndex, applyTier);

  // ---- Motion preference (live)
  const onReducedChange = () => {
    reduced = reducedQuery.matches;
    lastKey = '';
  };
  reducedQuery.addEventListener('change', onReducedChange);

  // ---- Frame
  let clock = 8;            // a pleasant starting shape, also the frozen frame for reduced motion
  let flow = 0;
  let energy = 1;
  let lastKey = '';
  let revealed = false;
  const ndc = new THREE.Vector3();

  function tick(time, deltaMs) {
    if (disposed) return;
    try {
      const dt = Math.min(deltaMs, 100) / 1000;
      const motion = reduced ? 0 : 1;
      if (!reduced) {
        governor.sample(deltaMs);
        clock += dt;
      }
      input.update(dt);

      // Faster scrolling briefly speeds the flow up.
      const targetEnergy = 1 + Math.min(Math.abs(state.velocity) / 2500, 1.5) * motion;
      energy += (targetEnergy - energy) * (1 - Math.exp(-dt * 4));
      flow += dt * energy * motion;

      const v = state.view;
      const s = state.scroll;
      const orbit = s.orbit * motion;
      const lift = s.lift * motion;
      const dolly = s.dolly * motion;
      const presence = input.presence * motion;
      const px = input.x * presence;
      const py = input.y * presence;

      shared.uTime.value = clock;
      shared.uFlow.value = flow;
      shared.uHue.value = v.hue + s.hue * motion;
      shared.uStrength.value = paletteStrength * v.strength * (narrow ? 0.55 : 1);   // text spans the full width on phones

      // Narrow screens: centre the formation above the text and pull back.
      const fx = narrow ? v.fx * 0.12 : v.fx;
      const fy = narrow ? v.fy * 0.4 + 3.6 : v.fy;
      const fscale = narrow ? v.fscale * 0.6 : v.fscale;
      const camZ = v.camZ + (narrow ? 3 : 0);

      camera.position.set(
        v.camX + Math.sin(orbit) * 1.4 + px * 0.4,
        v.camY - lift + py * 0.3,
        camZ + dolly - (1 - Math.cos(orbit)) * 1.0
      );
      camera.lookAt(v.lookX, v.camY - lift * 0.85, 0);
      camera.updateMatrixWorld();

      formation.group.position.set(fx, fy - lift * 0.35, 0);
      formation.group.scale.setScalar(fscale);
      formation.update(clock, orbit);
      particles.points.position.copy(formation.group.position);
      particles.points.scale.setScalar(fscale);
      particles.points.rotation.y = orbit * 0.5;

      // Cursor light: where the pointer ray meets the formation's plane, nudged toward the viewer.
      ndc.set(input.x, input.y, 0.5).unproject(camera).sub(camera.position).normalize();
      const t = Math.abs(ndc.z) > 1e-4 ? -camera.position.z / ndc.z : 0;
      shared.uLight.value.copy(camera.position).addScaledVector(ndc, t);
      shared.uLight.value.z += 1.2;
      shared.uLightForce.value = presence;
      field.update(px, py, lift * 0.25);

      // Reduced motion: one still frame, redrawn only when something visible changes.
      if (reduced) {
        const key = `${state.section}|${paletteVersion}|${tierIndex}`;
        if (key === lastKey) return;
        lastKey = key;
      }

      gl.render(field.mesh, scene, camera, tier.bloom);

      if (!revealed) {
        revealed = true;
        canvas.classList.add('is-ready');
      }
    } catch (err) {
      fail(err && err.message ? err.message : 'render error');
    }
  }

  // ---- Pause when the tab is hidden
  let running = false;
  function play() {
    if (running || disposed) return;
    running = true;
    governor.reset();
    gsap.ticker.add(tick);
  }
  function pause() {
    if (!running) return;
    running = false;
    gsap.ticker.remove(tick);
  }
  const onVisibility = () => (document.hidden ? pause() : play());
  document.addEventListener('visibilitychange', onVisibility);

  const onContextLost = (e) => {
    e.preventDefault();
    fail('WebGL context lost');
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  if (!document.hidden) play();

  // ---- Cleanup: every listener, observer, GPU resource and the canvas itself
  function dispose() {
    if (disposed) return;
    disposed = true;
    pause();
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    reducedQuery.removeEventListener('change', onReducedChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    themeObserver.disconnect();
    Object.keys(PALETTE).forEach((key) => gsap.killTweensOf(shared[key].value));
    input.dispose();
    field.dispose();
    particles.dispose();
    formation.dispose();
    gl.dispose();
    canvas.remove();
  }

  return { dispose };
}
