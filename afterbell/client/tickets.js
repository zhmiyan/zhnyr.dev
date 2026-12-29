import { purse } from "./purse.js";
import { goals, tally, knownTour } from "../game/express.js";

// Ticket records are per mode; a paint job unlocked in either mode suits this browser's tram.
export function tickets(storage) {
  const memory = new Map(),
    unsaved = new Set(),
    brush = "afterbell:paint";
  function read(key) {
    if (unsaved.has(key)) return memory.get(key);
    try {
      return (
        JSON.parse((storage ?? localStorage).getItem(key)) ?? memory.get(key)
      );
    } catch {
      return memory.get(key);
    }
  }
  function write(key, data) {
    memory.set(key, data);
    try {
      (storage ?? localStorage).setItem(key, JSON.stringify(data));
      unsaved.delete(key);
    } catch {
      unsaved.add(key);
    }
  }
  const key = (id, crew) => `afterbell:${crew ? "crew:" : ""}tour:${id}`;
  function ticket(id, crew = false) {
    const r = read(key(id, crew));
    const valid = (x) => Number.isSafeInteger(x) && x > 0;
    if (
      !knownTour(id) ||
      !valid(r?.score) ||
      !valid(r?.ms) ||
      !Array.isArray(r.stars) ||
      !r.stars.includes("finish")
    )
      return { score: 0, ms: 0, stars: [] };
    return {
      score: r.score,
      ms: r.ms,
      stars: goals.filter((k) => r.stars.includes(k)),
    };
  }
  const runs = purse(read, write);
  const canPaint = (id) =>
    runs.unlocked(id) ||
    !!(knownTour(id) && (ticket(id).score || ticket(id, true).score));
  function paint(id) {
    const pick = id ?? read(brush);
    const ready = canPaint(pick);
    if (id !== undefined && (ready || id === "")) write(brush, id);
    return ready ? pick : "";
  }
  function stamp(s) {
    if (s.run) return runs.save(s);
    const t = tally(s);
    if (!t?.stars.length) return;
    const crew = !!s.you,
      old = ticket(t.id, crew);
    write(key(t.id, crew), {
      score: Math.max(old.score, t.score),
      ms: Math.min(old.ms || t.ms, t.ms),
      stars: goals.filter((k) => old.stars.includes(k) || t.stars.includes(k)),
    });
  }
  return { ticket, paint, stamp, canPaint, overtime: runs.overtime };
}
