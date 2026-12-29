import {
  tours,
  goals,
  tally,
  parFor,
  pocket,
  destination,
} from "../game/express.js";
import { rewards } from "./purse.js";
import { timeCard } from "./overtime.js";
import { comparison } from "./recap.js";
import { stationFor } from "../game/station.js";
const $ = (id) => document.getElementById(id);
const pts = (n) => n.toLocaleString("en-US") + " pts";
const stars = (keys) =>
  goals.map((k) => (keys.includes(k) ? "★" : "☆")).join("");
export const pathFor = (tour) =>
  tour.stops.map((k) => stationFor(k).name).join(" → ");
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
function tint(el, scheme) {
  el.style.setProperty("--car", hex(scheme.body));
  el.style.setProperty("--roof", hex(scheme.roof));
}
const rail = { body: 0xc96337, roof: 0x286e67, paint: "Copper" };
export function paintPreview(id) {
  tint($("car-windows"), tours[id] ?? rewards[id] ?? rail);
  tint($("hud"), tours[id] ?? rewards[id] ?? rail);
  $("hud").classList.toggle("custom-tram", !!id);
}
export function collection(book, crew, ride) {
  const list = $("punches"),
    fleet = $("fleet");
  timeCard($, book, crew);
  list.replaceChildren();
  fleet.replaceChildren();
  function button(holder, text, click) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = click;
    holder.append(b);
    return b;
  }
  for (const [id, tour] of Object.entries(tours)) {
    const r = book.ticket(id, crew);
    const b = button(
      list,
      `${stars(r.stars)}  ${tour.name}${tour.duel ? " · Boss rush" : ""}`,
      () => ride(id),
    );
    b.dataset.tour = id;
    tint(b, tour);
    const short = document.createElement("small");
    short.textContent = `${r.score ? "Top " + pts(r.score) + " · fastest " + (r.ms / 1000).toFixed(1) + "s" : "Unpunched"} · par ${parFor(tour)}s · ${tour.paint}`;
    b.append(short);
    const rows = book.lastTrip(id, crew);
    if (rows.length) {
      const detail = document.createElement("details"),
        summary = document.createElement("summary"),
        legs = document.createElement("ol");
      detail.dataset.last = id;
      legs.className = "splits";
      const total = rows.reduce((sum, row) => sum + row.score, 0);
      summary.textContent = `Last ride · ${pts(total)} · ${rows.filter((r) => r.cat).length} cats`;
      fillSplits(legs, rows);
      detail.append(summary, legs);
      list.append(detail);
    }
  }
  function select(id) {
    book.paint(id);
    paintPreview(id);
    for (const b of fleet.children)
      b.setAttribute("aria-pressed", String(b.dataset.paint === id));
  }
  const current = book.paint();
  paintPreview(current);
  for (const [id, scheme] of Object.entries({
    "": rail,
    ...tours,
    ...rewards,
  })) {
    const open = !id || book.canPaint(id);
    const b = button(fleet, scheme.paint, () => select(id));
    tint(b, scheme);
    b.disabled = !open;
    b.dataset.paint = id;
    b.setAttribute("aria-pressed", String(current === id));
    if (!open) {
      b.title = scheme.stops
        ? `Bank ${scheme.stops} in Overtime`
        : `Finish ${scheme.name}`;
      if (scheme.stops) b.textContent += ` · ${scheme.stops}`;
    }
  }
}
function seconds(ms) {
  return `${(ms / 1000).toFixed(ms % 100 === 0 ? 1 : 3)}s`;
}
function fillSplits(list, rows) {
  timeCard($, book, crew);
  list.replaceChildren();
  for (const r of rows) {
    const line = stationFor(r.line),
      li = document.createElement("li");
    for (const text of [
      line.name,
      `${r.cat ? "✓" : "○"} ${line.stray.name}`,
      seconds(r.ms),
      pts(r.score),
    ]) {
      const cell = document.createElement("span");
      cell.textContent = text;
      li.append(cell);
    }
    li.classList.toggle("rescued", r.cat);
    list.append(li);
  }
}
// Bookkeeping has finished when the ticket is painted. Only the local owner selects their tram color.
export function receipt(s, mode, book, prior, updatePaint) {
  const visible = s?.trip && ["paused", "won", "lost"].includes(mode);
  $("stub").hidden = !visible;
  const apply = $("apply-paint");
  apply.onclick = null;
  apply.hidden = true;
  if (!visible) return;
  const t = tally(s),
    tour = tours[t.id],
    won = mode === "won",
    final = won && !destination(s),
    par = parFor(tour);
  tint($("stub"), tour);
  $("stub-name").textContent = tour.name;
  $("stub-stops").textContent = final
    ? stars(t.stars)
    : tour.stops
        .map((_, i) =>
          i < t.index + Number(won) ? "●" : i === t.index ? "◉" : "○",
        )
        .join(" ");
  $("stub-total").textContent =
    `${pts(t.score)} · Trip total · ${seconds(t.ms)} / ${par}s` +
    (tour.festival ? ` · ${t.links}/3 links` : "");
  const rows = book.splits(s);
  fillSplits($("splits"), rows);
  $("splits").hidden = !rows.length;
  const goals = $("star-goals");
  goals.hidden = !final;
  if (final) {
    const gap = Math.abs(par * 1000 - t.ms),
      pace = gap
        ? `${seconds(gap)} ${t.stars.includes("speed") ? "under" : "over"} par`
        : "On par";
    goals.textContent = `★ Finish  ·  ${t.stars.includes("family") ? "★" : "☆"} ${t.cats}/3 cats  ·  ${t.stars.includes("speed") ? "★" : "☆"} ${pace}`;
    const change = comparison(t, prior);
    $("stub-bonus").textContent = [
      change,
      `${tour.paint} paint${prior.score || book.ticket(t.id, !s.you).score ? "" : " unlocked"}`,
    ]
      .filter(Boolean)
      .join(" · ");
    function sync() {
      const painted = book.paint() === t.id;
      apply.setAttribute("aria-pressed", String(painted));
      apply.textContent = painted
        ? `✓ ${tour.paint} equipped`
        : `Use ${tour.paint} paint`;
    }
    apply.hidden = false;
    sync();
    apply.onclick = () => {
      book.paint(t.id);
      updatePaint();
      sync();
    };
  } else {
    const fares = Math.min(s.fares, pocket);
    $("stub-bonus").textContent =
      mode === "lost"
        ? "Ticket closed · Restart from stop one"
        : won
          ? `Packed: ${s.gear.length} item${s.gear.length === 1 ? "" : "s"} + ${fares} fare${fares === 1 ? "" : "s"} · ${t.cats}/3 cats`
          : pathFor(tour);
  }
}
