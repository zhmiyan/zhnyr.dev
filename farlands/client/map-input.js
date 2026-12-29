import { bounds, zoomAt } from './chart.js';
// Gestures are local to the map. Capture the contact so a release beyond the
// marker or under a second thumb can never create an unintended pin.
export function chartInput(view, region, api) {
  const fingers = new Map();
  let tap;
  const point = (e) => {
    const b = view.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const center = () => ({ x: api.view().w / 2, y: api.view().h / 2 });
  function zoom(p, factor) {
    api.set(zoomAt(api.view(), p, factor, region.radius));
  }
  function pan(v, dx, dy) {
    api.set(bounds({ ...v, x: v.x - dx / v.k, z: v.z - dy / v.k }, region.radius));
  }
  function measure() {
    const [a, b] = fingers.values();
    return !b
      ? { ...a, d: 0 }
      : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  view.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode ? 17 : 1);
      zoom(point(e), Math.exp(-Math.max(-300, Math.min(300, d)) * 0.0021));
    },
    { passive: false },
  );
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || fingers.size >= 2) return;
    e.preventDefault();
    api.blur();
    view.focus({ preventScroll: true });
    view.setPointerCapture(e.pointerId);
    const p = point(e);
    fingers.set(e.pointerId, p);
    tap = fingers.size === 1 ? { p, button: e.target.closest('button') } : null;
  });
  view.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    const prev = measure(),
      p = point(e);
    if (tap && Math.hypot(p.x - tap.p.x, p.y - tap.p.y) < 6) return;
    tap = null;
    fingers.set(e.pointerId, p);
    view.classList.add('dragging');
    const next = measure(),
      v =
        prev.d > 4 && next.d > 4
          ? zoomAt(api.view(), prev, next.d / prev.d, region.radius)
          : api.view();
    pan(v, next.x - prev.x, next.y - prev.y);
  });
  function finish(e) {
    if (!fingers.delete(e.pointerId)) return;
    if (!fingers.size) view.classList.remove('dragging');
    const chosen = tap;
    tap = null;
    if (e.type !== 'pointerup' || !chosen) return;
    const p = point(e);
    if (Math.hypot(p.x - chosen.p.x, p.y - chosen.p.y) > 8) return;
    if (chosen.button) api.marker(chosen.button);
    else api.land(p);
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    view.addEventListener(event, finish);
  view.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && !e.detail && !e.pointerType) api.marker(b);
  });
  document.getElementById('bag').addEventListener('close', () => {
    tap = null;
    fingers.clear();
    view.classList.remove('dragging');
  });
  document.getElementById('bag').addEventListener('keydown', (e) => {
    if (!api.active() || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (e.target.matches('input')) return;
    const shift = {
      ArrowUp: [0, 64],
      ArrowDown: [0, -64],
      ArrowLeft: [64, 0],
      ArrowRight: [-64, 0],
    }[e.code];
    if (shift) pan(api.view(), ...shift);
    else if (['Equal', 'NumpadAdd', 'Minus', 'NumpadSubtract'].includes(e.code))
      zoom(center(), e.key === '-' ? 1 / 1.45 : 1.45);
    else if (e.code === 'KeyR') api.center();
    else if (e.code === 'Enter' && e.target === view) api.land(center());
    else if (e.code === 'Slash') document.getElementById('finder').focus();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  return (factor) => zoom(center(), factor);
}
