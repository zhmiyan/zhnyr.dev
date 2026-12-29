import {
  choosing,
  lastStop,
  opening,
  sand,
  sandSeconds,
  bellSeconds,
  sandRadius,
} from "../game/overtime.js";
import { lines } from "../game/station.js";
import { rules } from "../game/rules.js";
import { rewards, prizeFor } from "./purse.js";
const pts = (n) => n.toLocaleString("en-US") + " pts";
const cuts = (n) => `${n} stop${n === 1 ? "" : "s"}`;
export const hourglass = (s) =>
  s.run && !s.run.sand && s.phase === "play" ? sand[s.line] : null;
export function clockFace(s) {
  if (!s.run) return null;
  const { log, total, gain } = s.run;
  return {
    line: Math.min(lastStop, log.length + Number(s.phase !== "won")),
    points: total + (s.phase === "won" ? 0 : s.score),
    seconds: Math.max(0, Math.ceil(s.deadline - s.clock)),
    gain: gain && s.clock - gain.at < 1.3 ? ` +${gain.seconds}s` : "",
  };
}
export function plan(s) {
  if (!choosing(s)) return null;
  const cards = {};
  const voters = (key) =>
    Object.keys(s.run.votes).filter((id) => s.run.votes[id] === key);
  for (const c of s.run.offers) {
    const risk = c.key === "dare";
    const rule = rules[c.rule];
    cards[c.key] = {
      title: `${risk ? "Dare" : "Cruise"} · ${c.seconds}s`,
      name: lines[c.line].name,
      detail: risk ? `${rule.name} · +${pts(c.bonus)}` : "Standard night",
      hint: risk ? rule.detail : "Carry gear and up to 4 fares.",
      voters: voters(c.key),
    };
  }
  cards.bank = { voters: voters("bank") };
  return cards;
}
export function drawSand(s, oval, text) {
  const p = hourglass(s);
  if (!p) return;
  const { x, z } = p;
  oval(x, z, sandRadius, "#ffeac3", true);
  oval(x, z, 0.71, "#5a3c23");
  text(x, z + 0.28, "⌛", "#ffffce", 0.85);
}
export function clockHUD(s, view, pin, set, show) {
  const p = hourglass(s);
  show("hourglass", !!p);
  if (p)
    set(
      "hourglass",
      pin("hourglass", view.project(p.x, p.z, 1.8), 43) + `+${sandSeconds}s`,
    );
  const face = clockFace(s);
  if (!face) return;
  set("night", `${rules[s.rule].name} · ${face.seconds}s${face.gain}`);
  set("score", pts(face.points));
}
export function runInfo(book, crew) {
  const { best, longest } = book.overtime(crew);
  return best
    ? `${crew ? "Crew" : "Solo"} best: ${pts(best)} · Longest: ${cuts(longest)}`
    : "Bank at 1, 3 or 6 stops to unlock tram paint.";
}
export function timeCard($, book, crew) {
  const { last } = book.overtime(crew);
  $("ot-record").textContent = runInfo(book, crew);
  const past = $("ot-last");
  past.hidden = !last.length;
  past.open = false;
  if (last.length) {
    $("ot-summary").textContent =
      `Last bank · ${pts(last.reduce((n, v) => n + v.score, 0))} · ${cuts(last.length)}`;
    $("ot-log").replaceChildren(
      ...last.map((v) => {
        const li = document.createElement("li");
        li.textContent = `${lines[v.line].name} · ${v.key === "dare" ? rules[v.rule].name + " · " : ""}${pts(v.score)} · ${(v.ms / 1000).toFixed(1)}s`;
        return li;
      }),
    );
  }
}
export function shiftGuide($, book) {
  $("ot-depart").textContent =
    `${lines[opening.line].name} · ${opening.seconds}s`;
  $("ot-record-start").textContent = runInfo(book, false);
  $("ot-times").textContent =
    `+${bellSeconds}s per bell · +${sandSeconds}s for the hourglass`;
}
// Guests can point at a card without navigating. Update only the votes on a second frame.
export function showVotes($, s, guest) {
  const cards = plan(s);
  if (!cards) return;
  for (const [k, c] of Object.entries(cards)) {
    const button = $("ot-" + k),
      ballot = $("votes-" + k);
    ballot.hidden = !c.voters.length;
    ballot.textContent = c.voters.length ? `K${c.voters.join(" · K")}` : "";
    if (guest)
      button.setAttribute("aria-pressed", String(s.run.votes[s.you] === k));
    else button.removeAttribute("aria-pressed");
  }
}
export function shiftReceipt($, s, mode, book, guest, updatePaint) {
  const r = s?.run,
    board = $("ot-board");
  board.hidden = !r || !["won", "lost"].includes(mode);
  $("sheet").classList.toggle("has-run", !board.hidden);
  if (board.hidden) return;
  const done = r.banked,
    lost = mode === "lost",
    route = plan(s),
    n = r.log.length;
  board.dataset.state = lost ? "lost" : done ? "banked" : "open";
  $("eyebrow").textContent = `OVERTIME · ${s.you ? "CREW" : "SOLO"}`;
  $("title").textContent = lost
    ? s.expired
      ? "Time’s up"
      : "Shift over"
    : done
      ? "Clocked out!"
      : "One more stop?";
  $("ot-total").textContent = pts(r.total);
  $("ot-label").textContent = lost
    ? "Unbanked · lost"
    : done
      ? "Banked"
      : "At risk";
  $("ot-progress").textContent = `${n}/${lastStop} stops`;
  const strip = $("ot-strip");
  strip.replaceChildren();
  for (let i = 0; i < lastStop; i++) {
    const dot = document.createElement("i"),
      leg = r.log[i];
    dot.textContent = leg ? (leg.key === "dare" ? "★" : "✓") : String(i + 1);
    if (leg) {
      dot.className = leg.key;
      dot.title = `${lines[leg.line].name} · ${pts(leg.score)}`;
    }
    strip.append(dot);
  }
  const last = r.log.at(-1);
  $("ot-recap").textContent = lost
    ? `Missed ${lines[s.line].name}. Earlier banked scores are safe.`
    : `${lines[s.line].name} · +${pts(last.score)}${last.key === "dare" ? " incl. Dare" : ""}${last.cat ? " · " + lines[last.line].stray.name + " aboard" : ""}`;
  $("ot-picks").hidden = !route;
  $("ot-note").textContent = route
    ? guest
      ? "Signal your pick. The host decides."
      : "Bank now or risk all the points above. The sixth stop banks automatically."
    : runInfo(book, !!s.you);
  if (route) {
    for (const k of ["cruise", "dare"])
      for (const key of ["title", "name", "detail", "hint"])
        $("ot-" + k + "-" + key).textContent = route[k][key];
    $("ot-cash").textContent = guest
      ? "Suggest banking"
      : `Bank ${pts(r.total)}`;
    showVotes($, s, guest);
  }
  const reward = $("ot-paint");
  reward.hidden = !done;
  reward.onclick = null;
  if (done) {
    const id = prizeFor(n),
      scheme = rewards[id];
    reward.style.setProperty(
      "--car",
      "#" + scheme.body.toString(16).padStart(6, "0"),
    );
    reward.style.setProperty(
      "--roof",
      "#" + scheme.roof.toString(16).padStart(6, "0"),
    );
    const sync = () => {
      const selected = book.paint() === id;
      reward.setAttribute("aria-pressed", String(selected));
      reward.textContent = selected
        ? `✓ ${scheme.paint} equipped`
        : `Use ${scheme.paint} paint`;
    };
    reward.onclick = () => {
      book.paint(id);
      updatePaint();
      sync();
    };
    sync();
  }
}
