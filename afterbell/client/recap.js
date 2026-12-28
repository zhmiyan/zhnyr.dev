import { knownTour, tally, tours } from "../game/express.js";
// Record only observed boardings. A previous version or disconnected client may have totals but no breakdown.
export function recaps(storage) {
  const memory = new Map();
  let running = [];
  const key = (id, crew) => `afterbell:${crew ? "crew:" : ""}last:${id}`;
  function lastTrip(id, crew = false) {
    if (!knownTour(id)) return [];
    const k = key(id, crew);
    let rows = memory.get(k);
    try {
      rows ??= JSON.parse((storage ?? localStorage).getItem(k));
    } catch {}
    const stops = tours[id].stops;
    if (
      !Array.isArray(rows) ||
      rows.length !== stops.length ||
      !stops.every((line, i) => {
        const r = rows[i];
        return (
          r?.line === line &&
          [r.score, r.ms].every((n) => Number.isSafeInteger(n) && n > 0) &&
          typeof r.cat === "boolean"
        );
      })
    )
      return [];
    return rows.map((r) => ({ ...r }));
  }
  function splits(s) {
    if (!s.trip) return [];
    const { id, index, ms, score, cats } = s.trip;
    const rows = running.slice(0, index + Number(s.phase === "won"));
    const prior = rows.slice(0, index);
    if (
      prior.length !== index ||
      prior.some((r, i) => r.line !== tours[id].stops[i]) ||
      prior.reduce((a, r) => a + r.ms, 0) !== ms ||
      prior.reduce((a, r) => a + r.score, 0) !== score ||
      prior.filter((r) => r.cat).length !== cats
    )
      return [];
    return rows.map((r) => ({ ...r }));
  }
  function board(s) {
    if (!s.trip || s.phase !== "won") return;
    const t = tally(s);
    running = running.slice(0, t.index);
    running.push({
      line: s.line,
      score: s.score,
      ms: Math.round(s.clock * 1000),
      cat: !!s.rescue?.safe,
    });
    if (!t.stars.includes("finish")) return;
    const rows = splits(s);
    if (rows.length !== tours[t.id].stops.length) return;
    const k = key(t.id, !!s.you);
    memory.set(k, rows);
    try {
      (storage ?? localStorage).setItem(k, JSON.stringify(rows));
    } catch {}
  }
  return { lastTrip, splits, board };
}

export function comparison(t, prior) {
  if (!prior?.ms && !prior?.score) return "First clear";
  const better = [];
  if (prior.score && t.score > prior.score)
    better.push("+" + (t.score - prior.score).toLocaleString("en-US") + " pts");
  if (prior.ms > t.ms) better.push((prior.ms - t.ms) / 1000 + "s faster");
  return better.join(" · ");
}
