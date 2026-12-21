import { dist } from "./station.js";
import { award } from "./score.js";

// Shared between the solo actor (slot 0) and numbered crew seats. A cat is a detour, not a second note.
export const trustRadius = 1.15,
  tip = 2;
export function meetStray(s, actors, spot) {
  const r = s.rescue;
  if (!r || r.safe) return;
  if (r.lead !== null) {
    if (!actors.some((a) => a.slot === r.lead && a.note)) loseEscort(s, r.lead);
    return;
  }
  if (s.clock < (r.shyUntil ?? 0)) return;
  const escort = actors.find((a) => a.note && dist(a.p, spot) <= trustRadius);
  if (!escort) return;
  r.lead = escort.slot;
  s.events.push("purr");
}
// A partner can ring the bell while the escort keeps the cat safe.
export function settleStray(s) {
  const r = s.rescue;
  if (!r || r.safe || r.lead === null) return;
  r.safe = true;
  r.at = s.clock;
  r.points = award(s, 300, false);
  s.fares += tip;
  s.events.push("rescue");
}

export function loseEscort(s, slot) {
  const r = s.rescue;
  if (!r || r.safe || r.lead !== slot) return;
  r.lead = null;
  r.shyUntil = s.clock + 1;
  s.events.push("scatter");
}
