/**
 * Pointer input for the 3D layer. One passive listener; values are smoothed
 * in update() so the scene never reacts to raw jitter. Never blocks the page:
 * nothing here calls preventDefault.
 */
export function createInput() {
  const input = {
    x: 0, y: 0,        // smoothed pointer, NDC (-1..1)
    presence: 0,       // 0..1, eases in while the pointer is over the page
    tx: 0, ty: 0,
    active: false
  };

  const onMove = (e) => {
    input.tx = (e.clientX / window.innerWidth) * 2 - 1;
    input.ty = -((e.clientY / window.innerHeight) * 2 - 1);
    input.active = true;
  };
  const onLeave = () => { input.active = false; };
  const onUp = (e) => { if (e.pointerType !== 'mouse') input.active = false; };   // touch: let the light fade

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);

  input.update = (dt) => {
    const k = 1 - Math.exp(-dt * 6);
    input.x += (input.tx - input.x) * k;
    input.y += (input.ty - input.y) * k;
    const target = input.active ? 1 : 0;
    input.presence += (target - input.presence) * (1 - Math.exp(-dt * 3));
  };

  input.dispose = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  };

  return input;
}
