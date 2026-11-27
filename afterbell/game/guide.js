import { route, gate, emitter, dist } from "./station.js";
export function guide(s) {
  if (s.phase === "boarding" || s.lit >= route.length)
    return { text: "Board the last tram", target: gate, timing: false };
  const b = route[s.lit];
  if (s.note)
    return { text: "Carry the note to " + b.name, target: b, timing: false };
  const d = dist(s.p, emitter);
  const timing =
    s.rings.some((r) => !r.spent && r.r >= d - 1.3 && r.r <= d + 0.5) &&
    s.p.cool < 0.05;
  return {
    text: timing ? "Dash now · catch the note" : "Dash through a gold ring",
    target: emitter,
    timing,
  };
}
