import { project } from './chart.js';
import { compass, people, ribbon } from './relief.js';
const ns = 'http://www.w3.org/2000/svg';
export const paints = {
  vein: '#524584',
  lapidary: '#963c29',
  garden: '#486b30',
  market: '#af542a',
  pier: '#0e647e',
  fire: '#bc4927',
  plot: '#705078',
  mill: '#6e5339',
  keeper: '#8a5044',
  stove: '#21614e',
  well: '#236b99',
  leaf: '#35714d',
  bed: '#714783',
  mark: '#aa375e',
  start: '#1b625a',
};
export function icon(name) {
  const svg = document.createElementNS(ns, 'svg'),
    use = document.createElementNS(ns, 'use');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 24 24');
  use.setAttribute('href', name === 'leaf' ? '#leaf' : `#sg-${name}`);
  svg.append(use);
  return svg;
}
const box = (x, y, w, h) => ({ x, y, w, h });
function overlap(a, b) {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
}
// Keep the cartography underneath the controls and leave important landmarks legible.
export function captions(c, v, groups, me) {
  const { w, h, k } = v;
  const p = project(v, me),
    busy = [
      box(p.x, p.y, 42, 46),
      box(139, 64, 280, 126),
      box(w - 25, h / 2, 71, 238),
      box(w - 100, 43, 225, 90),
      box(w / 2, h - 34, Math.min(560, w), 70),
      ...groups.map((g) => box(g.x, g.y, 43, 43)),
    ];
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  function write(text, x, y, font, offsets, large = false) {
    c.font = font;
    const width = c.measureText(text).width + 10,
      hh = large ? 28 : 18;
    for (const [u, t] of offsets) {
      const a = x + u * (width / 2 + 22),
        b = y + t * 34,
        r = box(a, b, width, hh);
      if (
        a - width / 2 < 7 ||
        a + width / 2 > w - 7 ||
        b < 15 ||
        b > h - 12 ||
        busy.some((d) => overlap(d, r))
      )
        continue;
      busy.push(r);
      c.strokeStyle = large ? '#fff3c9a8' : '#fff5d9e6';
      c.lineWidth = large ? 3.5 : 3;
      c.strokeText(text, a, b);
      c.fillStyle = large ? '#234c40' : '#183b32';
      c.fillText(text, a, b);
      return;
    }
  }
  if (k > 3.4 && k < 21) {
    for (const [name, x, z] of [
      ['Starfall Quarry', -8, 23],
      ['Stillwater', -21, -6.7],
      ['Workshop Row', 30, -8.5],
      ['Mill Hill', 6, -30],
      ['Orchard Lane', 2, 15.5],
    ]) {
      const pt = project(v, { x, z });
      write(
        name,
        pt.x,
        pt.y,
        '620 22px Field',
        [
          [0, 0],
          [0, -1],
          [0, 1],
        ],
        true,
      );
    }
  }
  if (k >= 6)
    for (const { x, y, members } of groups) {
      const d = members[0];
      if (
        (['bed', 'well', 'fire', 'mill'].includes(d.icon) && k < 13) ||
        (d.tab === 'forage' && k < 13) ||
        (d.tab === 'homes' && k < 8)
      )
        continue;
      const label =
        d.tab === 'district'
          ? null
          : members.length > 1
            ? members.every((m) => ['keeper', 'bed'].includes(m.icon))
              ? 'The Amber Finch'
              : null
            : d.name;
      if (!label || label.length > 23) continue;
      write(label, x, y, '880 15px Trail', [
        [0, 1],
        [0, -1],
        [-1, 0],
        [1, 0],
      ]);
    }
  c.restore();
}
function beacon(c, v, s, mini) {
  if (!s) return;
  let { x, y } = project(v, s);
  const cx = v.w / 2,
    cy = v.h / 2,
    dist = Math.hypot(x - cx, y - cy);
  if (mini && dist > cx - 8) {
    const limit = (cx - 8) / dist;
    x = cx + (x - cx) * limit;
    y = cy + (y - cy) * limit;
  }
  c.save();
  c.translate(x, y);
  c.rotate(Math.PI / 4);
  const d = mini ? 4.4 : 7;
  c.fillStyle = '#ffd24d';
  c.strokeStyle = '#62391c';
  c.lineWidth = mini ? 1.8 : 2.7;
  c.fillRect(-d, -d, d * 2, d * 2);
  c.strokeRect(-d, -d, d * 2, d * 2);
  c.restore();
}
export function overlay(canvas, v, state, yaw, path, spot) {
  const ratio = Math.min(1.55, Math.max(1, devicePixelRatio), 2250 / Math.max(v.w, v.h));
  const w = Math.round(v.w * ratio),
    h = Math.round(v.h * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.setTransform(w / v.w, 0, 0, h / v.h, 0, 0);
  c.clearRect(0, 0, v.w, v.h);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  ribbon(c, v, path);
  beacon(c, v, spot, false);
  people(c, v, state);
  compass(c, v, state.me.pos, yaw);
}
// Small symbols are drawn in the compass rather than spawning a second WebGL view.
export function radar(canvas, relief, entries, state, yaw, path, target) {
  const side = 150,
    v = { ...state.me.pos, w: side, h: side, k: 3.65 };
  const c = relief(canvas, v, state, true);
  const occupied = [];
  for (const e of entries) {
    if (e.tab === 'forage' || e.s.kind === 'start' || e.s.kind === 'mill') continue;
    const p = project(v, e.s);
    if (
      Math.hypot(p.x - 75, p.y - 75) > 70 ||
      occupied.some((o) => Math.hypot(p.x - o.x, p.y - o.y) < 11)
    )
      continue;
    occupied.push(p);
    c.beginPath();
    c.arc(p.x, p.y, 6.4, 0, Math.PI * 2);
    c.fillStyle = paints[e.icon];
    c.fill();
    c.strokeStyle = '#ffefbf';
    c.lineWidth = 1.6;
    c.stroke();
    c.save();
    c.translate(p.x - 4.7, p.y - 4.7);
    c.scale(0.392, 0.392);
    c.strokeStyle = '#fffbe2';
    c.lineWidth = 3.1;
    const d = document.querySelector(`#sg-${e.icon} path`);
    if (d) c.stroke(new Path2D(d.getAttribute('d')));
    c.restore();
  }
  ribbon(c, v, path, true);
  people(c, v, state, true);
  beacon(c, v, target, true);
  compass(c, v, state.me.pos, yaw, true);
}
