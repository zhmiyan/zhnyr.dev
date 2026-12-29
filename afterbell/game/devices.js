import { dist } from "./station.js";
import { hit } from "./combat.js";
// Devices live on the casting keeper. A fresh shift or a departing seat takes its gadget with it.
export function deploy(s, p, allies, skill) {
  p.device = {
    kind: skill.kind,
    x: p.x,
    z: p.z,
    radius: skill.radius,
    until: s.clock + skill.duration,
    next: s.clock,
  };
}
function nearest(origin, list, eligible) {
  let target,
    range = origin.radius;
  for (const item of list) {
    if (!eligible(item)) continue;
    const d = dist(item, origin);
    if (d <= range && (!target || d < range)) {
      target = item;
      range = d;
    }
  }
  return target;
}
export function devices(s, actors) {
  let shot = false;
  for (const { p } of actors) {
    const d = p.device;
    if (!d) continue;
    if (!p.hp || s.phase !== "play" || s.clock + 1e-9 >= d.until) {
      delete p.device;
      continue;
    }
    if (d.kind !== "sentry" || s.clock + 1e-9 < d.next) continue;
    const e = nearest(d, s.enemies, (e) => e.hp > 0 && !e.masked);
    if (!e) continue;
    d.next = s.clock + 1;
    d.trace = { x: e.x, z: e.z, at: s.clock };
    hit(s, e, p);
    shot = true;
  }
  if (shot) s.enemies = s.enemies.filter((e) => e.hp > 0);
}
// Only a drifting, ordinary moth may choose a decoy. Its attack still hurts real keepers in range.
export function lure(e, players) {
  if (e.boss) return null;
  let closest = null,
    range = Infinity;
  for (const p of players) {
    const d = p.device;
    if (!p.hp || d?.kind !== "double") continue;
    const gap = dist(d, e);
    if (gap <= d.radius && gap < range) {
      closest = d;
      range = gap;
    }
  }
  return closest;
}
