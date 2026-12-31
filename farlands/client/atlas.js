import { distance } from '../core/harvest.js';
import {
  unproject,
  fitScale,
  bounds,
  pinLimit,
  forageState,
  normalScale,
  framing,
} from './chart.js';
import { places, layout, search, status, labelFor } from './landmarks.js';
import { course, length } from './course.js';
import { relief } from './relief.js';
import { captions, overlay, radar, icon, paints } from './atlas-art.js';
import { chartInput } from './map-input.js';

const $ = (id) => document.getElementById(id);
const node = (tag, txt) => {
  const el = document.createElement(tag);
  if (txt != null) el.textContent = txt;
  return el;
};
const text = (id, s) => {
  if ($(id).textContent !== s) $(id).textContent = s;
};
const layers = [
  ['all', 'Map', 'world'],
  ['village', 'Village', 'market'],
  ['fish', 'Fishing', 'pier'],
  ['homes', 'Homes', 'plot'],
  ['quarry', 'Quarry', 'vein'],
  ['forage', 'Forage', 'leaf'],
  ['pins', 'My pins', 'mark'],
];
const bearing = (pos) =>
  `${Math.abs(Math.round(pos.x))} ${pos.x < 0 ? 'W' : 'E'}  ·  ${Math.abs(Math.round(pos.z))} ${pos.z < 0 ? 'N' : 'S'}`;

