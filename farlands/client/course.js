import { distance } from '../core/harvest.js';
import { roomAt, reachable } from '../world/village.js';
import { room } from '../world/cottage.js';

// This path is advice only. Never supply a position, a tick or an input to the simulation.
export function arrived(book, p, s) {
  if (s.kind === 'plot')
    return distance(p, s) <= s.reach && Math.abs(p.x - s.x) < 2.25 && (p.z - s.z) * s.face >= 3;
  if (s.actions) return reachable(p, s, book.buildings);
  if (book.plants[s.kind])
    return (
      !roomAt(p, book.buildings) &&
      !book.workshop.lots.some((l) => room(l, p)) &&
      distance(p, s) <= book.region.reach
    );
  return distance(p, s) <= s.reach;
}
export const length = (path) => path.reduce((n, b, i) => n + (i ? distance(path[i - 1], b) : 0), 0);
// Check segments, not just grid vertices: a diagonal can cross the corner of a door.
function clear(world, a, b, margin = 0) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz),
    n = Math.ceil(d / 0.09);
  const xoff = (margin * dz) / (d || 1),
    zoff = (-margin * dx) / (d || 1);
  for (let i = 1; i <= n; i++) {
    const x = a.x + (dx * i) / n,
      z = a.z + (dz * i) / n;
    if (!world.canStand(x, z)) return false;
    if (
      margin &&
      i > 1 &&
      i < n &&
      (!world.canStand(x + xoff, z + zoff) || !world.canStand(x - xoff, z - zoff))
    )
      return false;
  }
  return true;
}
function push(heap, p) {
  let i = heap.length;
  while (i) {
    const j = (i - 1) >> 1;
    if (heap[j].f <= p.f) break;
    heap[i] = heap[j];
    i = j;
  }
  heap[i] = p;
}
function pop(heap) {
  const top = heap[0],
    last = heap.pop();
  if (heap.length) {
    let i = 0;
    while (2 * i + 1 < heap.length) {
      let j = 2 * i + 1;
      if (heap[j + 1]?.f < heap[j].f) j++;
      if (heap[j].f >= last.f) break;
      heap[i] = heap[j];
      i = j;
    }
    heap[i] = last;
  }
  return top;
}
function smooth(w, last) {
  const pts = [];
  for (let p = last; p; p = p.prev) pts.push({ x: p.x, z: p.z });
  pts.reverse();
  const way = [pts[0]];
  let a = 0;
  while (a < pts.length - 1) {
    let b = a + 1;
    // Double the clear span instead of rescanning every prefix of a long straight walk.
    while (b + 1 < pts.length) {
      let j = Math.min(pts.length - 1, a + 2 * (b - a));
      if (clear(w, pts[a], pts[j], 0.072)) {
        b = j;
        continue;
      }
      for (let n = 0; n < 2 && j > b + 1; n++) {
        const mid = (b + j) >> 1;
        if (clear(w, pts[a], pts[mid], 0.072)) b = mid;
        else j = mid;
      }
      break;
    }
    way.push(pts[b]);
    a = b;
  }
  return way;
}
export function course(world, book, from, s) {
  if (!s || !world.canStand(from.x, from.z) || (s.kind === 'mark' && !world.canStand(s.x, s.z)))
    return [];
  if (arrived(book, from, s)) return [from];
  const end = s.kind === 'plot' ? { x: s.x, z: s.z + s.face * 3.65 } : s;
  if (arrived(book, end, s) && world.canStand(end.x, end.z) && clear(world, from, end, 0.072))
    return [from, end];
  const heap = [],
    seen = new Map(),
    admit = (prev, x, z, g) => {
      const key = Math.round(x * 2) * 4096 + Math.round(z * 2);
      if (seen.get(key)?.g <= g || !world.canStand(x, z)) return;
      if (prev && !clear(world, prev, { x, z })) return;
      const node = { x, z, key, prev, g, f: g + 1.18 * Math.hypot(end.x - x, end.z - z) };
      seen.set(key, node);
      push(heap, node);
    };
  // Seed with reachable neighbors rather than snapping through a wall to the nearest cell.
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const x = (Math.round(2 * from.x) + i) / 2,
        z = (Math.round(2 * from.z) + j) / 2;
      admit(from, x, z, Math.hypot(x - from.x, z - from.z));
    }
  for (let work = 0; heap.length && work < 14000; work++) {
    const n = pop(heap);
    if (seen.get(n.key) !== n) continue;
    if (arrived(book, n, s)) return smooth(world, n);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        if (i || j) admit(n, n.x + 0.5 * i, n.z + 0.5 * j, n.g + (i && j ? Math.SQRT1_2 : 0.5));
  }
  return [];
}
// Keep a short look-ahead on the old path. Replan when it is cut, missed or the street changes.
export function guide(world, book) {
  let key,
    plan = [],
    origin;
  return (from, target, plots) => {
    if (!target) {
      key = null;
      return [];
    }
    const tag = [
      target.id,
      target.x,
      target.z,
      ...book.workshop.lots.map((l) => {
        const r = plots[l.id];
        return r ? `${r.rev}.${+!!r.tiles}.${+!!r.mine}.${+!!r.key}` : '';
      }),
    ].join('|');
    if (tag === key && origin && distance(from, origin) < 0.08) return plan;
    if (tag === key && plan.length > 1 && distance(from, origin) < 3) {
      if (arrived(book, from, target)) {
        origin = from;
        return (plan = [from]);
      }
      let i = 1;
      while (
        i + 1 < plan.length &&
        distance(from, plan[i]) < 1.65 &&
        clear(world, from, plan[i + 1], 0.05)
      )
        i++;
      if (clear(world, from, plan[i])) {
        origin = from;
        return (plan = [from, ...plan.slice(i)]);
      }
    }
    origin = from;
    key = tag;
    return (plan = course(world, book, from, target));
  };
}
