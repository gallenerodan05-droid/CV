/**
 * Runs before the legacy script (see main.js import order).
 * Decides whether the WebGL layer may start and flags html.bg3d-active,
 * so the legacy 2D background stays idle instead of rendering twice.
 */
const root = document.documentElement;

function detect() {
  if (navigator.connection && navigator.connection.saveData) return false;   // data saver: keep the light 2D field
  try {
    const canvas = document.createElement('canvas');
    // failIfMajorPerformanceCaveat skips software renderers, which would crawl.
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch {
    return false;
  }
}

export const webglSupported = detect();
if (webglSupported) root.classList.add('bg3d-active');

/** Hand the background back to the legacy 2D canvas. Safe to call more than once. */
export function fallbackTo2D(reason) {
  if (!root.classList.contains('bg3d-active')) return;
  if (reason) console.warn('[bg3d] falling back to 2D background:', reason);
  root.classList.remove('bg3d-active');
  document.dispatchEvent(new CustomEvent('cv:bg3d-fallback'));
}
