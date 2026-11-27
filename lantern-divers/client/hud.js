import {
  district as d,
  dist,
  atDock,
  airSource,
  REACH,
  lineOpen,
} from "./shared/world.js";
const $ = (id) => document.getElementById(id);
export const show = (id, b) => {
  $(id).hidden = !b;
};
export const text = (id, v) => {
  if ($(id).textContent !== v) $(id).textContent = v;
};
let noticeTimer;
export function announce(v) {
  text("notice", v);
  const el = $("notice");
  el.dataset.visible = "true";
  clearTimeout(noticeTimer);
  if (document.body.classList.contains("dive"))
    noticeTimer = setTimeout(() => {
      delete el.dataset.visible;
    }, 3700);
}
export function bearingTarget(s) {
  if (!s || s.phase !== "dive") return null;
  const p = s.crew.find((p) => p.slot === s.you).pos;
  const q = d.requests.find((q) => q.id === s.quest);
  if (!q) return { at: d.dock, label: "Golden mooring" };
  if (s.carrier !== null && s.carrier !== s.you) {
    const buddy = s.crew.find((p) => p.slot === s.carrier);
    return {
      at: buddy?.pos || d.dock,
      label: `Carrier · Diver ${s.carrier + 1}`,
    };
  }
  if (s.carrier === s.you) {
    if (
      q.entry &&
      Math.abs(p[0] - q.at[0]) < 3.45 &&
      p[2] < q.entry[2] - 0.8 &&
      p[1] < q.at[1] + 1.5
    )
      return { at: q.entry, label: "Exit through the arch" };
    return { at: d.dock, label: "Golden mooring" };
  }
  if (q.entry && p[2] > q.entry[2] - 1 && p[1] > q.entry[1] + 1.4)
    return { at: q.entry, label: "Descend before the arch" };
  return { at: q.at, label: q.item };
}
export function makeHud() {
  let journalSig = "",
    eid = "";
  return {
    update(s) {
      const phase = s?.phase || "lobby";
      document.body.className = phase;
      show("lobby", phase === "lobby");
      show("waiting", phase === "waiting");
      show("play-ui", phase === "dive");
      show("dive", phase === "dive");
      show("journal", phase === "dive");
      show("touch", phase === "dive");
      show("waypoint", phase === "dive");
      if (!s) {
        eid = "";
        text("water-name", d.title);
        text("depth", "SURFACE");
        text("air", "AIR · 100%");
        text("course", "TIDEGLASS SOUND / FIELD SURVEY");
        return;
      }
      if (s.id + ":" + s.event.n !== eid) {
        eid = s.id + ":" + s.event.n;
        announce(s.event.text);
      }
      if (phase === "waiting") {
        text("crew-name", s.name);
        text(
          "crew-wait",
          `${s.crew.length}/4 divers aboard. ${s.you === s.host ? "Launch when everyone is here." : "The host launches the voyage."}`,
        );
        show("launch", s.you === s.host);
        $("launch").disabled = s.crew.length < 2;
        return;
      }
      const me = s.crew.find((p) => p.slot === s.you),
        q = d.requests.find((q) => q.id === s.quest),
        next = d.requests.find((q) => q.id === s.next),
        dock = atDock(d, me.pos),
        tar = bearingTarget(s),
        lens = d.lenses[s.profile.lens - 1],
        available = d.lenses[s.profile.lens];
      text("water-name", q ? q.name : d.title);
      text("depth", `${Math.max(0, -me.pos[1]).toFixed(1)} m`);
      text("air", `AIR · ${me.air}%`);
      $("air").dataset.low = String(me.air < 30);
      text(
        "course",
        `${airSource(d, me.pos) ? "REFILL · " + airSource(d, me.pos) : "SUBMERGED"}   /   ${s.mode === "solo" ? "SOLO" : s.name.toUpperCase() + " · " + s.crew.length + " DIVERS"}`,
      );
      const gap = dist(me.pos, tar.at),
        dy = tar.at[1] - me.pos[1];
      text(
        "waypoint",
        `${tar.label} · ${gap.toFixed(0)} m${Math.abs(dy) > 1.25 ? " · " + (dy > 0 ? "↑ shallower" : "↓ deeper") : ""}`,
      );
      text(
        "issuer",
        q
          ? q.from.toUpperCase()
          : next
            ? next.from.toUpperCase()
            : "TIDEGLASS / ARCHIVE",
      );
      text("quest-title", q ? q.name : next ? next.name : "Harbor restored.");
      let actionable = false,
        call = "",
        description = "";
      if (!q) {
        call = next ? "Take request" : "Chapter complete";
        description = next
          ? s.beam < next.lens
            ? "This route needs a stronger lantern. Fit the next lens at the mooring."
            : next.clue
          : "The bell, compass and star chart are home. Explore the reef or help another crew.";
        actionable = !!next && dock && s.beam >= next.lens;
      } else if (s.carrier === null) {
        call = `Recover ${q.item.toLowerCase()}`;
        actionable =
          dist(me.pos, q.at) <= REACH &&
          s.beam >= q.lens &&
          lineOpen(d, me.pos, q.at);
        description = actionable
          ? "Within reach. Recover the marked keepsake, then head home."
          : q.clue;
      } else if (s.carrier === s.you) {
        call = "Hand in keepsake";
        actionable = dock;
        description = `You have the ${q.item.toLowerCase()}. Swim back to the golden ring; the reward is ${q.reward} pearls.`;
      } else {
        call = "Escort the carrier";
        description = `Diver ${s.carrier + 1} has the keepsake. Mark an air pocket or meet them back at the dock.`;
      }
      // Do not strand a diver at the dock with a hidden workshop after an earned upgrade.
      const workshop =
        !q &&
        !!next &&
        s.beam < next.lens &&
        dock &&
        !!available &&
        s.profile.pearls >= available.cost;
      if (workshop) {
        call = "Open workshop";
        actionable = true;
      }
      $("interact").dataset.action = workshop ? "workshop" : "interact";
      show("interact", actionable);
      text("objective", description);
      text("interact", call);
      $("interact").disabled = !actionable;
      text(
        "equipment",
        `${lens?.name || "Lantern"} · ${s.profile.pearls} pearls${s.beam > s.profile.lens ? " · borrowing crew light" : ""}`,
      );
      show("upgrade", !!available);
      if (available) {
        text("upgrade", `Fit ${available.name} · ${available.cost} pearls`);
        $("upgrade").disabled = !dock || s.profile.pearls < available.cost;
      }
      text(
        "crew-status",
        `${s.mode === "solo" ? "Solo dive" : s.crew.map((m) => `D${m.slot + 1}${m.slot === s.you ? " (you)" : ""} ${m.air}%`).join(" · ")}${s.beacon ? " · Beacon: D" + (s.beacon.by + 1) + ", " + Math.round(dist(me.pos, s.beacon.at)) + " m" : ""}`,
      );
      const sig = s.profile.completed.join("|");
      if (sig !== journalSig || !$("entries").children.length) {
        journalSig = sig;
        $("entries").replaceChildren(
          ...d.requests.map((q) => {
            const li = document.createElement("li");
            li.textContent = `${s.profile.completed.includes(q.id) ? "Returned" : "Missing"} — ${q.item}`;
            return li;
          }),
        );
      }
    },
  };
}
