import { border, fields } from '../content/scouts.js';
import { check } from './rules.js';
const speed = 5,
  radius = 0.27;
export const maxPacket = 200,
  reach = 1.46;
export const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const clear = (a, x, z) => a.every(([u, v, r]) => Math.hypot(x - u, z - v) >= r + radius);
export function canStand(place, x, z) {
  const f = fields[place];
  return (
    Math.abs(x) <= border.x &&
    Math.abs(z) <= border.z &&
    clear(f.pools, x, z) &&
    clear(f.islands, x, z)
  );
}
// The predictor and the server take the same short steps, sliding against either axis.
export function stride(place, p, x, z, ms) {
  const n = Math.max(1, Math.ceil(ms / 18));
  const k = (speed * ms) / (1000 * n * Math.max(1, Math.hypot(x, z)));
  for (let i = 0; i < n; i++) {
    const u = Math.min(border.x, Math.max(-border.x, p.x + x * k));
    const v = Math.min(border.z, Math.max(-border.z, p.z + z * k));
    if (canStand(place, u, p.z)) p.x = u;
    if (canStand(place, p.x, v)) p.z = v;
  }
}
export function pace(w, p, { seq, steps }, now, advance = stride) {
  check(
    seq === p.seq + 1 &&
      Number.isSafeInteger(seq) &&
      Array.isArray(steps) &&
      steps.length > 0 &&
      steps.length <= 12,
    'Check your footing.',
  );
  let total = 0;
  for (const a of steps) {
    check(
      Array.isArray(a) &&
        a.length === 3 &&
        a.every(Number.isFinite) &&
        Math.abs(a[0]) <= 1 &&
        Math.abs(a[1]) <= 1 &&
        a[2] > 0,
    );
    total += a[2];
  }
  check(total <= maxPacket);
  // A small burst budget absorbs jitter. Never bank time spent away from the keyboard.
  let credit = Math.min(320, p.credit + Math.max(0, now - p.clock));
  for (const [x, z, ms] of steps) {
    const dt = Math.min(credit, ms);
    if (dt > 0) advance(w.place, p, x, z, dt);
    credit -= dt;
  }
  p.clock = Math.max(now, p.clock);
  p.credit = credit;
  p.seq = seq;
}
