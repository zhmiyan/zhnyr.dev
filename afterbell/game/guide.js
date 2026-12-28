import { exposed, guardian } from "./duel.js";
import { species } from "./bestiary.js";
import { stationFor, gate, dist } from "./station.js";
export function guide(s) {
  const level = stationFor(s.line);
  if (s.p.hp === 0)
    return {
      text: "Down · a teammate can revive you",
      target: s.p,
      timing: false,
    };
  const down = s.peers?.find((a) => a.p.hp === 0);
  if (down)
    return {
      text: "Stand by keeper " + down.slot + " to revive",
      target: down.p,
      timing: false,
    };
  if (s.phase === "boarding" || s.lit >= level.route.length)
    return { text: "Board the last tram", target: gate, timing: false };
  if (exposed(s)) {
    const target = guardian(s);
    return {
      text: "Swing at " + species[target.kind].name,
      target,
      timing: false,
      attack: true,
    };
  }
  const b = level.route[s.lit];
  if (s.note)
    return { text: "Carry the note to " + b.name, target: b, timing: false };
  let best = Infinity,
    target = level.sources[s.beat % level.sources.length] ?? level.sources[0],
    timing = false;
  for (const r of s.rings) {
    if (r.spent) continue;
    const src = r.x === undefined ? level.sources[0] : r;
    const gap = dist(s.p, src) - r.r;
    if (gap >= -0.5 && gap < best) {
      best = gap;
      target = src;
      timing = gap <= 1.3 && s.p.cool < 0.05;
    }
  }
  return {
    text: timing ? "Dash now · catch the note" : "Dash through a gold ring",
    target,
    timing,
  };
}
