import { castingSpot } from './pond.js';
import { buildings } from '../content/hearth.js';
export function roomAt(p, rooms = buildings) {
  return rooms.find((b) => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2);
}
export function blocked(x, z, book) {
  for (const b of book.buildings) {
    const dx = Math.abs(x - b.x),
      dz = z - b.z;
    if (dx > b.w / 2 + 0.36 || Math.abs(dz) > b.d / 2 + 0.36) continue;
    if (
      dx > b.w / 2 - 0.36 ||
      dz < -b.d / 2 + 0.36 ||
      (dz > b.d / 2 - 0.36 && dx > b.door / 2 - 0.34)
    )
      return true;
  }
  return book.stations.some((s) =>
    s.kind === 'pier'
      ? false
      : s.r
        ? Math.hypot(s.x - x, s.z - z) < s.r + 0.25
        : Math.abs(s.x - x) < s.w / 2 + 0.23 && Math.abs(s.z - z) < s.d / 2 + 0.23,
  );
}
export function reachable(p, site, rooms = buildings) {
  if (site?.kind === 'pier') return castingSpot(p, site);
  return (
    !!site &&
    Math.hypot(p.x - site.x, p.z - site.z) <= site.reach &&
    roomAt(p, rooms) === roomAt(site, rooms)
  );
}
export function timeOfDay(now, cycle) {
  const t = (((now % cycle) + cycle) % cycle) / cycle,
    minute = Math.floor(t * 1440);
  const phase = t * Math.PI * 2,
    alt = -Math.cos(phase);
  const light = Math.max(0, Math.min(1, (alt + 0.28) / 0.64));
  const dusk = Math.max(0, 1 - Math.abs(alt) / 0.46);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    phase,
    light,
    dusk,
    minute,
    label: `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`,
  };
}
// Protect the door approach when guiding a player to an indoor interaction.
export function approach(p, s) {
  const from = roomAt(p),
    to = roomAt(s);
  if (from === to) return s;
  const b = from || to,
    front = b.z + b.d / 2;
  if (Math.abs(p.x - b.x) < b.door / 2 - 0.45 && p.z >= front - 1.6)
    return { x: b.x, z: from ? front + 1 : front - 1.4 };
  if (!from && p.z < front - 0.3)
    return { x: b.x + Math.sign(p.x - b.x || 1) * (b.w / 2 + 1.3), z: front + 1.5 };
  return { x: b.x, z: front + (from ? -1 : 1) };
}
