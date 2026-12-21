import { challenges, earned } from "../game/stamps.js";
import { species } from "../game/bestiary.js";
import { lines, stationFor } from "../game/station.js";

// Solo bests retain all three original keys. A crew stamp never changes a solo record.
export function records(storage) {
  const cache = new Map();
  const keys = (id, crew) => [
    crew
      ? `afterbell:crew:best:${id}`
      : `afterbell:best${id === "mothline" ? "" : ":" + id}`,
    `afterbell:${crew ? "crew:" : ""}pass:${id}`,
    `afterbell:${crew ? "crew:" : ""}score:${id}`,
  ];
  function read(id, crew = false) {
    const [time, key, points] = keys(id, crew),
      level = stationFor(id);
    let { best, stamps, score } = cache.get(key) ?? {
      best: 0,
      stamps: [],
      score: 0,
    };
    try {
      const db = storage ?? localStorage;
      const saved = Number(db.getItem(time));
      if (Number.isFinite(saved) && saved > 0)
        best = Math.min(best || saved, saved);
      const saved_score = Number(db.getItem(points));
      if (Number.isFinite(saved_score)) score = Math.max(score, saved_score);
      const marks = JSON.parse(db.getItem(key));
      if (Array.isArray(marks)) stamps = stamps.concat(marks);
    } catch {}
    if (best > 0)
      stamps = stamps.concat(
        best <= level.par ? ["board", "express"] : ["board"],
      );
    return {
      best,
      score,
      stamps: Object.keys(challenges(level)).filter((k) => stamps.includes(k)),
    };
  }
  function save(s) {
    const crew = !!s.you,
      old = read(s.line, crew);
    if (s.phase !== "won") return old;
    const [time, key, points] = keys(s.line, crew);
    const best = Math.min(old.best || s.clock, s.clock),
      score = Math.max(old.score, s.score),
      stamps = [...new Set([...old.stamps, ...earned(s)])];
    cache.set(key, { best, stamps, score });
    try {
      const db = storage ?? localStorage;
      db.setItem(time, String(best));
      db.setItem(key, JSON.stringify(stamps));
      db.setItem(points, String(score));
    } catch {}
    return { best, score, stamps };
  }
  return { read, save };
}

export function mountPass(book, select) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("pass");
  let crew = false;
  function row(tag, parent, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function draw() {
    const list = $("pass-stations");
    list.replaceChildren();
    let completed = 0,
      total = 0;
    for (const line of Object.values(lines)) {
      const { best, score, stamps } = book.read(line.id, crew);
      const button = row("button", list, "");
      button.dataset.line = line.id;
      row("strong", button, line.name);
      row(
        "small",
        button,
        best
          ? `${best.toFixed(1)}s · ${score.toLocaleString("en-US")} pts`
          : "No trip yet",
      );
      const marks = row("span", button, "");
      for (const [id, text] of Object.entries(challenges(line))) {
        const done = stamps.includes(id);
        const mark = row("span", marks, (done ? "✓ " : "○ ") + text);
        mark.classList.toggle("stamped", done);
        if (done) completed++;
        total++;
      }
      button.onclick = () => {
        dialog.close();
        select(line.id);
      };
    }
    $("pass-mode").textContent = crew ? "Show solo" : "Show crew";
    $("pass-count").textContent =
      `${crew ? "Crew" : "Solo"} · ${completed}/${total} stamps`;
  }
  for (const moth of Object.values(species)) {
    row("dt", $("moth-guide"), moth.name);
    row("dd", $("moth-guide"), moth.tip);
  }
  $("pass-open").onclick = () => {
    crew = false;
    draw();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  $("pass-mode").onclick = () => {
    crew = !crew;
    draw();
  };
  $("pass-close").onclick = () => dialog.close();
}
