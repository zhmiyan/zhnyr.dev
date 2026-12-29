import { spring, beds } from "./shared/bloom.js";
import { dist } from "./shared/world.js";
import { show, text, announce } from "./hud.js";

const $ = (id) => document.getElementById(id);
export function bloomUI({ guide, state, face, hud, sound }) {
  const b = guide.bloom;
  let timer;
  function shore() {
    text(
      "bloom-tease",
      b.complete
        ? "Sea sparks unlocked · revisit the reef"
        : b.next()?.source === spring
          ? "Gather light · grow coral"
          : `Continue at ${b.next()?.source.name}`,
    );
    text("bloom-total", `${b.opened.size}/${beds.length}`);
  }
  function follow() {
    const s = state(),
      target = b.cargo || b.next() || beds[0];
    if (!guide.garden(s, target.id)) return;
    hud.update(s);
    face();
    announce(`${target.source.name} · Pulse within 3.4 m to gather pollen.`);
  }
  function refresh(s, event) {
    if (s?.phase !== "dive") {
      clearTimeout(timer);
      show("bloom-card", false);
      if (!s) shore();
      return;
    }
    if (event.met != null)
      announce(`You found Diver ${event.met + 1}. Back on course.`);
    if (event.departed != null)
      announce(`Diver ${event.departed + 1} left. Previous course restored.`);
    if (
      s.quest ||
      event.cancelled ||
      guide.run ||
      s.crew.find((m) => m.slot === s.you).air < 25
    ) {
      show("bloom-card", false);
      return;
    }
    if (event.flower) {
      const a = event.flower;
      sound.cue(event.freshFlower ? "bank" : "gate");
      text("bloom-title", `${a.name} · ${b.opened.size}/3 in bloom`);
      text(
        "bloom-line",
        b.complete && event.freshFlower
          ? "Sea sparks unlocked · switch in Map"
          : b.pin?.source === a
            ? `Gather here for ${b.pin.name}`
            : a.line,
      );
      $("bloom-card").style.setProperty("--bloom", a.color);
      show("bloom-card", true);
      clearTimeout(timer);
      timer = setTimeout(() => show("bloom-card", false), 4500);
    } else if (event.seed || event.handoff != null) {
      clearTimeout(timer);
      show("bloom-card", false);
      const mine = b.courier === s.you;
      if (b.pin || mine)
        announce(
          mine
            ? `Pollen aboard · aim for ${b.cargo.name}.`
            : `Diver ${b.courier + 1} carries the pollen. Pulse nearby to take over.`,
        );
    } else if (event.lostSeed && b.pin)
      announce(
        `Pollen returned to ${event.lostSeed.source.name}. Your gardens are safe.`,
      );
  }
  return { follow, refresh };
}

// Keep row elements stable: motion packets must not interrupt a tap or steal focus.
export function mapTools(guide, route, meet) {
  const b = guide.bloom,
    rows = new Map();
  const choices = beds.map((bed, i) => {
    const button = document.createElement("button"),
      mark = document.createElement("b"),
      name = document.createElement("span"),
      tag = document.createElement("small");
    mark.textContent = i + 1;
    mark.style.backgroundColor = bed.color;
    name.textContent = `${bed.source.name} → ${bed.name}`;
    button.type = "button";
    button.dataset.bed = bed.id;
    button.append(mark, name, tag);
    button.onclick = () => route(bed.id);
    $("garden-paths").append(button);
    return { bed, button, tag };
  });
  $("bloom-clear").onclick = () => route(null);
  function lights() {
    show("bloom-lights", b.complete);
    text("bloom-lights", `Sea sparks · ${b.lights ? "On" : "Off"}`);
    $("bloom-lights").setAttribute("aria-pressed", String(b.lights));
  }
  $("bloom-lights").onclick = () => {
    b.wear(!b.lights);
    lights();
  };
  function party(s) {
    const me = s.crew.find((m) => m.slot === s.you);
    for (const [slot, button] of rows)
      if (!s.crew.some((m) => m.slot === slot)) {
        if (document.activeElement === button)
          $("chart-close").focus({ preventScroll: true });
        button.remove();
        rows.delete(slot);
      }
    text(
      "map-party",
      `Depth · ${s.crew.map((p) => `${p === me ? (s.mode === "crew" ? `You · D${s.you + 1}` : "You") : "D" + (p.slot + 1)} ${Math.round(-p.pos[1])} m`).join(" / ")}`,
    );
    for (const m of s.crew) {
      if (m === me) continue;
      let row = rows.get(m.slot);
      if (!row) {
        row = document.createElement("button");
        row.type = "button";
        row.dataset.meet = m.slot;
        row.onclick = () => meet(m.slot);
        $("buddy-list").append(row);
        rows.set(m.slot, row);
      }
      const following = guide.buddy === m.slot;
      row.setAttribute("aria-pressed", String(following));
      row.dataset.low = String(m.air < 25);
      const copy = `${following ? "Stop" : "Meet"} D${m.slot + 1} · ${Math.round(dist(m.pos, me.pos))} m away · ${m.air}% air${b.courier === m.slot ? " · pollen" : s.carrier === m.slot ? " · carrier" : ""}`;
      if (row.textContent !== copy) row.textContent = copy;
    }
  }
  function update(s, blocked) {
    text("garden-count", `${b.opened.size}/${beds.length} RESTORED`);
    text(
      "garden-help",
      blocked
        ? "Finish the request or pause your route first."
        : b.cargo
          ? `${b.courier === s.you ? "You carry" : `Diver ${b.courier + 1} carries`} the pollen for ${b.cargo.name}. Swim into its heart.`
          : b.complete
            ? "The gardens are alive. Replay any leg to help another diver."
            : "Choose a leg. Pulse at its source, then swim into the next coral heart. No time limit.",
    );
    for (const { bed, button, tag } of choices) {
      button.disabled = blocked || (!!b.cargo && b.cargo !== bed);
      button.setAttribute("aria-pressed", String(b.pin === bed));
      const val =
        b.cargo === bed
          ? "Relay"
          : b.pin === bed
            ? "Pinned"
            : b.opened.has(bed.id)
              ? "✓"
              : `${-bed.at[1]} m`;
      if (tag.textContent !== val) tag.textContent = val;
    }
    show("bloom-clear", !!b.pin);
    lights();
  }
  return { choices, party, update };
}
export function reefMap(guide, point, circle, label, ink, gold) {
  const b = guide.bloom;
  for (const [i, a] of [spring, ...beds].entries()) {
    const [x, y] = point(a.at),
      lit = !i || b.opened.has(a.id);
    if ((b.cargo || b.pin?.source) === a) circle(x, y, 18, null, gold);
    circle(x, y, 12, lit ? a.color : ink, a.color);
    label(i || "✦", x, y, lit ? ink : a.color);
  }
}
