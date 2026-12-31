import { mouseLook } from './mouselook.js';

const $ = (id) => document.getElementById(id);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function bind(canvas, { drive, pick, toggle, announce }) {
  const keys = new Set(),
    pointers = new Map();
  const state = { yaw: 0, pitch: 0.225, zoom: 4.8 };
  let pad = null,
    sx = 0,
    sz = 0,
    pinch = 0;
  const mouse = mouseLook(canvas, { look, clearInput, announce });
  function zoom(value) {
    state.zoom = value < 1 ? 0 : clamp(value, 1.2, 8);
    if (!state.zoom) state.pitch = clamp(state.pitch, -0.5, 0.28);
    $('camera').setAttribute('aria-pressed', String(!state.zoom));
  }
  function change() {
    zoom(state.zoom ? 0 : 4.8);
  }
  $('camera').onclick = change;
  const full = $('fullscreen');
  if (!document.fullscreenEnabled) full.hidden = true;
  full.onclick = async () => {
    try {
      await (document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen());
    } catch {
      announce('Fullscreen is unavailable here.');
    }
  };
  document.addEventListener('fullscreenchange', () => {
    full.title = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
    full.setAttribute('aria-label', full.title);
  });
  function look(x, y) {
    state.yaw -= x * 0.0044;
    state.pitch = clamp(state.pitch + y * 0.0037, -1, 1.13);
  }
  canvas.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      const delta = ev.deltaY * (ev.deltaMode === 0 ? 0.008 : 0.28);
      zoom(state.zoom ? state.zoom + delta : delta > 0 ? Math.max(1.5, delta) : 0);
    },
    { passive: false },
  );
  canvas.addEventListener('pointerdown', (e) => {
    if (document.pointerLockElement) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    // Ask during the trusted press, before the first few pixels of motion could turn it into a drag.
    if (e.pointerType === 'mouse' && e.isPrimary) mouse.request(e);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 2) pinch = spacing();
  });
  function spacing() {
    const [a, b] = pointers.values();
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  canvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev || document.pointerLockElement) return;
    const x = e.clientX - prev[0],
      y = e.clientY - prev[1];
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 2) {
      const space = spacing();
      zoom(state.zoom + (pinch - space) * 0.027);
      pinch = space;
    } else look(x, y);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(type, (e) => pointers.delete(e.pointerId));
  function steer(x, z) {
    sx = x;
    sz = z;
    $('stick').firstElementChild.style.transform = `translate(${x * 25}px,${z * 25}px)`;
  }
  const stick = $('stick');
  function padMove(e) {
    if (pad !== e.pointerId) return;
    const box = stick.getBoundingClientRect(),
      x = e.clientX - box.x - box.width * 0.5,
      z = e.clientY - box.y - box.height * 0.5;
    const d = Math.max(34, Math.hypot(x, z));
    if (Math.hypot(x, z) < 4) steer(0, 0);
    else steer(x / d, z / d);
    motion();
  }
  stick.onpointerdown = (e) => {
    if (pad !== null) return;
    pad = e.pointerId;
    stick.setPointerCapture(pad);
    padMove(e);
  };
  stick.onpointermove = padMove;
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    stick.addEventListener(type, (e) => {
      if (e.pointerId === pad) {
        pad = null;
        steer(0, 0);
        motion();
      }
    });
  const held = (k) => Number(keys.has(k));
  function motion() {
    const x = held('KeyD') - held('KeyA') + sx,
      z = held('KeyS') - held('KeyW') + sz;
    const scale = Math.max(1, Math.hypot(x, z)),
      c = Math.cos(state.yaw),
      s = Math.sin(state.yaw);
    const dx = clamp((c * x + s * z) / scale, -1, 1),
      dz = clamp((c * z - s * x) / scale, -1, 1);
    drive({ x: dx, z: dz });
  }
  function clearInput() {
    keys.clear();
    pointers.clear();
    pad = null;
    steer(0, 0);
    motion();
  }
  function clear() {
    clearInput();
    mouse.release();
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (document.body.dataset.ready !== 'yes') return;
    if (e.isComposing || e.target.matches?.('input,textarea,select,[contenteditable]')) return;
    if (e.code === 'KeyT' || e.code === 'KeyG') {
      toggle(e.code === 'KeyT' ? 'studio' : 'social');
      return;
    }
    if (e.code === 'KeyB') {
      toggle('items');
      return;
    }
    if (e.code === 'KeyK') {
      toggle('quarry');
      return;
    }
    if (e.code === 'KeyJ') {
      toggle('garden');
      return;
    }
    if (e.code === 'KeyF') {
      toggle('creel');
      return;
    }
    if (e.code === 'KeyH') {
      toggle('street');
      return;
    }
    if (e.code === 'KeyM') {
      toggle('places');
      return;
    }
    if ($('bag').open) return;
    if (e.code === 'Escape') {
      clear();
      return;
    }
    if (e.code === 'KeyL') {
      mouse.toggle();
      return;
    }
    if (e.code === 'KeyE') pick();
    if (e.code === 'KeyX' && !$('cut-line').hidden) $('cut-line').click();
    if (e.code === 'KeyQ') $('switch').click();
    if (e.code === 'KeyC') change();
    if (e.code.startsWith('Arrow')) e.preventDefault();
    keys.add(e.code);
    motion();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    motion();
  });
  addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  return {
    state,
    clear,
    motion,
    turn(dt) {
      look(
        (held('ArrowRight') - held('ArrowLeft')) * dt * 450,
        (held('ArrowDown') - held('ArrowUp')) * dt * 380,
      );
      motion();
    },
  };
}
