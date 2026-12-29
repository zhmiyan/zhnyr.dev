import { dist } from "./station.js";
import { award } from "./score.js";
export const glowTime = 4,
  lampRadius = 1.04,
  lightFares = 2,
  lightShield = 3;
// Occupancy is sampled for both lamps together. No host ownership or client timestamps.
export function linkLights(s, lights, live) {
  const l = s.lamps;
  if (!l || l.lit || s.phase !== "play") return;
  if (l.first !== null && s.clock > l.until + 1e-9) {
    l.first = null;
    l.until = 0;
  }
  for (let index = 0; index < lights.length; index++) {
    const at = lights[index];
    if (!live.some((a) => a.p.hp > 0 && dist(a.p, at) <= lampRadius)) continue;
    if (l.first === null || l.first === index) {
      if (l.first === null) s.events.push("kindle");
      l.first = index;
      l.until = s.clock + glowTime;
      continue;
    }
    l.lit = true;
    l.at = s.clock;
    l.points = award(s, 400, false);
    s.fares += lightFares;
    for (const { p } of live) p.guard = Math.max(p.guard, lightShield);
    s.events.push("bloom");
    return;
  }
}
