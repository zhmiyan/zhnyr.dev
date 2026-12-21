import { tideglass } from "../content/tideglass.js";
export const SPEED = 5.8,
  RADIUS = 0.38,
  REACH = 2.0;
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const finite3 = (v) =>
  Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
export function validate(d) {
  const bad = (m) => {
    throw Error("District: " + m);
  };
  if (
    !d.id ||
    !d.title ||
    !finite3(d.bounds?.[0]) ||
    !finite3(d.bounds?.[1]) ||
    d.bounds[0].some((n, i) => n >= d.bounds[1][i])
  )
    bad("invalid bounds");
  const inside = (p) =>
    finite3(p) && p.every((v, i) => v >= d.bounds[0][i] && v <= d.bounds[1][i]);
  if (!inside(d.dock) || !d.requests.length || !d.lenses.length)
    bad("empty district");
  const ids = new Set(),
    done = new Set();
  for (const item of [...d.solids, ...d.pockets, ...d.requests]) {
    if (!item.id || ids.has(item.id) || !inside(item.at))
      bad("duplicate or invalid landmark");
    ids.add(item.id);
  }
  for (const s of d.solids)
    if (!finite3(s.size) || s.size.some((n) => n <= 0)) bad("solid dimensions");
  for (const p of d.pockets)
    if (!Number.isFinite(p.r) || p.r <= 0) bad("air pocket radius");
  for (let i = 0; i < d.lenses.length; i++) {
    const l = d.lenses[i];
    if (
      l.level !== i + 1 ||
      !(l.reach > 0) ||
      !Number.isInteger(l.cost) ||
      l.cost < 0
    )
      bad("lens definition");
  }
  for (const q of d.requests) {
    if (
      (q.after && !done.has(q.after)) ||
      !d.lenses[q.lens - 1] ||
      !Number.isInteger(q.reward) ||
      q.reward < 0 ||
      !clear(d, q.at)
    )
      bad("invalid request " + q.id);
    done.add(q.id);
  }
  return d;
}
export function clear(d, p, r = RADIUS) {
  return d.solids.every((s) =>
    s.at.some((v, i) => Math.abs(p[i] - v) >= s.size[i] / 2 + r),
  );
}
// Segment against authored boxes, shared by pickup validation and marker visibility.
export function lineOpen(d, a, b, margin = 0) {
  return !d.solids.some((box) => {
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 3; i++) {
      const v = b[i] - a[i],
        min = box.at[i] - box.size[i] / 2 - margin,
        max = box.at[i] + box.size[i] / 2 + margin;
      if (Math.abs(v) < 1e-8) {
        if (a[i] < min || a[i] > max) return false;
      } else {
        const u = (min - a[i]) / v,
          w = (max - a[i]) / v;
        lo = Math.max(lo, Math.min(u, w));
        hi = Math.min(hi, Math.max(u, w));
        if (lo > hi) return false;
      }
    }
    return hi > 0 && lo < 1;
  });
}
export const district = validate(tideglass);
export function swim(d, p, { f, s, v, yaw }, seconds) {
  const len = Math.max(1, Math.hypot(f, s, v));
  const k = (SPEED * Math.min(0.08, Math.max(0, seconds))) / len,
    c = Math.cos(yaw),
    n = Math.sin(yaw);
  const delta = [(s * c - f * n) * k, v * k, (-f * c - s * n) * k];
  const out = [...p];
  for (const i of [0, 1, 2]) {
    const next = out.slice();
    next[i] = Math.max(
      d.bounds[0][i],
      Math.min(d.bounds[1][i], out[i] + delta[i]),
    );
    if (clear(d, next)) out[i] = next[i];
  }
  return out;
}
export function airSource(d, p) {
  if (p[1] >= -1.55) return "Open water";
  return d.pockets.find((a) => dist(a.at, p) < a.r)?.name || null;
}
export const atDock = (d, p) => dist(p, d.dock) <= d.dockRadius;
export const idle = () => ({ f: 0, s: 0, v: 0, yaw: 0 });
