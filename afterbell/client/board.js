import {
  tours,
  goals,
  tally,
  parFor,
  pocket,
  destination,
} from "../game/express.js";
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
  tint($("car-windows"), tours[id] ?? rail);
  tint($("hud"), tours[id] ?? rail);
  $("hud").classList.toggle("custom-tram", !!id);
}
export function collection(book, crew, ride) {
  const list = $("punches"),
    fleet = $("fleet");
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
    short.textContent = `${r.score ? pts(r.score) + " · " + (r.ms / 1000).toFixed(1) + "s" : "Unpunched"} · par ${parFor(tour)}s · ${tour.paint}`;
    b.append(short);
  }
  function select(id) {
    book.paint(id);
    paintPreview(id);
    for (const b of fleet.children)
      b.setAttribute("aria-pressed", String(b.dataset.paint === id));
  }
  const current = book.paint();
  paintPreview(current);
  for (const [id, scheme] of Object.entries({ "": rail, ...tours })) {
    const open = !id || book.ticket(id).score || book.ticket(id, true).score;
    const b = button(fleet, scheme.paint, () => select(id));
    tint(b, scheme);
    b.disabled = !open;
    b.dataset.paint = id;
    b.setAttribute("aria-pressed", String(current === id));
    if (!open) b.title = `Finish ${scheme.name}`;
  }
}
// A three-punch stub stays out of the way until the player pauses or boards.
export function receipt(s, mode) {
  const visible = s?.trip && ["paused", "won", "lost"].includes(mode);
  $("stub").hidden = !visible;
  if (!visible) return;
  const t = tally(s),
    tour = tours[t.id],
    won = mode === "won",
    final = won && !destination(s);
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
    `${pts(t.score)} · ${t.cats}/${tour.stops.length} cats · ${(t.ms / 1000).toFixed(1)}s / ${parFor(tour)}s`;
  $("stub-bonus").textContent = final
    ? `${tour.paint} paint available in Night pass`
    : mode === "lost"
      ? "Ticket closed · Restart from stop one"
      : won
        ? `Packed: ${s.gear.length} items + ${Math.min(s.fares, pocket)} fares`
        : pathFor(tour);
}
