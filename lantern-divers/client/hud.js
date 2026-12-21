import {
  district as d,
  dist,
  atDock,
  airSource,
  REACH,
  lineOpen,
} from "./shared/world.js";
import { seconds, wildlife, within } from "./shared/lantern.js";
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
  if ($("logbook").open) {
    text("log-feedback", v);
    show("log-feedback", true);
  }
  const el = $("notice");
  el.dataset.visible = "true";
  clearTimeout(noticeTimer);
  if (document.body.classList.contains("dive"))
    noticeTimer = setTimeout(() => {
      delete el.dataset.visible;
      show("log-feedback", false);
    }, 3700);
}
import { needsWorkshop } from "./shared/navigation.js";
export function makeHud(guide) {
  const species = wildlife.map((a) => {
    const li = document.createElement("li"),
      entry = document.createElement("span"),
      name = document.createElement("strong"),
      info = document.createElement("span"),
      button = document.createElement("button");
    entry.append(name, info);
    button.dataset.track = a.id;
    li.append(entry, button);
    $("species").append(li);
    return { a, name, info, button };
  });
  function fieldHint(target) {
    if (target.via) return `Tracking · ${guide.lead.name}`;
    return guide.found.has(guide.lead.id)
      ? "Field guide · charted"
      : "Field guide · pulse up close";
  }
  let clockId;
  function syncClock() {
    const ms = guide.elapsed();
    if (ms != null) text("trial-clock", seconds(ms));
  }
  let journalSig = "",
    eid = "";
  return {
    update(s) {
      const phase = s?.phase || "lobby";
      if (guide.run && !clockId) clockId = setInterval(syncClock, 100);
      if (!guide.run && clockId) {
        clearInterval(clockId);
        clockId = null;
      }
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
        tar = guide.target(s),
        lens = d.lenses[s.profile.lens - 1],
        available = d.lenses[s.profile.lens];
      const song = guide.song,
        site = song.near(me.pos),
        recording = site && !song.records.has(site.id) && !guide.run,
        following = song.pin && !s.quest && !guide.run,
        canSing = !guide.run && song.canPlay(s);
      const near = within(d, me.pos),
        run = guide.run,
        air = airSource(d, me.pos);
      $("air-gauge").firstElementChild.style.transform =
        `scaleX(${me.air / 100})`;
      text("refill", air && me.air < 100 ? "+ REFILL" : "");
      text(
        "pulse-label",
        recording
          ? "Record"
          : near && !guide.found.has(near.id)
            ? "Chart"
            : "Pulse",
      );
      $("pulse").dataset.near = String(
        !!recording || (!!near && !guide.found.has(near.id)),
      );
      $("face").dataset.danger = String(!!tar.air);
      const dx = tar.at[0] - me.pos[0],
        dz = tar.at[2] - me.pos[2];
      const angle = Math.hypot(dx, dz) < 0.3 ? 0 : Math.atan2(dx, -dz) + me.yaw;
      $("compass-needle").style.transform = `rotate(${angle}rad)`;
      text(
        "mission",
        tar.air
          ? "LOW AIR · SWIM TO REFILL"
          : guide.photo && !q
            ? `AFTERGLOW · ${tar.via ? guide.photo.name : "NIGHT DIVE"}`
            : following
              ? `Whalesong ${song.records.size}/${song.sites.length} · ${tar.via ? song.pin.name : canSing ? "Answer" : recording ? "Record" : song.pin === song.well ? "Surface" : "Pulse at 3 m"}`
              : run
                ? "STARWAKE"
                : q
                  ? s.carrier === s.you
                    ? `Carrying ${q.item}`
                    : q.name
                  : guide.lead
                    ? fieldHint(tar)
                    : s.chapterDone && !next
                      ? "Harbor restored"
                      : next?.name || d.title,
      );
      text(
        "atlas-count",
        `Field guide · ${guide.found.size}/${wildlife.length}`,
      );
      for (const { a, name, info, button } of species) {
        const found = guide.found.has(a.id),
          value = found ? a.note : a.hint;
        if (info.textContent !== value) {
          name.textContent = found ? `${a.name} · charted` : a.name;
          info.textContent = value;
        }
        const tracking = guide.lead === a,
          label = tracking ? "Unpin" : "Track";
        if (button.textContent !== label) {
          button.textContent = label;
          button.setAttribute("aria-label", `${label} ${a.name}`);
        }
        button.disabled = !!(q || run) && !tracking;
      }
      const trial = s.mode === "solo" && s.chapterDone;
      show("trial", trial);
      show("trial-note", trial);
      show("trial-clock", !!run);
      if (run)
        text(
          "trial-clock",
          run.started === null ? "SWIM TO START" : seconds(s.now - run.started),
        );
      if (trial) {
        text("trial", run ? "Stop Starwake" : "Start Starwake");
        $("trial").disabled = !dock && !run;
        text(
          "trial-note",
          `Light seven gates in order from the dock. Recall ends the run.${guide.best ? ` Best here: ${seconds(guide.best)}.` : ""}`,
        );
      }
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
        `${tar.label} · ${gap.toFixed(0)} m${Math.abs(dy) > 1.25 ? ` · ${dy > 0 ? "↑" : "↓"} ${Math.abs(dy).toFixed(0)} m` : ""}`,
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
        needsWorkshop(d, s) &&
        dock &&
        !!available &&
        s.profile.pearls >= available.cost;
      if (q && needsWorkshop(d, s))
        description =
          "The crew light left. Fit a stronger lens at the mooring to continue this request.";
      if (workshop) {
        call = "Open workshop";
        actionable = true;
      }
      // Keep a pinned voyage from accidentally accepting a request at spawn.
      if (following) {
        actionable = false;
        description = `Whalesong: ${song.pin.name}. Use Map to change or clear this course.`;
      }
      if (guide.photo && !q) {
        actionable = false;
        description = `Photograph ${guide.photo.name}. Aim from 3–6 m and pulse for a special pose. Stow the camera to return to requests.`;
      }
      if (canSing) {
        call = song.wins ? "Play encore" : "Answer song";
        actionable = true;
      }
      const start =
        trial && dock && !run && !guide.lead && !following && !guide.photo;
      if (start) {
        call = "Start Starwake";
        actionable = true;
      }
      $("interact").dataset.action = canSing
        ? "sing"
        : start
          ? "trial"
          : workshop
            ? "workshop"
            : "interact";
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
