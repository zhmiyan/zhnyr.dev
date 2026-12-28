import { fields, homeFlag, border } from '../content/scouts.js';
import { distance, reach } from '../core/stride.js';
import { waiting } from '../core/scouts.js';
import { cameraBox, incline, predictor, objective } from './ranging.js';
import { el, link, button, icon } from './ui.js';
import { color } from './scoutbook.js';
const clamp = (n, r) => Math.min(r, Math.max(-r, n));
const axes = {
  w: [0, -1],
  arrowup: [0, -1],
  a: [-1, 0],
  arrowleft: [-1, 0],
  s: [0, 1],
  arrowdown: [0, 1],
  d: [1, 0],
  arrowright: [1, 0],
};
const set = (e, k, t) => {
  if (e.dataset[k] !== String(t)) e.dataset[k] = t;
};
const text = (e, t) => {
  if (e.textContent !== t) e.textContent = t;
};
function position(n, { left, top }) {
  n.style.transform = `translate(${left}px,${top}px) translate(-50%,-50%)`;
}
export function scouting(lens, initial, send, draft, redraw) {
  const source = new AbortController(),
    listen = (n, k, fn) => n.addEventListener(k, fn, { signal: source.signal });
  let w = initial.roam,
    i = initial.seat;
  const { id, place } = w,
    f = fields[place];
  if (draft.pilot?.id !== id) draft.pilot = predictor(w, i, send);
  const pilot = draft.pilot,
    me = pilot.point;
  pilot.accept(w, i);
  const status = el('span', 'count'),
    name = el('strong', '', f.name),
    dir = icon('arrow'),
    cue = el('span', '');
  const scoreboard = el('div', 'range-status', name, status),
    compass = button(
      '',
      () => {
        const next = objective(w, i, me);
        if (next) aim(next);
      },
      'bearing',
    );
  compass.append(dir, cue);
  let skipTapUntil = 0;
  const guide = button(
    '',
    (e) => {
      if (e.detail === 0 || performance.now() > skipTapUntil) interact();
    },
    'call-snail',
  );
  guide.id = 'guide';
  // Chromium need not synthesize a click for a second finger while steering.
  listen(guide, 'pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !pointer || pointer.id === e.pointerId || guide.disabled)
      return;
    e.preventDefault();
    skipTapUntil = performance.now() + 480;
    interact();
  });
  const map = button('Map', toggleMap, 'map-mode', 'map');
  map.id = 'overview';
  const log = link('Scout book', 'scoutbook', 'book');
  log.classList.add('scout-link');
  const knob = el('span', 'knob', icon('pet')),
    pad = el('div', 'pad', knob);
  pad.setAttribute('aria-label', 'Drag to steer or use WASD or the arrow keys');
  const hint = el('span', 'steer-tip', 'Drag to steer · WASD · E to call');
  const land = el('div', 'painted-land');
  land.style.backgroundColor = color(f.grass);
  const keys = new Set();
  let pointer = null,
    stick = [0, 0],
    goal = null,
    stalled = 0,
    wide = false,
    cam,
    last = performance.now(),
    lastSend = last,
    closed = false;
  const obstacles = [];
  for (const [kind, items] of [
    ['pool', f.pools],
    ['bush', f.islands],
  ])
    for (const [x, z, r] of items) {
      const node = el('i', kind);
      node.style.backgroundColor = color(kind === 'bush' ? f.tree : f.water);
      land.append(node);
      obstacles.push({ node, x, z, r });
    }
  function marker(p, k, label, symbol) {
    const n = button('', () => aim(p), 'where', symbol);
    n.dataset.waypoint = k;
    n.setAttribute('aria-label', `Walk to ${label}`);
    n.append(el('small', '', label));
    if (p.shell) n.firstChild.style.fill = color(p.shell);
    return n;
  }
  const flag = marker(homeFlag, 'home', 'Flag', 'flag'),
    babies = f.babies.map((b) => marker(b, b.id, b.name, 'snail'));
  const self = el('i', 'ranger', icon('cat')),
    other = el('i', 'ranger other', icon('cat'));
  const dots = f.babies.map((b) => {
    const n = el('i', 'little-dot', icon('snail'));
    n.firstChild.style.fill = color(b.shell);
    return n;
  });
  const mapTip = el('span', 'map-tip');
  lens.append(
    mapTip,
    land,
    flag,
    ...babies,
    ...dots,
    self,
    other,
    scoreboard,
    compass,
    pad,
    hint,
    guide,
    map,
    log,
  );

  function draw() {
    const width = lens.clientWidth || innerWidth,
      height = lens.clientHeight || innerHeight;
    cam = cameraBox(width, height, me, wide);
    const friend = w.players[1 - i],
      p = w.players[i];
    lens.survey = { w, i, me, cam, wide };
    set(lens, 'wide', wide);
    set(lens, 'towing', p.trail.length);
    set(lens, 'banked', w.safe.length);
    set(lens, 'pair', !!friend);
    set(lens, 'walking', !!(keys.size || pointer || goal));
    set(lens, 'x', me.x.toFixed(3));
    set(lens, 'z', me.z.toFixed(3));
    set(lens, 'peerX', friend?.x ?? '');
    text(status, `${w.safe.length}/3 home · ${p.trail.length} following${friend ? ' · Duo' : ''}`);
    text(
      mapTip,
      p.trail.length ? 'Tap Flag, then Bring home.' : 'Tap a name to walk. Whistle nearby.',
    );
    const target = objective(w, i, me);
    const d = target ? distance(target, me) : Infinity,
      near = d <= reach;
    guide.disabled = !near;
    const ready = near ? (target.slot < 0 ? 'home' : target.id) : '';
    set(guide, 'ready', ready);
    text(
      guide,
      near
        ? target.slot < 0
          ? `Bring home · ${p.trail.length}`
          : `Whistle · ${target.name}`
        : p.trail.length
          ? 'Lead home'
          : 'Whistle',
    );
    compass.disabled = !target;
    text(cue, target ? `Go to ${target.name} · ${Math.ceil(d)} m` : 'Your neighbor has the rest');
    dir.style.visibility = target ? 'visible' : 'hidden';
    if (target)
      dir.style.transform = `rotate(${Math.atan2((target.z - me.z) * Math.sin(incline), target.x - me.x)}rad)`;
    const placeMarker = (n, obj, dist) => {
      const { left, top: y } = cam.project(obj),
        top =
          y - (wide ? Math.min(33, cam.scale * 0.52 + 13) : Math.min(87, cam.scale * 0.77 + 24));
      // A close-up can put a distant waypoint under the joystick or book. The overview
      // always leaves a band of clear ground between the two rows of controls.
      const corner =
        (top < 147 && left < 252) ||
        (top < 90 && left > width - 220) ||
        (top > height - 168 && (left < 172 || left > width - 204));
      n.hidden =
        left < 25 ||
        left > width - 25 ||
        top < 27 ||
        top > height - 25 ||
        (!wide && corner) ||
        dist <= 0.88;
      position(n, { left, top });
    };
    placeMarker(flag, homeFlag, distance(me, homeFlag));
    f.babies.forEach((b, k) => {
      if (!waiting(w, k)) {
        babies[k].hidden = true;
        return;
      }
      placeMarker(babies[k], b, distance(me, b));
    });
    if (!document.querySelector('canvas[data-roam]')) {
      const u = cam.scale,
        t = Math.sin(incline);
      for (const o of obstacles) {
        o.node.style.width = `${2 * o.r * u}px`;
        o.node.style.height = `${2 * o.r * u * t}px`;
        position(o.node, cam.project(o));
      }
      position(self, cam.project(me));
      other.hidden = !friend;
      if (friend) position(other, cam.project(friend));
      dots.forEach((dot, k) => {
        const owner = w.players.find((p) => p?.trail.includes(k));
        dot.hidden = !owner;
        if (owner) {
          const pt = owner === p ? me : owner;
          position(
            dot,
            cam.project({ x: pt.x - (owner.trail.indexOf(k) + 1) * 0.79, z: pt.z + 0.45 }),
          );
        }
      });
    }
    redraw();
  }
  function aim(p) {
    goal = { x: clamp(p.x, border.x), z: clamp(p.z, border.z) };
    stalled = 0;
    hint.hidden = true;
  }
  function toggleMap() {
    wide = !wide;
    map.setAttribute('aria-pressed', String(wide));
    map.lastChild.textContent = wide ? 'Close-up' : 'Map';
    draw();
  }
  function flush(t) {
    lastSend = t;
    pilot.flush();
  }
  function update(t) {
    const ms = Math.max(0, Math.min(155, t - last));
    last = t;
    if (closed || document.hidden) return;
    let [x, z] = stick;
    for (const key of keys) {
      x += axes[key][0];
      z += axes[key][1];
    }
    if (goal) {
      const d = distance(me, goal);
      if (d < 0.075) {
        goal = null;
      } else {
        const scale = Math.max(d, ms * 0.005);
        x = (goal.x - me.x) / scale;
        z = (goal.z - me.z) / scale;
      }
    }
    if (ms > 0 && (x || z)) {
      const before = { ...me },
        len = Math.max(1, Math.hypot(x, z));
      pilot.input(x / len, z / len, ms);
      if (goal) {
        stalled = distance(before, me) < 0.0001 ? stalled + ms : 0;
        if (stalled > 300) {
          goal = null;
          hint.hidden = false;
          text(hint, 'Path blocked · walk around it');
        }
      }
      draw();
    }
    if (t - lastSend >= 104) flush(t);
  }
  function interact() {
    if (closed || guide.disabled) return;
    const wanted = guide.dataset.ready;
    update(performance.now());
    flush(performance.now());
    const target = objective(w, i, me);
    if (
      !target ||
      distance(target, me) > reach ||
      wanted !== (target.slot < 0 ? 'home' : target.id)
    )
      return;
    goal = null;
    send(target.slot < 0 ? { type: 'shelter', id } : { type: 'whistle', id, slot: target.slot });
  }
  function keyChange(e, on) {
    if (on && (e.ctrlKey || e.altKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (on && !e.repeat && k === 'e') {
      e.preventDefault();
      interact();
      return;
    }
    if (on && !e.repeat && k === 'm') {
      e.preventDefault();
      toggleMap();
      return;
    }
    if (!Object.hasOwn(axes, k)) return;
    e.preventDefault();
    if (e.repeat) return;
    update(performance.now());
    if (on) {
      keys.add(k);
      goal = null;
      hint.hidden = true;
    } else keys.delete(k);
  }
  listen(document, 'keydown', (e) => keyChange(e, true));
  listen(document, 'keyup', (e) => keyChange(e, false));
  listen(lens, 'pointerdown', (e) => {
    if (pointer || e.button !== 0 || e.target.closest('button')) return;
    const r = pad.getBoundingClientRect(),
      onPad = pad.contains(e.target);
    pointer = {
      id: e.pointerId,
      x: onPad ? r.left + r.width / 2 : e.clientX,
      y: onPad ? r.top + r.height / 2 : e.clientY,
      onPad,
      drag: false,
    };
    goal = null;
    lens.setPointerCapture(e.pointerId);
    move(e);
  });
  function move(e) {
    if (pointer?.id !== e.pointerId) return;
    const x = e.clientX - pointer.x,
      z = e.clientY - pointer.y;
    const d = Math.hypot(x, z);
    if (d > 7) {
      pointer.drag = true;
      hint.hidden = true;
    }
    update(performance.now());
    stick = d <= 7 ? [0, 0] : [x / Math.max(33, d), z / Math.max(33, d)];
    knob.style.transform = `translate(${stick[0] * 29}px,${stick[1] * 29}px)`;
  }
  function release(e) {
    if (pointer?.id !== e.pointerId) return;
    update(performance.now());
    if (e.type === 'pointerup' && !pointer.drag && !pointer.onPad)
      aim(cam.invert(e.clientX, e.clientY));
    pointer = null;
    stick = [0, 0];
    knob.style.transform = '';
  }
  listen(lens, 'pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(lens, type, release);
  function stop() {
    last = performance.now();
    keys.clear();
    goal = null;
    pointer = null;
    stick = [0, 0];
    knob.style.transform = '';
    flush(last);
  }
  listen(window, 'blur', stop);
  listen(document, 'visibilitychange', stop);
  const resize = new ResizeObserver(() => {
    if (!closed) draw();
  });
  resize.observe(lens);
  listen(window, 'resize', draw);
  const clock = setInterval(() => update(performance.now()), 25);
  draw();
  return {
    sync(s) {
      if (s.roam?.id !== id || s.roam.end || !s.roam.players[s.seat]) return false;
      w = s.roam;
      i = s.seat;
      pilot.accept(w, i);
      draw();
      return true;
    },
    dispose(push) {
      closed = true;
      clearInterval(clock);
      source.abort();
      resize.disconnect();
      if (push) stop();
      else delete draft.pilot;
    },
  };
}
