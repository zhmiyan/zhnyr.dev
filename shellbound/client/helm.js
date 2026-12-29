import { parcels, postRun } from '../content/lost.js';
import { rings, ports, islands } from '../content/sky.js';
import { countLit } from '../core/roost.js';
import { distance } from '../core/stride.js';
import { glideAir, waypoint, nearestRing, landing, edge } from '../core/airspace.js';
import { predictor } from './ranging.js';
import { el, icon, button, link } from './ui.js';
export const elevation = 0.74;
export function skyCamera(width, height, point, wide) {
  const ratio = Math.sin(elevation);
  const scale = wide
    ? Math.min((width - 104) / 30, (height - 185) / (28 * ratio), 31)
    : Math.min(width / 11.85, height / 9.02, 104);
  const cx = width / 2 - (wide ? 0 : point.x * scale),
    cy = height / 2 + (wide ? 0 : 3.04 * scale - point.z * scale * ratio);
  return {
    scale,
    cx,
    cy,
    project: (p) => ({ left: cx + scale * p.x, top: cy + scale * ratio * p.z }),
    invert: (x, y) => ({ x: (x - cx) / scale, z: (y - cy) / scale / ratio }),
  };
}
export const nextPort = (a) => ports.find((k) => !a.lit[k]) ?? 'spire';
const axes = {
  w: [0, -1],
  a: [-1, 0],
  s: [0, 1],
  d: [1, 0],
  arrowleft: [-1, 0],
  arrowright: [1, 0],
  arrowup: [0, -1],
  arrowdown: [0, 1],
};
const set = (node, k, v) => {
  if (node.dataset[k] !== String(v)) node.dataset[k] = v;
};
const label = (node, value) => {
  if (node.textContent !== value) node.textContent = value;
};
function position(node, p) {
  node.style.transform = `translate(${p.left}px,${p.top}px) translate(-50%,-50%)`;
}
const clamp = (x) => Math.max(-edge, Math.min(x, edge));
export function helm(lens, initial, send, draft, redraw) {
  const abort = new AbortController(),
    listen = (el, k, fn) => el.addEventListener(k, fn, { signal: abort.signal });
  let state = initial,
    craft = state.airship,
    a = state.home.air;
  const { id } = craft,
    settings = { id, players: [craft], place: craft.speed };
  // Changes to the flight kit can change speed between packets, never a position or reward.
  const pilot = predictor(settings, 0, send, glideAir, 'soar'),
    me = pilot.point;
  const surface = el('div', 'air-ocean'),
    marks = el('div', 'air-marks');
  const lead = el('strong'),
    summary = el('span'),
    info = el('div', 'air-meter', lead, summary);
  const controls = el('div', 'air-actions');
  const clock = button(
    '',
    () => {
      const states = a.lit.spire
        ? ['day', 'dusk', 'night', 'auroraLight']
        : ['day', 'dusk', 'night'];
      draft.weather = states[(states.indexOf(draft.weather ?? 'day') + 1) % states.length];
      refreshClock();
      draw();
    },
    'air-tool',
  );
  clock.id = 'skyTime';
  function refreshClock() {
    const mode = draft.weather ?? 'day';
    clock.replaceChildren(icon(mode));
    clock.title = `${mode === 'auroraLight' ? 'Aurora' : mode} · Change sky`;
    clock.setAttribute('aria-label', clock.title);
  }
  refreshClock();
  const map = button('Map', toggle, 'air-tool', 'map');
  map.id = 'skyMap';
  const log = link('Log', 'hangar', 'book');
  log.id = 'skyLog';
  log.classList.add('air-tool');
  const pad = el('div', 'air-pad', el('i', '', icon('sky')));
  pad.setAttribute('aria-label', 'Drag to steer Puddle');
  const direction = icon('arrow'),
    verb = el('strong'),
    range = el('span');
  const go = button('', action, 'air-go');
  go.id = 'skyGo';
  go.append(direction, el('span', '', verb, range));
  const hint = el('div', 'air-hint'),
    message = el('span', 'air-flash');
  message.dataset.feedback = '';
  message.setAttribute('role', 'status');
  const markers = Object.entries(islands).map(([k, v]) => {
    const pin = button(
      '',
      () => {
        draft.route = k;
        wide = false;
        target = null;
        auto = false;
        draw();
      },
      'air-pin',
    );
    pin.dataset.port = k;
    pin.setAttribute('aria-label', `Chart ${v.name}`);
    pin.append(icon('flag'), el('span', '', v.short));
    marks.append(pin);
    return [pin, k, v];
  });
  const land = Object.entries(islands).map(([k, v]) => {
    const node = el('i', 'air-islet', icon(k === 'spire' ? 'tower' : 'home'));
    node.style.backgroundColor = '#' + v.land.toString(16).padStart(6, '0');
    surface.append(node);
    return [node, v];
  });
  const hoops = rings.map((r, i) => {
    const n = el('span', 'air-loop');
    surface.append(n);
    return n;
  });
  const you = el('span', 'air-snail', icon('snail')),
    friend = el('span', 'air-snail air-pal', icon('snail')),
    cursor = el('span', 'air-target', icon('arrow'));
  const location = el('span', 'air-location', icon('snail'));
  const mail = postRun.map((key) => {
    const n = el('span', 'air-mail', icon('tide'));
    n.dataset.parcel = key;
    marks.append(n);
    return n;
  });
  marks.append(location);
  let collecting = '',
    recoverAt = 0;
  surface.append(you, friend);
  controls.append(map, log);
  lens.append(surface, marks, cursor, info, clock, controls, pad, hint, go, message);
  let pointer = null,
    stick = [0, 0],
    target = null,
    wide = false,
    auto = false,
    cam,
    closed = false,
    last = performance.now(),
    lastSent = last,
    pending = -1,
    attempt = 0;
  const keys = new Set();
  draft.route ??= nextPort(a);
  function draw() {
    const w = lens.clientWidth || innerWidth,
      h = lens.clientHeight || innerHeight,
      key = draft.route,
      isle = islands[key],
      dest = waypoint(a, key);
    const d = distance(me, dest),
      ready = dest.slot === -1 && d <= landing,
      locked = key === 'spire' && countLit(a) < ports.length;
    cam = skyCamera(w, h, me, wide);
    lens.voyage = {
      cam,
      me,
      state,
      peer: craft.peer,
      wide,
      theme: draft.weather ?? 'day',
      target: key,
    };
    set(lens, 'wide', wide ? 'yes' : 'no');
    set(lens, 'x', me.x.toFixed(2));
    set(lens, 'z', me.z.toFixed(2));
    set(lens, 'theme', lens.voyage.theme);
    set(lens, 'goal', key);
    set(lens, 'lit', countLit(a));
    set(lens, 'awake', a.lit.spire ? 'yes' : 'no');
    set(lens, 'duo', craft.peer ? 'yes' : 'no');
    const found = a.rings.filter((i) => rings[i].key === key).length;
    set(lens, 'found', found);
    label(lead, wide ? 'The Skywilds' : isle.name);
    label(
      summary,
      `${countLit(a)}/6 beacons · ${craft.peer ? 'Flying together' : `${a.rings.length}/18 rings`}`,
    );
    set(go, 'ready', ready && !locked ? 'yes' : 'no');
    set(go, 'auto', auto ? 'yes' : 'no');
    label(
      verb,
      locked
        ? 'Next beacon'
        : ready
          ? a.lit[key]
            ? 'Revisit'
            : key === 'spire'
              ? 'Wake Morrow'
              : 'Tune beacon'
          : auto
            ? 'Flying · Stop'
            : 'Fly trail',
    );
    label(
      range,
      locked
        ? 'Pick an outer isle'
        : ready
          ? isle.short
          : dest.slot >= 0
            ? `Ring ${dest.n + 1}/3 · ${Math.ceil(d)} m`
            : `${isle.short} · ${Math.ceil(d)} m`,
    );
    direction.style.transform = `rotate(${Math.atan2((dest.z - me.z) * Math.sin(elevation), dest.x - me.x)}rad)`;
    direction.style.visibility = ready ? 'hidden' : 'visible';
    label(
      hint,
      wide
        ? 'Pick a flag to chart your route'
        : ready
          ? 'Tap the beacon button · E'
          : auto
            ? 'Puddle is following the wind'
            : a.rings.length === 0
              ? 'Steer through hoops or tap Fly trail'
              : `${isle.short} · ${key === 'spire' ? 'The last bell' : found + ' / 3 rings'}`,
    );
    map.lastChild.textContent = wide ? 'Fly' : 'Map';
    map.setAttribute('aria-pressed', String(wide));
    go.hidden = pad.hidden = wide;
    for (const [pin, k, spot] of markers) {
      pin.hidden = !wide;
      if (wide) {
        position(pin, cam.project(spot));
        set(pin, 'lit', a.lit[k] ? 'yes' : 'no');
        pin.setAttribute('aria-pressed', String(k === key));
      }
    }
    const chartPoint = cam.project(me),
      height = cam.scale * Math.cos(elevation) * 3.77;
    const pos = (p) => {
      const at = cam.project(p);
      if (!wide) at.top -= height;
      return at;
    };
    location.hidden = !wide;
    if (wide) position(location, { left: chartPoint.left, top: chartPoint.top - 31 });
    for (const [index, n] of mail.entries()) {
      const k = postRun[index],
        p = parcels[k],
        d = distance(me, p);
      n.hidden = a.letters.includes(k) || (!wide && d > 6.1);
      if (!n.hidden) {
        const xy = pos(p);
        position(n, { left: xy.left, top: xy.top - (wide ? 0 : cam.scale * 1.18) });
      }
    }
    set(lens, 'letters', a.letters.length);
    const pt = pos(dest),
      left = Math.max(27, Math.min(w - 27, pt.left));
    cursor.hidden = wide || ready || d < 1.32;
    if (!cursor.hidden) {
      position(cursor, { left, top: Math.min(h - 123, Math.max(110, pt.top - 1.16 * cam.scale)) });
    }
    if (!document.querySelector('canvas[data-wilds]')) {
      for (const [n, spot] of land) {
        position(n, cam.project(spot));
        n.style.width = `${Math.max(32, cam.scale * 4)}px`;
      }
      hoops.forEach((n, i) => {
        n.hidden = a.rings.includes(i);
        if (!n.hidden) position(n, pos(rings[i]));
      });
      position(you, pos(me));
      friend.hidden = !craft.peer;
      if (craft.peer) position(friend, pos(craft.peer));
    }
    redraw();
  }
  function flush(time) {
    lastSent = time;
    pilot.flush();
  }
  function pause() {
    keys.clear();
    stick = [0, 0];
    pointer = null;
    target = null;
    auto = false;
    pad.firstChild.style.transform = '';
    last = performance.now();
    flush(last);
  }
  function toggle() {
    pause();
    wide = !wide;
    draw();
  }
  function action() {
    if (wide || closed) return;
    if (draft.route === 'spire' && countLit(a) < ports.length) {
      draft.route = nextPort(a);
      draw();
      return;
    }
    if (go.dataset.ready === 'yes') {
      pause();
      send({ type: 'tune', id, key: draft.route });
      return;
    }
    target = null;
    auto = !auto;
    draw();
  }
  function tick(t) {
    const dt = Math.min(153, Math.max(0, t - last));
    last = t;
    if (closed || document.hidden || wide) return;
    const packet = postRun.find((k) => !a.letters.includes(k) && distance(me, parcels[k]) <= 1.32);
    if (packet && (collecting !== packet || t - recoverAt > 1150)) {
      collecting = packet;
      recoverAt = t;
      flush(t);
      send({ type: 'recover', key: packet, id });
      if (closed) return;
    }
    const r = nearestRing(a, me);
    if (r >= 0 && (r !== pending || t - attempt > 1100)) {
      pending = r;
      attempt = t;
      flush(t);
      send({ type: 'windCatch', id, slot: r });
      if (closed) return;
    }
    let [x, z] = stick;
    for (const k of keys) {
      x += axes[k][0];
      z += axes[k][1];
    }
    const goal = auto ? waypoint(a, draft.route) : target;
    if (goal) {
      const d = distance(me, goal),
        stop = auto && goal.slot < 0 ? 1.32 : 0.09;
      if (d <= stop) {
        if (!auto || goal.slot < 0) {
          target = null;
          auto = false;
          draw();
        }
        x = 0;
        z = 0;
      } else {
        const denominator = Math.max(d, (dt * craft.speed) / 1000);
        x = (goal.x - me.x) / denominator;
        z = (goal.z - me.z) / denominator;
      }
    }
    if (x || z) {
      const mag = Math.max(1, Math.hypot(x, z));
      pilot.input(x / mag, z / mag, dt);
      draw();
    }
    if (t - lastSent >= 118) flush(t);
  }
  function key(e, on) {
    if (on && (e.repeat || e.ctrlKey || e.metaKey || e.altKey)) return;
    const k = e.key.toLowerCase();
    if (on && k === 'm') {
      e.preventDefault();
      toggle();
      return;
    }
    if (on && k === 'e') {
      e.preventDefault();
      action();
      return;
    }
    if (wide || !Object.hasOwn(axes, k)) return;
    e.preventDefault();
    tick(performance.now());
    if (on) {
      auto = false;
      target = null;
      keys.add(k);
    } else {
      keys.delete(k);
      flush(performance.now());
    }
  }
  listen(document, 'keydown', (e) => key(e, true));
  listen(document, 'keyup', (e) => key(e, false));
  listen(lens, 'pointerdown', (e) => {
    if (wide || pointer || e.button !== 0 || e.target.closest('button')) return;
    const r = pad.getBoundingClientRect(),
      fixed = pad.contains(e.target);
    pointer = {
      id: e.pointerId,
      x: fixed ? r.x + r.width / 2 : e.clientX,
      y: fixed ? r.y + r.height / 2 : e.clientY,
      fixed,
    };
    auto = false;
    target = null;
    lens.setPointerCapture(e.pointerId);
    move(e);
  });
  function move(e) {
    if (e.pointerId !== pointer?.id) return;
    const x = e.clientX - pointer.x,
      z = e.clientY - pointer.y,
      d = Math.hypot(x, z);
    if (d > 7) pointer.drag = true;
    tick(performance.now());
    stick = d <= 7 ? [0, 0] : [x / Math.max(d, 31), z / Math.max(d, 31)];
    pad.firstChild.style.transform = `translate(${stick[0] * 26}px,${stick[1] * 26}px)`;
  }
  function release(e) {
    if (e.pointerId !== pointer?.id) return;
    tick(performance.now());
    if (e.type === 'pointerup' && !pointer.drag && !pointer.fixed) {
      const pt = cam.invert(e.clientX, e.clientY + cam.scale * 3.77 * Math.cos(elevation));
      target = { x: clamp(pt.x), z: clamp(pt.z) };
    }
    pointer = null;
    stick = [0, 0];
    pad.firstChild.style.transform = '';
    flush(performance.now());
    draw();
  }
  listen(lens, 'pointermove', move);
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(lens, k, release);
  listen(window, 'blur', pause);
  listen(document, 'visibilitychange', pause);
  const observer = new ResizeObserver(() => {
    if (!closed) draw();
  });
  observer.observe(lens);
  const loop = setInterval(() => tick(performance.now()), 25);
  draw();
  return {
    sync(next) {
      const update = next.airship;
      if (update?.id !== id || update.bell || update.result) return false;
      state = next;
      craft = update;
      a = state.home.air;
      settings.place = craft.speed;
      pilot.accept({ id, players: [craft] }, 0);
      if (pending !== -1 && a.rings.includes(pending)) pending = -1;
      draw();
      return true;
    },
    dispose(push) {
      closed = true;
      clearInterval(loop);
      observer.disconnect();
      abort.abort();
      if (push) pause();
    },
  };
}
