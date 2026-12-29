import { rings, islands } from '../content/sky.js';
import { countLit, bonds } from './roost.js';
import { distance } from './stride.js';
export const edge = 19,
  catchRadius = 1.07,
  landing = 2.15;
export const cruise = (a) => 7.4 + countLit(a) * 0.53 + bonds(a) * 0.15;
// Flight is above the treetops; unlike walking, only the horizon is solid.
export function glideAir(speed, point, x, z, ms) {
  const d = (speed * ms) / 1000 / Math.max(1, Math.hypot(x, z));
  const clamp = (v) => Math.min(edge, Math.max(-edge, v));
  point.x = clamp(point.x + x * d);
  point.z = clamp(point.z + z * d);
}
export function nearestRing(a, p) {
  return rings.findIndex((r, i) => !a.rings.includes(i) && distance(r, p) <= catchRadius);
}
export function waypoint(a, key) {
  const slot = rings.findIndex((r, i) => r.key === key && !a.rings.includes(i));
  return slot === -1 ? { ...islands[key], slot, key } : { ...rings[slot], slot };
}
