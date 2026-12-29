import { pond, piers } from '../content/stillwater.js';
export const shore = (x, z) => Math.hypot(x - pond.x, z - pond.z) - pond.r;
export function onDeck(x, z, site) {
  if (!site) return piers.some((s) => onDeck(x, z, s));
  const along = (x - site.x) * site.dx + (z - site.z) * site.dz;
  const across = (x - site.x) * site.dz - (z - site.z) * site.dx;
  return along >= -3.48 && along <= 1.25 && Math.abs(across) <= 1.32;
}
export const castingSpot = (p, s) =>
  s?.kind === 'pier' && onDeck(p.x, p.z, s) && Math.hypot(p.x - s.x, p.z - s.z) <= s.reach;
export const flooded = (x, z) => shore(x, z) < 0.31 && !onDeck(x, z);
export function bank(x, z, natural) {
  const d = shore(x, z);
  if (d > 3.2) return natural;
  if (onDeck(x, z)) return pond.water + 0.33;
  const u = Math.min(1, Math.max(0, (d - 0.81) / 2.39));
  const edge = pond.water + 0.19;
  return edge + (natural - edge) * u * u * (3 - 2 * u);
}
// The terrain beneath the boards is lower than walk height. A feathered bed hides chunk seams.
export function ground(x, z, h = 0) {
  const d = shore(x, z);
  if (d > 0.75) return h;
  return pond.water + Math.max(-0.88, Math.min(0.18, d * 0.38));
}
