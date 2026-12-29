import { stride, maxPacket, distance, reach } from '../core/stride.js';
import { waiting } from '../core/scouts.js';
import { fields, homeFlag, border } from '../content/scouts.js';

// One viewport transform for 3D projection, tap-to-walk, marker placement and illustrated mode.
export const incline = 0.94;
export function cameraBox(width, height, point, wide) {
  const tilt = Math.sin(incline);
  const scale = wide
    ? Math.min(
        (width - 16) / (border.x * 2 + 1),
        Math.max(128, height - (height < 500 ? 123 : 193)) / ((border.z * 2 + 1) * tilt),
      )
    : Math.min(width / 9.1, height / 9.4, 98);
  const cx = width / 2 - (wide ? 0 : point.x) * scale,
    cy = height * (wide ? 0.49 : 0.5) - (wide ? 0 : point.z) * tilt * scale;
  return {
    scale,
    cx,
    cy,
    project: (p) => ({ left: cx + p.x * scale, top: cy + p.z * tilt * scale }),
    invert: (x, y) => ({ x: (x - cx) / scale, z: (y - cy) / (tilt * scale) }),
  };
}
// Keep the input journal until the server acknowledges it. Neither inventory nor
// whistle results are predicted. A final partial packet is flushed before an action.
export function predictor(w, seat, send, advance = stride, type = 'pace') {
  const initial = w.players[seat],
    point = { x: initial.x, z: initial.z };
  let seq = initial.seq,
    ack = seq,
    queued = [],
    steps = [],
    used = 0;
  function input(x, z, ms) {
    const dt = Math.min(ms, maxPacket - used);
    if (!Number.isFinite(dt) || dt <= 0 || (!x && !z) || steps.length === 12 || queued.length >= 30)
      return;
    const frame = [x, z, dt];
    steps.push(frame);
    used += dt;
    advance(w.place, point, ...frame);
  }
  function flush() {
    if (!steps.length) return;
    const packet = { type, id: w.id, seq: ++seq, steps };
    queued.push(packet);
    steps = [];
    used = 0;
    send(packet);
  }
  function accept(board, i) {
    const a = board?.players[i];
    if (!a || board.id !== w.id || a.seq < ack) return;
    ack = a.seq;
    seq = Math.max(ack, seq);
    queued = queued.filter((q) => q.seq > ack);
    point.x = a.x;
    point.z = a.z;
    for (const q of queued) for (const step of q.steps) advance(w.place, point, ...step);
    for (const step of steps) advance(w.place, point, ...step);
  }
  return { id: w.id, point, input, flush, accept };
}
export function objective(w, seat, here) {
  const p = w.players[seat],
    wild = fields[w.place].babies
      .map((b, slot) => ({ ...b, slot }))
      .filter((b) => waiting(w, b.slot));
  const nearest = wild.sort((a, b) => distance(here, a) - distance(here, b))[0];
  const back = { ...homeFlag, name: 'Gold flag', slot: -1 };
  if (p.trail.length && distance(here, back) <= reach) return back;
  if (nearest && distance(here, nearest) <= reach) return nearest;
  return p.trail.length ? back : nearest;
}
