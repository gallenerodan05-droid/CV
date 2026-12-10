import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const VIEW_ORDER = ['home', 'about', 'skills', 'education', 'projects', 'interactive', 'contact'];

// One "shot" per view. The formation alternates sides so each view feels like a new scene.
const PRESETS = {
  home:        { hue:  0.00, strength: 1.00, camX:  0.0, camY:  0.0, camZ: 10, lookX:  0.0, fx:  3.4, fy:  0.2, fscale: 1.00 },
  about:       { hue:  0.12, strength: 0.90, camX: -0.8, camY:  0.6, camZ: 11, lookX: -0.4, fx: -3.6, fy:  0.4, fscale: 0.80 },
  skills:      { hue: -0.20, strength: 0.85, camX:  0.6, camY: -0.4, camZ: 12, lookX:  0.3, fx:  3.8, fy: -0.6, fscale: 0.90 },
  education:   { hue:  0.28, strength: 0.85, camX: -0.5, camY:  0.3, camZ: 11, lookX: -0.2, fx: -3.8, fy:  0.3, fscale: 0.75 },
  projects:    { hue: -0.32, strength: 0.80, camX:  0.8, camY:  0.8, camZ: 13, lookX:  0.4, fx:  4.2, fy:  0.8, fscale: 1.10 },
  interactive: { hue:  0.40, strength: 0.75, camX:  0.0, camY:  1.2, camZ: 14, lookX:  0.0, fx:  0.0, fy:  2.4, fscale: 0.70 },
  contact:     { hue:  0.08, strength: 1.00, camX: -0.3, camY: -0.2, camZ: 10, lookX:  0.0, fx:  3.0, fy: -0.4, fscale: 1.15 }
};

/**
 * Wires ScrollTrigger and view changes to the shared state.
 * @param {object} state  shared state (animation/state.js)
 * @param {() => boolean} isReduced  live prefers-reduced-motion check
 * @returns {{ dispose(): void }}
 */
export function initScroll(state, isReduced) {
  function applyView(view, instant) {
    const id = PRESETS[view] ? view : 'home';
    state.section = id;
    state.sectionIndex = VIEW_ORDER.indexOf(id);
    gsap.to(state.view, {
      ...PRESETS[id],
      duration: instant || isReduced() ? 0 : 1.8,
      ease: 'power3.inOut',
      overwrite: true
    });
  }

  // Scroll progress through the active view scrubs the camera rig.
  const rig = gsap.timeline({
    scrollTrigger: {
      start: 0,
      end: () => Math.max(1, ScrollTrigger.maxScroll(window)),
      scrub: 1,
      invalidateOnRefresh: true,
      onUpdate(self) {
        state.progress = self.progress;
        state.velocity = self.getVelocity();
      }
    }
  });
  rig.to(state.scroll, { orbit: 1.1, lift: 2.4, dolly: 1.6, hue: 0.15, ease: 'none' });

  // Views swap content (page height changes), so re-measure after each switch
  // and whenever the body resizes (filters, calculator tape, images loading...).
  let refreshTimer = 0;
  const scheduleRefresh = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 120);
  };

  const onViewChange = (e) => {
    applyView(e.detail && e.detail.view, false);
    scheduleRefresh();
  };
  document.addEventListener('cv:viewchange', onViewChange);

  const ro = new ResizeObserver(scheduleRefresh);
  ro.observe(document.body);

  // The legacy script already picked the first view before this module loaded.
  const active = document.querySelector('.view-panel.is-active');
  applyView(active ? active.dataset.view : 'home', true);

  return {
    dispose() {
      document.removeEventListener('cv:viewchange', onViewChange);
      ro.disconnect();
      clearTimeout(refreshTimer);
      rig.scrollTrigger && rig.scrollTrigger.kill();
      rig.kill();
      gsap.killTweensOf(state.view);
    }
  };
}
