import { SHOP, SHOPS } from "./shop.js";

// Two axes are resolved separately so walking into a counter slides along it.
export function walk(
  pos,
  { side, front, yaw, sprint },
  seconds,
  shop = SHOPS[0],
) {
  const size = Math.max(1, Math.hypot(side, front));
  const step = ((sprint === true ? 5.1 : 3.4) * seconds) / size;
  const dx = (side * Math.cos(yaw) - front * Math.sin(yaw)) * step;
  const dz = (-side * Math.sin(yaw) - front * Math.cos(yaw)) * step;
  const clear = (x, z) =>
    Math.max(Math.abs(x), Math.abs(z)) < SHOP.half - 0.22 &&
    shop.solids.every(
      (s) =>
        Math.abs(x - s.x) > s.w / 2 + 0.22 ||
        Math.abs(z - s.z) > s.d / 2 + 0.22,
    );
  const x = clear(pos.x + dx, pos.z) ? pos.x + dx : pos.x;
  return { x, z: clear(x, pos.z + dz) ? pos.z + dz : pos.z, yaw };
}

// Distance to the first surface of an axis-aligned box, or Infinity on a miss.
function entry(origin, dir, lo, hi) {
  let near = 0,
    far = Infinity;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(dir[k]) < 1e-8) {
      if (origin[k] < lo[k] || origin[k] > hi[k]) return Infinity;
      continue;
    }
    const a = (lo[k] - origin[k]) / dir[k],
      b = (hi[k] - origin[k]) / dir[k];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (far < near) return Infinity;
  }
  return near;
}
const box = (s, y, w, d, h, id = null) => ({
  lo: [s.x - w / 2, y, s.z - d / 2],
  hi: [s.x + w / 2, y + h, s.z + d / 2],
  id,
});
const surfaces = new Map(
  SHOPS.map((shop) => [
    shop,
    [
      ...shop.solids.map((s) => box(s, 0, s.w, s.d, s.h)),
      ...shop.props.map((p) => box(p, p.base, p.w, p.w, p.h, p.id)),
    ],
  ]),
);
export function pick(pos, dir, ears = null, shop = SHOPS[0]) {
  const eye = [pos.x, SHOP.eye, pos.z];
  let closest = Infinity,
    hit = null;
  for (const s of surfaces.get(shop)) {
    // Extend only the peeking product. Nearer stock still blocks the shot.
    const hi =
      ears && s.id === ears ? [s.hi[0], s.hi[1] + 0.24, s.hi[2]] : s.hi;
    const t = entry(eye, dir, s.lo, hi);
    if (t < closest) {
      closest = t;
      hit = s.id;
    }
  }
  return hit;
}
