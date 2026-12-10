// Entry point.
// 1. support.js runs first and flags html.bg3d-active when WebGL2 is usable,
//    so the legacy 2D background knows to stay idle.
// 2. The legacy site script (unchanged behaviour) runs next.
// 3. Three.js + GSAP load lazily once the page is idle, so they never delay
//    the content. Any failure hands the background back to the 2D canvas.
import { webglSupported, fallbackTo2D } from './three/support.js';
import './legacy/app.js';

async function boot() {
  let scroll = null;
  try {
    const [{ state }, { initScroll }, { startBackground3D }] = await Promise.all([
      import('./animation/state.js'),
      import('./animation/scroll.js'),
      import('./three/index.js')
    ]);
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    scroll = initScroll(state, () => reducedQuery.matches);
    const background = startBackground3D({
      state,
      onFail(reason) {
        scroll.dispose();
        fallbackTo2D(reason);
      }
    });

    if (import.meta.hot) {
      import.meta.hot.dispose(() => {
        background.dispose();
        scroll.dispose();
      });
    }
  } catch (err) {
    if (scroll) scroll.dispose();
    fallbackTo2D(err);
  }
}

if (webglSupported) {
  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 200));
  idle(boot, { timeout: 1500 });
}
