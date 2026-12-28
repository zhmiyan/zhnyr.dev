// Own the browser's relative pointer, never fake a locked state by hiding a free cursor.
export function mouseLook(canvas, { look, clearInput, announce }) {
  const hint = document.getElementById('mouse-tip');
  const owns = () => document.pointerLockElement === canvas;
  const canPlay = () =>
    document.body.dataset.ready === 'yes' &&
    !document.hidden &&
    !document.getElementById('bag').open &&
    document.getElementById('connection').hidden;
  let pending = false,
    wanted = false,
    warp,
    denied = false,
    generation = 0;
  function sync() {
    const locked = wanted && owns();
    canvas.classList.toggle('looking', locked);
    hint.textContent = locked
      ? 'Mouse look · Esc to release'
      : denied || !canvas.requestPointerLock
        ? 'Drag to look · Arrow keys to turn'
        : 'Click world or press L to lock mouse';
  }
  function failed() {
    if (!pending || owns()) return;
    pending = wanted = false;
    warp = null;
    denied = true;
    sync();
    announce('Mouse lock unavailable. Drag to look or press L to retry.');
  }
  function request(event) {
    if (pending || document.pointerLockElement || !canPlay()) return;
    const id = ++generation;
    wanted = pending = true;
    warp = event ? [event.clientX, event.clientY] : null;
    if (!canvas.requestPointerLock) return failed();
    try {
      // Modern versions return a Promise; older ones signal through pointerlockerror only.
      canvas.requestPointerLock()?.catch(() => {
        if (id === generation) failed();
      });
    } catch {
      failed();
    }
  }
  function release() {
    wanted = pending = false;
    warp = null;
    generation++;
    sync();
    if (owns()) document.exitPointerLock();
  }
  document.addEventListener('pointerlockerror', failed);
  document.addEventListener('pointerlockchange', () => {
    pending = false;
    if (owns()) {
      if (!wanted || !canPlay()) {
        release();
        return;
      }
      denied = false;
    } else {
      wanted = false;
      warp = null;
      clearInput();
    }
    sync();
  });
  document.addEventListener('mousemove', (e) => {
    if (!owns() || !wanted) return;
    // Ignore only a browser-generated jump from the acquisition coordinates to the origin.
    const skip = warp && e.movementX === -warp[0] && e.movementY === -warp[1];
    warp = null;
    if (!skip) look(e.movementX, e.movementY);
  });
  sync();
  return {
    request,
    release,
    toggle() {
      if (owns() || pending) release();
      else request();
    },
  };
}
