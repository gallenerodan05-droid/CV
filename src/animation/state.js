/**
 * Shared scene state.
 * Written only by animation/scroll.js (GSAP + ScrollTrigger).
 * The Three.js layers only read it.
 */
export const state = {
  progress: 0,          // 0..1 scroll progress through the active view
  velocity: 0,          // px/s, from ScrollTrigger
  section: 'home',      // active view id
  sectionIndex: 0,

  // Per-view targets, tweened when the view changes
  view: {
    hue: 0,             // radians of palette hue rotation
    strength: 1,
    camX: 0, camY: 0, camZ: 10,
    lookX: 0,
    fx: 3.4, fy: 0.2, fscale: 1   // formation position / scale
  },

  // Scroll-scrubbed offsets inside the active view
  scroll: {
    orbit: 0,           // radians the camera orbits the formation
    lift: 0,            // world units the camera descends
    dolly: 0,           // world units the camera pulls back
    hue: 0              // extra hue drift
  }
};
