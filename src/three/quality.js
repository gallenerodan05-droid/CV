/**
 * Adaptive quality: an initial tier from device hints, then a governor
 * that steps down (never up, to avoid flicker) if frames run slow.
 */
export const TIERS = [
  { name: 'low',    dpr: 1,   particles: 5000,  octaves: 2, bloom: false, samples: 0, fieldScale: 0.4, detail: 3 },
  { name: 'medium', dpr: 1.5, particles: 10000, octaves: 3, bloom: true,  samples: 0, fieldScale: 0.5, detail: 4 },
  { name: 'high',   dpr: 2,   particles: 18000, octaves: 4, bloom: true,  samples: 4, fieldScale: 0.6, detail: 6 }
];

export function pickInitialTier() {
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  if (coarse || small) return cores >= 6 && memory >= 4 ? 1 : 0;
  if (cores >= 8 && memory >= 8) return 2;
  return cores >= 4 ? 1 : 0;
}

/**
 * @param {number} start  starting tier index
 * @param {(tierIndex: number) => void} onChange
 */
export function createGovernor(start, onChange) {
  let tier = start;
  let elapsed = 0;
  let sum = 0;
  let count = 0;
  const WARMUP_MS = 2500;
  const WINDOW = 120;          // frames per measurement
  const SLOW_MS = 24;          // average frame time that counts as struggling

  return {
    get tier() { return tier; },
    /** Feed real frame times (ms). */
    sample(dt) {
      if (dt > 100) return;                    // tab switch / hitch, not a trend
      elapsed += dt;
      if (elapsed < WARMUP_MS) return;
      sum += dt;
      if (++count < WINDOW) return;
      const avg = sum / count;
      sum = 0; count = 0;
      if (avg > SLOW_MS && tier > 0) {
        tier -= 1;
        elapsed = 0;                           // let the new tier settle first
        onChange(tier);
      }
    },
    reset() { elapsed = 0; sum = 0; count = 0; }
  };
}