export function atlas(book, world, index, notes, hearth, market, open, street) {
  const map = $('atlas'),
    sheet = $('map-view'),
    finder = $('finder'),
    hits = $('hits'),
    panel = $('map-card'),
    field = $('map-mark'),
    layerBar = $('layers');
  const radius = book.region.radius,
    paint = relief(book, world, () => {
      lastPaint = '';
      invalidate();
    });
  const active = () => $('bag').open && !map.hidden;
  let state,
    yaw = 0,
    inkKey,
    helpTimer,
    tab = 'all',
    v,
    entries = [],
    selected,
    preview = [],
    route = [],
    goal,
    stamp,
    frame,
    messageTimer,
    lastMini = -Infinity,
    lastPaint = '',
    groups = [],
    fresh = -1;
  const buttons = new Map();
  const list = () => places(book, index, notes, state).sort((a, b) => a.rank - b.rank);
  function updateIndex() {
    entries = list();
    if (selected && selected.s.kind !== 'draft')
      selected = entries.find((x) => x.s.id === selected.s.id);
  }
  function notice(msg) {
    clearTimeout(messageTimer);
    text('map-message', msg);
    $('map-message').hidden = false;
    messageTimer = setTimeout(() => ($('map-message').hidden = true), 2800);
  }
  function invalidate() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (active()) redraw();
      });
  }
  function set(n) {
    v = bounds(n, radius);
    invalidate();
  }
  function recenter() {
    set({ ...v, ...state.me.pos, k: Math.max(v.k, standard()) });
  }
  function standard() {
    return normalScale(v);
  }
  function resize() {
    if (!active()) return;
    const w = sheet.clientWidth,
      h = sheet.clientHeight;
    if (!w || !h || (v?.w === w && v?.h === h)) return;
    v = { ...v, w, h };
    if (!v.k) v.k = standard();
    if (selected) focusOn(selected.s);
    else set(v);
  }
  function place(s) {
    const old = buttons.get(s.id);
    if (old) return old;
    const b = node('button');
    b.className = 'sigil';
    b.type = 'button';
    b.dataset.pin = s.id;
    const i = node('i');
    b.append(i, node('b'));
    buttons.set(s.id, b);
    return b;
  }
  function drawPins(c) {
    const sorted = entries.filter(
      (e) =>
        e.s.id === selected?.s.id ||
        e.s.id === goal?.id ||
        (tab === 'all' ? e.tab !== 'forage' && e.icon !== 'start' : e.tab === tab),
    );
    if (tab === 'all' && v.k < 15) {
      for (let i = sorted.length - 1; i >= 0; i--) {
        const e = sorted[i];
        if (e.tab === 'homes' && e.rank > 1 && selected !== e && e.s.id !== goal?.id)
          sorted.splice(i, 1);
      }
      sorted.push({
        s: { id: 'district', x: 29, z: 2.5 },
        tab: 'district',
        type: 'Zoom to homes',
        icon: 'plot',
        name: 'Workshop Row',
        rank: 7,
      });
    }
    if (selected?.s.kind === 'draft') sorted.unshift(selected);
    const priority = (d) => (d === selected ? -2 : d.s.id === goal?.id ? -1 : d.rank);
    sorted.sort((a, b) => priority(a) - priority(b));
    groups = layout(sorted, v);
    const used = new Set();
    for (const [n, g] of groups.entries()) {
      const { members, x, y } = g,
        d = members[0],
        s = d.s,
        button = place(s),
        size = members.length;
      used.add(button);
      button.dataset.group = String(n);
      button.style.left = x + 'px';
      button.style.top = y + 'px';
      button.style.setProperty('--stamp', paints[d.icon]);
      button.classList.toggle(
        'vignette',
        size === 1 &&
          ['market', 'stove', 'mill', 'well', 'fire'].includes(d.icon) &&
          v.k > 8 &&
          d !== selected &&
          s.id !== goal?.id,
      );
      if (button.dataset.type !== d.icon) {
        button.dataset.type = d.icon;
        button.firstElementChild.replaceChildren(icon(d.icon));
      }
      const groupName = members
        .map((a) => a.name)
        .slice(0, 3)
        .join(', ');
      button.title = size > 1 ? `Zoom · ${groupName}` : d.name;
      button.setAttribute(
        'aria-label',
        size > 1 ? `Zoom to ${size} sites: ${groupName}` : `${d.name} · ${status(d, state)}`,
      );
      button.setAttribute('aria-pressed', String(d === selected));
      button.classList.toggle('tracked', s.id === goal?.id);
      button.classList.toggle('faded', d.tab === 'forage' && forageState(s, state) !== 'Ripe');
      button.lastElementChild.hidden = size === 1;
      button.lastElementChild.textContent = String(size);
      if (!button.isConnected) $('sigils').append(button);
    }
    for (const el of [...$('sigils').children]) if (!used.has(el)) el.remove();
    captions(c, v, groups, state.me.pos);
  }
  function overlayNow() {
    const path = selected ? preview : route,
      spot = selected?.s ?? goal;
    const signature = [
      v.x,
      v.z,
      v.w,
      v.h,
      v.k,
      state.me.pos.x,
      state.me.pos.z,
      yaw,
      spot?.id,
      spot?.x,
      spot?.z,
      ...path.map((p) => [p.x, p.z]),
      ...state.others.map((p) => [p.number, p.name, p.pos.x, p.pos.z]),
    ].join('|');
    if (inkKey !== signature) {
      inkKey = signature;
      overlay($('ink'), v, state, yaw, path, spot);
    }
    const b = $('locate-goal');
    b.hidden = !goal;
    if (goal) {
      const caption = labelFor(book, goal);
      if (b.lastElementChild.textContent !== caption) b.lastElementChild.textContent = caption;
      b.title = `Show route · ${caption}`;
      b.setAttribute('aria-label', b.title);
    }
    if (selected) {
      text('spot-type', status(selected, state));
      const dist = length(preview);
      text(
        'spot-distance',
        `${preview.length ? (dist < 0.1 ? 'In reach' : Math.ceil(dist) + ' m walk') : 'No walking route'}   /   Map: ${bearing(selected.s)}`,
      );
    }
  }
  function redraw() {
    if (!state || !v?.k) return;
    const c = paint($('terrain'), v, state);
    drawPins(c);
    const step = [1, 2, 5, 10, 20, 50, 100].filter((x) => x * v.k <= 100).at(-1) || 1;
    $('map-scale').firstElementChild.style.width = step * v.k + 'px';
    $('map-scale').lastElementChild.textContent = step + ' m';
    $('map-minus').disabled = v.k <= fitScale(v, radius) + 0.001;
    $('map-plus').disabled = v.k >= 38;
    overlayNow();
  }
  function blur() {
    finder.blur();
    field.blur();
    hits.hidden = true;
  }
  function dismiss() {
    selected = null;
    panel.hidden = true;
    map.classList.remove('inspect');
    invalidate();
  }
  function focusOn(s) {
    const short = v.h < 510,
      narrow = v.w < 700 && !short;
    const sx = narrow ? v.w * 0.45 : Math.min(v.w - 98, v.w * 0.62),
      sy = narrow ? v.h * 0.41 : Math.max(96, v.h * 0.47);
    const k = Math.max(v.k, Math.min(14, standard() * 1.15));
    set({ ...v, x: s.x + (v.w / 2 - sx) / k, z: s.z + (v.h / 2 - sy) / k, k });
  }
  function showCard(d, center = true) {
    if (!d) return;
    blur();
    finder.value = '';
    selected = d;
    panel.hidden = false;
    map.classList.add('inspect');
    panel.scrollTop = 0;
    const s = d.s,
      mine = s.kind === 'mark',
      draft = s.kind === 'draft';
    field.hidden = !(draft || mine);
    field.value = mine ? s.name : '';
    $('spot-name').hidden = !field.hidden;
    text('spot-name', d.name);
    text('spot-note', d.detail);
    $('save-spot').hidden = field.hidden;
    text('save-spot', mine ? 'Rename' : 'Save only');
    $('remove-spot').hidden = !mine;
    preview = course(world, book, state.me.pos, s);
    const following = goal && goal.id === s.id;
    text('track-spot', following ? 'Stop tracking' : draft ? 'Save & go' : 'Navigate');
    $('track-spot').disabled = !following && !preview.length;
    if (following && market.tracked())
      text('spot-note', `${book.items[market.tracked()].name} · ${market.route().step}`);
    if (center) focusOn(s);
    else invalidate();
    overlayNow();
  }
  function marker(button) {
    const group = groups[Number(button.dataset.group)];
    if (!group) return;
    if (group.members[0].tab === 'district') {
      setTab('homes');
      return;
    }
    if (group.members.length === 1) {
      showCard(group.members[0]);
      return;
    }
    if (v.k >= 37) {
      results(group.members);
      return;
    }
    dismiss();
    const center = group.members.reduce(
      (p, d) => ({ x: p.x + d.s.x / group.members.length, z: p.z + d.s.z / group.members.length }),
      { x: 0, z: 0 },
    );
    set({ ...v, ...center, k: Math.min(38, Math.max(8, v.k * 2.1)) });
  }
  function land(pixel) {
    if (selected) {
      dismiss();
      return;
    }
    const raw = unproject(v, pixel);
    if (Math.hypot(raw.x, raw.z) > radius) return notice('Outside Windmill Vale');
    if (notes.marks().length >= pinLimit)
      return notice(`All ${pinLimit} pins in use · remove a pin first`);
    const lot = entries.find(
      (e) => e.tab === 'homes' && Math.max(Math.abs(e.s.x - raw.x), Math.abs(e.s.z - raw.z)) < 2.8,
    );
    if (tab === 'all' && lot) {
      showCard(lot);
      return;
    }
    const safe = world.recover(raw),
      adjusted = distance(raw, safe) > 0.01;
    const s = { ...safe, name: 'New pin', id: 'draft', kind: 'draft', reach: 1.1 };
    showCard({
      s,
      name: s.name,
      type: 'New personal pin',
      tab: 'pins',
      icon: 'mark',
      detail: adjusted ? 'Moved to the nearest walkable ground.' : 'Only visible in this browser.',
    });
  }
  function commit(go) {
    const s = selected?.s;
    if (!s) return;
    let target = s;
    if (s.kind === 'draft') {
      target = notes.add(s, field.value);
      if (!target) return notice('Remove a pin to make room.');
    } else if (!go) notes.rename(s.id, field.value);
    updateIndex();
    if (go) {
      const removing = target.id === goal?.id;
      dismiss();
      hearth.go(removing ? null : target.id);
      return;
    }
    dismiss();
    notice(notes.persistent() ? 'Pin saved on this browser' : 'Storage unavailable · session only');
  }
  $('save-spot').onclick = () => commit(false);
  $('track-spot').onclick = () => commit(true);
  $('remove-spot').onclick = () => {
    const s = selected?.s;
    if (!s) return;
    notes.remove(s.id);
    if (goal?.id === s.id) {
      goal = null;
      route = [];
    }
    dismiss();
    updateIndex();
    notice('Pin removed');
  };
  $('dismiss-spot').onclick = dismiss;
  $('locate-goal').onclick = () => showCard(entries.find((e) => e.s.id === goal?.id));
  $('row-guide').onclick = () => {
    blur();
    street();
  };
  field.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      commit(false);
    }
  };
  function results(items) {
    hits.replaceChildren();
    hits.hidden = false;
    for (const a of items.slice(0, 16)) {
      const b = node('button');
      b.dataset.result = a.s.id;
      const txt = node('span', a.name);
      txt.append(node('small', status(a, state)));
      b.append(icon(a.icon), txt, node('b', Math.ceil(distance(a.s, state.me.pos)) + ' m'));
      b.onclick = () => showCard(a);
      hits.append(b);
    }
    if (!items.length) hits.append(node('p', 'Nothing found in this valley.'));
    hits.scrollTop = 0;
  }
  function find() {
    const q = finder.value.trim();
    if (!q) {
      hits.hidden = true;
      return;
    }
    dismiss();
    results(search(entries, q, state.me.pos));
  }
  finder.oninput = find;
  finder.onfocus = find;
  finder.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter' && !hits.hidden) {
      e.preventDefault();
      hits.querySelector('button')?.click();
    }
    if (e.key === 'ArrowDown' && !hits.hidden) {
      e.preventDefault();
      hits.querySelector('button')?.focus();
    }
  };
  const zoom = chartInput(sheet, book.region, {
    active,
    view: () => v,
    set,
    land,
    marker,
    blur,
    center: recenter,
  });
  $('map-plus').onclick = () => zoom(1.5);
  $('map-minus').onclick = () => zoom(1 / 1.5);
  $('map-center').onclick = () => {
    blur();
    dismiss();
    recenter();
  };
  $('map-fit').onclick = () => {
    blur();
    dismiss();
    set({ ...v, x: 0, z: 0, k: fitScale(v, radius) });
  };
  function setTab(id, locate = true) {
    tab = id;
    blur();
    finder.value = '';
    dismiss();
    for (const b of layerBar.children)
      b.setAttribute('aria-pressed', String(b.dataset.layer === tab));
    if (!locate) return;
    const center = {
      quarry: [-8, 34.5, 25, 26],
      village: [0, -1, 41, 62],
      homes: [29, 2.5, 49, 28],
      fish: [-20, 5, 32, 32],
    }[id];
    if (center) {
      const [x, z, w, h] = center;
      set({
        ...v,
        x,
        z,
        k: Math.max(id === 'fish' ? 7.5 : 1, Math.min(27, (v.w - 76) / w, (v.h - 119) / h)),
      });
    } else if (id === 'pins') {
      if (!notes.marks().length) notice('Tap open ground to save a pin.');
      else results(entries.filter((d) => d.tab === 'pins'));
    } else if (id === 'forage') {
      set({ ...v, ...state.me.pos, k: Math.max(standard(), Math.min(15, v.w / 34)) });
      notice('Bright leaves are ripe · faded leaves are on cooldown or distant.');
    } else homeView();
  }
  for (const [id, label, symbol] of layers) {
    const b = node('button');
    b.dataset.layer = id;
    b.append(icon(symbol), node('span', label));
    b.title = label;
    b.setAttribute('aria-label', label);
    b.onclick = () => setTab(id);
    layerBar.append(b);
  }
  function homeView() {
    set(framing(v, state.me.pos, radius));
  }
  function show() {
    open('atlas');
    text('heading', 'World map');
    clearTimeout(helpTimer);
    $('map-help').hidden = false;
    helpTimer = setTimeout(() => ($('map-help').hidden = true), 5200);
    $('map-message').hidden = true;
    v = { w: sheet.clientWidth, h: sheet.clientHeight };
    setTab('all', false);
    homeView();
    sheet.focus({ preventScroll: true });
    redraw();
    document.fonts.ready.then(invalidate);
  }
  new ResizeObserver(resize).observe(sheet);
  function update(snapshot) {
    state = snapshot;
    const tag = book.workshop.lots
      .map((l) => {
        const row = state.plots[l.id];
        return [row?.rev, row?.key, !!row?.tiles].join(':');
      })
      .join('/');
    if (stamp !== tag) {
      stamp = tag;
      updateIndex();
      lastPaint = '';
      if (active()) {
        if (selected) showCard(selected, false);
        invalidate();
      }
    }
  }
  function draw(packet, heading, path, next, sky) {
    state = packet;
    yaw = heading;
    route = path;
    goal = next;
    if (active()) {
      text('map-time', `${book.region.zone} zone   ·   ${sky.label}`);
      if (fresh !== Math.floor(state.now / 1000)) {
        fresh = Math.floor(state.now / 1000);
        if (tab === 'forage') invalidate();
      }
      overlayNow();
      return;
    }
    const now = performance.now();
    if (
      now - lastMini < 85 ||
      $('bag').open ||
      packet.gesture?.id === 'duet' ||
      packet.activity?.action === 'fish'
    )
      return;
    const { x, z } = packet.me.pos;
    const key = [
      Math.round(x * 12),
      Math.round(z * 12),
      Math.round(yaw * 70),
      next?.id,
      packet.others
        .map((p) => [p.number, Math.round(p.pos.x * 4), Math.round(p.pos.z * 4)])
        .join('/'),
    ].join(':');
    if (lastPaint === key) return;
    lastPaint = key;
    lastMini = now;
    radar($('mini'), paint, entries, state, yaw, route, goal);
    const deg = ((Math.round((-yaw * 180) / Math.PI) % 360) + 360) % 360;
    $('places').setAttribute(
      'aria-label',
      `Open world map (M) · Heading ${deg}° · ${bearing(packet.me.pos)}`,
    );
  }
  return { show, update, draw };
}
