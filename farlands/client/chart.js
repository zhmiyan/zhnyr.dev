import { mill } from '../world/terrain.js';
import { distance } from '../core/harvest.js';
// View coordinates are CSS pixels; device-pixel ratio affects painting only.
export const project = (v, p) => ({
  x: (p.x - v.x) * v.k + v.w / 2,
  y: (p.z - v.z) * v.k + v.h / 2,
});
export const unproject = (v, p) => ({
  x: v.x + (p.x - v.w / 2) / v.k,
  z: v.z + (p.y - v.h / 2) / v.k,
});
export const facing = (yaw) => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const fitScale = (v, r) => Math.min(v.w * 0.89, v.h * 0.74) / (2 * r);
export function bounds(v, r) {
  const k = clamp(v.k, fitScale(v, r), 38);
  return { ...v, k, x: clamp(v.x, -r, r), z: clamp(v.z, -r, r) };
}
export const normalScale = (v) =>
  Math.min(17, Math.max(v.h > v.w ? 7.25 : 5.3, Math.min(v.w / 71, v.h / 73)));
export function framing({ w, h }, pos, radius) {
  const k = normalScale({ w, h }),
    v = { w, h, x: w < 660 ? -7 : 5, z: -2, k };
  const p = project(v, pos);
  const inFrame = p.x > w * 0.16 && p.x < w * 0.8 && p.y > h * 0.26 && p.y < h * 0.74;
  return bounds(inFrame ? v : { ...v, ...pos }, radius);
}
export function zoomAt(v, p, factor, r) {
  const a = unproject(v, p),
    n = bounds({ ...v, k: v.k * factor }, r),
    b = unproject(n, p);
  return bounds({ ...n, x: v.x + a.x - b.x, z: v.z + a.z - b.z }, r);
}
export function chart(book, world) {
  return new Map(
    [
      ...world.sites,
      ...book.workshop.lots,
      ...book.stations,
      { ...mill, id: 'mill', kind: 'mill', name: 'Windmill', reach: 4 },
      { ...book.region.spawn, id: 'trailhead', kind: 'start', name: 'Trailhead', reach: 1.1 },
    ].map((s) => [s.id, s]),
  );
}
export function forageState(s, state) {
  // Protocol 8 shares plant timers strictly inside the 68 m visibility radius.
  if (distance(s, state.me.pos) >= 68) return 'Out of range';
  const left = (state.delays[s.id] ?? 0) - state.now;
  return left > 0 ? `${Math.ceil(left / 1000)}s` : 'Ripe';
}
export const pinLimit = 12;
export function notebook(index, r, storage) {
  const key = 'farlands:vale:wayfinder:1',
    pins = new Map();
  let active,
    stored = true;
  const valid = (p) =>
    p && Number.isFinite(p.x) && Number.isFinite(p.z) && Math.hypot(p.x, p.z) <= r;
  const get = (id) => pins.get(id) ?? index.get(id);
  const label = (s) =>
    [
      ...String(s ?? '')
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .trim(),
    ]
      .slice(0, 24)
      .join('');
  function insert(id, p, name) {
    const m = {
      id,
      x: p.x,
      z: p.z,
      name: label(name) || `Pin ${id.slice(4)}`,
      kind: 'mark',
      reach: 1.1,
    };
    pins.set(id, m);
    return m;
  }
  try {
    storage ??= globalThis.localStorage;
    const record = JSON.parse(storage.getItem(key) || '{}');
    if (Array.isArray(record?.marks))
      for (const m of record.marks.slice(0, pinLimit)) {
        if (
          valid(m) &&
          typeof m.id === 'string' &&
          /^pin:(?:[1-9]|1[0-2])$/.test(m.id) &&
          typeof m.name === 'string'
        )
          insert(m.id, m, m.name);
      }
    active = get(record?.active)?.id;
  } catch (err) {
    stored = err instanceof SyntaxError;
  }
  function save() {
    try {
      storage.setItem(key, JSON.stringify({ active, marks: [...pins.values()] }));
      stored = true;
    } catch {
      stored = false;
    }
  }
  return {
    get,
    current: () => get(active),
    marks: () => [...pins.values()],
    persistent: () => stored,
    follow(id) {
      active = get(id)?.id;
      save();
      return get(active);
    },
    add(p, name) {
      if (!valid(p) || pins.size >= pinLimit) return null;
      let n = 1;
      while (pins.has(`pin:${n}`)) n++;
      const m = insert(`pin:${n}`, p, name);
      save();
      return m;
    },
    remove(id) {
      if (!pins.delete(id)) return false;
      if (active === id) active = undefined;
      save();
      return true;
    },
    rename(id, name) {
      if (!pins.has(id) || !label(name)) return;
      const m = pins.get(id);
      m.name = label(name);
      save();
      return m;
    },
  };
}
