import {
  district as d,
  dist,
  atDock,
  airSource,
  REACH,
  lineOpen,
} from "./shared/world.js";
import { lesson } from "./shared/pilot.js";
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
  const coarse = matchMedia("(pointer:coarse)");
  const stamps = [...$("lamplight").children];
  let clockId;
  function syncClock() {
    const ms = guide.elapsed();
    if (ms != null) text("trial-clock", seconds(ms));
  }
  let journalSig = "",
    eid = "";
  let leg = null;
  return {
    get leg() {
      return leg;
    },
    update(s) {
      leg = null;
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
        if (guide.ferry.arrived) {
          text("story-mark", "Night Ferry · Home in Tideglass");
          text(
            "story-line",
            "Mina rings the bell at dusk. Tonight, the ferry answers.",
          );
        }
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
      const boat = guide.ferry,
        ferry = boat.active,
        lamp = boat.current,
        lightable = ferry && boat.inRange(me.pos),
        charged = ferry && boat.until > s.now,
        remaining = charged ? Math.ceil((boat.until - s.now) / 1000) : 0;
      const fox =
        guide.fox.pinned && !s.quest && !guide.run && !ferry ? guide.fox : null;
      const twin =
        guide.twins.pinned && !s.quest && !guide.run && !ferry
          ? guide.twins
          : null;
      const reef = guide.bloom,
        plot = !s.quest && reef.pin,
        seed = reef.cargo,
        holding = reef.courier === s.you,
        nearby = reef.action(s);
      const net = !s.quest && !guide.run && !ferry && guide.nets.pin;
      const song = guide.song,
        site = song.near(me.pos),
        recording = site && !song.records.has(site.id) && !guide.run,
        following = song.pin && !s.quest && !guide.run,
        canSing =
          !guide.run &&
          !ferry &&
          !guide.photo &&
          !net &&
          !plot &&
          !twin &&
          !fox &&
          song.canPlay(s);
      const near = within(d, me.pos),
        run = guide.run,
        air = airSource(d, me.pos);
      $("air-gauge").firstElementChild.style.transform =
        `scaleX(${me.air / 100})`;
      text("refill", air && me.air < 100 ? "+ REFILL" : "");
      const cameraOut = $("stage").hasAttribute("data-lens");
      const follow = $("follow-pitch").checked;
      if (!cameraOut)
        leg = lesson(s, guide, tar, { touch: coarse.matches, follow });
      const readyLight = !!(twin && !cameraOut && twin.near(s) != null);
      const foxAction = fox && !cameraOut && tar.fox ? fox.action(s) : null;
      const foxReady = foxAction === "Call" || foxAction === "Light";
      const bloomAction =
        !twin &&
        !fox &&
        !cameraOut &&
        !ferry &&
        !run &&
        (plot || (!net && !following && !guide.lead)) &&
        nearby;
      text(
        "pulse-label",
        fox && !cameraOut
          ? foxReady
            ? foxAction
            : "Pulse"
          : twin && !cameraOut
            ? readyLight
              ? "Light"
              : "Pulse"
            : bloomAction
              ? bloomAction
              : ferry
                ? lightable && !charged
                  ? "Light"
                  : "Pulse"
                : cameraOut
                  ? "Pulse"
                  : recording
                    ? "Record"
                    : near && !guide.found.has(near.id)
                      ? "Chart"
                      : "Pulse",
      );
      $("pulse").dataset.near = String(
        fox && !cameraOut
          ? foxReady
          : twin && !cameraOut
            ? readyLight
            : bloomAction
              ? true
              : ferry
                ? lightable && !charged
                : cameraOut
                  ? !!(
                      guide.photo &&
                      dist(me.pos, guide.photo.at) <= 6 &&
                      lineOpen(d, me.pos, guide.photo.at)
                    )
                  : !!recording || (!!near && !guide.found.has(near.id)),
      );
      $("face").dataset.danger = String(!!tar.urgent);
      $("air-route").setAttribute("aria-pressed", String(!!tar.air));
      $("air-route").setAttribute(
        "aria-label",
        `Air ${me.air}%, depth ${(-me.pos[1]).toFixed(1)} m. ${tar.urgent ? "Low air" : tar.air ? "Cancel detour" : air ? "Breathing" : "Find air"}`,
      );
      $("face").dataset.charged = String(charged);
      const dx = tar.at[0] - me.pos[0],
        dz = tar.at[2] - me.pos[2];
      const identity = s.mode === "crew" ? `D${s.you + 1} · ` : "";
      const angle = Math.hypot(dx, dz) < 0.3 ? 0 : Math.atan2(dx, -dz) + me.yaw;
      $("compass-needle").style.transform = `rotate(${angle}rad)`;
      text(
        "mission",
        leg && !tar.air && tar.meet == null
          ? `${identity}${leg.step ? `${leg.step}/5 · ` : ""}${leg.phase === "home" ? `Carrying ${q.item}` : leg.title}`
          : tar.air
            ? tar.urgent
              ? "LOW AIR · SWIM TO REFILL"
              : "AIR DETOUR · TAP AIR TO CANCEL"
            : tar.meet != null
              ? `CREW · D${tar.meet + 1} · ${s.crew.find((m) => m.slot === tar.meet).air}% AIR`
              : plot
                ? `${identity}BLOOM ${reef.opened.size}/3 · ${seed ? (holding ? "CARRYING" : "RELAY") : "GATHER"}`
                : net
                  ? `RESCUE · ${net.name} · ${guide.nets.freed.size}/3`
                  : ferry
                    ? `FERRY ${boat.step}/3 · ${lamp ? (charged ? `SWIM IN · ${remaining}s` : lightable ? "PULSE NOW" : "PULSE AT 6 m") : "RING THE BELL"}`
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
      // Stamps read the actual journal. The shore keeps only an in-tab caption,
      // never a competing local source of quest unlocks.
      const returned = s.profile.completed.length;
      stamps.forEach((el, i) => {
        const lit = s.profile.completed.includes(d.requests[i].id);
        if (el.classList.contains("lit") !== lit) {
          el.classList.toggle("lit", lit);
          el.setAttribute(
            "aria-label",
            d.requests[i].item + (lit ? " restored" : " missing"),
          );
        }
      });
      text(
        "story-mark",
        s.chapterDone
          ? boat.arrived
            ? "Night Ferry · Home in Tideglass"
            : "Night Ferry · Ready at the pier"
          : returned
            ? `Continue Chapter I · ${returned}/3 returned`
            : "Chapter I · Return three keepsakes",
      );
      if (returned)
        text(
          "story-line",
          s.chapterDone
            ? boat.arrived
              ? "Mina rings the bell at dusk. Tonight, the ferry answers."
              : "The lanterns are lit. One last boat is waiting for a pilot."
            : returned === 1
              ? "The bell is ringing again. Beneath the wreck, a compass still points home."
              : "One chart is missing. Follow its starlight below the violet arch.",
        );
      show("pilot", s.chapterDone);
      if (s.chapterDone) {
        const resume = !boat.arrived && boat.step;
        text(
          "crossing",
          ferry
            ? "Pause ferry"
            : boat.arrived
              ? "Sail again"
              : resume
                ? "Resume crossing"
                : "Guide the ferry",
        );
        $("crossing").disabled = !ferry && !!(s.quest || run || me.air < 25);
        show("replay-arrival", boat.arrived && !ferry && !run && !s.quest);
        $("replay-arrival").disabled = !dock;
        text(
          "pilot-note",
          ferry
            ? lamp
              ? `${boat.step}/3 · ${lamp.name}. Pulse within 6 m, then swim into the light before it fades. A crewmate can do either part.`
              : "All three lights are burning. Return to the mooring and ring the bell."
            : boat.arrived
              ? "The last ferry made it home. Watch its arrival from the mooring, or sail again."
              : `${boat.step}/3 lights · Pulse near each lamp, then swim through it in eight seconds. A crewmate can help.`,
        );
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
      const stationed = dock && tar.at === d.dock && !tar.air;
      $("face").dataset.here = String(
        stationed || lightable || readyLight || foxReady || !!bloomAction,
      );
      text(
        "waypoint",
        stationed
          ? ferry
            ? "Ferry bell · at the pier"
            : needsWorkshop(d, s)
              ? "Lantern workshop"
              : "At the mooring"
          : `${tar.label} · ${gap.toFixed(0)} m${Math.abs(dy) > 1.25 ? ` · ${dy > 0 ? "↑" : "↓"} ${Math.abs(dy).toFixed(0)} m` : ""}`,
      );
      const state = leg?.phase || "";
      if ($("face").dataset.leg !== state) {
        $("face").dataset.leg = state;
        $("face").dataset.lesson = String(!!leg);
      }
      const hold = leg?.hold;
      const holdingCourse = !!hold && $("face").dataset.sailing === "true";
      const cue = hold
        ? holdingCourse
          ? "Following lights · release to stop"
          : coarse.matches
            ? "Or hold here to swim"
            : "Or hold G to follow lights"
        : leg?.hint;
      text("leg", cue || "");
      show("leg", !!cue);
      const assist = leg
        ? hold
          ? leg.hint
          : ""
        : plot
          ? tar.via
            ? "Aim again at the turn"
            : seed
              ? holding
                ? `Swim into ${plot.name}`
                : nearby
                  ? coarse.matches
                    ? "Tap Take pollen"
                    : "F · Take pollen"
                  : `Meet D${reef.courier + 1} · optional relay`
              : nearby
                ? `${coarse.matches ? "Tap Gather" : "F · Gather"} → ${plot.name}`
                : "Pulse within 3.4 m"
          : net
            ? guide.nets.reachable(s)
              ? "Air pocket · safe to untangle"
              : tar.via
                ? "At the turn, aim again"
                : "Swim into the bubbles"
            : ferry
              ? lamp
                ? charged
                  ? "Swim through the halo"
                  : lightable
                    ? "Pulse, then swim through"
                    : "Follow the lights"
                : "Return to the pier"
              : "";
      const vertical =
        !leg && !follow && Math.abs(dy) > 0.65 && gap > 2 && !cameraOut && !run;
      const tip = vertical
        ? `${dy > 0 ? (coarse.matches ? "Up" : "Space") : coarse.matches ? "Dive" : "C"} to ${Math.abs(tar.at[1]).toFixed(1)} m · ${coarse.matches ? "stick up" : "R + W"}`
        : assist;
      text("steer-tip", tip);
      show("steer-tip", !!tip && !holdingCourse);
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
      if (plot) {
        actionable = false;
        text("issuer", "BLOOMTIDE / CORAL GARDENS");
        text("quest-title", plot.name);
        description = seed
          ? holding
            ? `Carry the sparks into ${plot.name}. ${s.mode === "crew" ? "A diver can pulse beside you to take over." : "Swim into its heart to plant."}`
            : `Diver ${reef.courier + 1} is carrying the pollen. Pulse within 3.4 m to take it.`
          : `Gather at ${plot.source.name} with a pulse, then swim to ${plot.name}. Change your garden in Map.`;
      }
      if (net) {
        actionable = guide.nets.reachable(s);
        call = guide.nets.freed.has(net.id)
          ? "Practice net"
          : `Rescue ${net.name}`;
        text("issuer", "GHOST NETS / NURSERY");
        text("quest-title", net.name + " · " + net.spring);
        description =
          "Swim into the air pocket to straighten the crossed lines. A crewmate’s pulse nearby can lend a hand. Change course in Map.";
      }
      if (canSing) {
        call = song.wins ? "Play encore" : "Answer song";
        actionable = true;
      }
      const openDock =
        dock &&
        !run &&
        !guide.lead &&
        !following &&
        !net &&
        !plot &&
        !twin &&
        !fox &&
        !guide.photo &&
        !q &&
        !ferry;
      const launch = openDock && s.chapterDone && !s.next && !boat.arrived;
      const start = trial && openDock && !launch;
      if (guide.lead && !q) {
        // A field note is a soft pin. Keep dock actions available on the
        // second thumb, and be explicit when a request will take priority.
        description = `Tracking ${guide.lead.name}. A request takes priority until you return the keepsake.`;
        if (actionable && !workshop) call = "Switch to request";
      }
      if (launch) {
        call = boat.step ? "Resume Night Ferry" : "Guide Night Ferry";
        actionable = true;
      }
      if (ferry) {
        actionable = !lamp && dock;
        call = "Ring the bell";
        description = $("pilot-note").textContent;
        text("issuer", "SENA · NIGHT PILOT");
        text("quest-title", "The first crossing");
      }
      if (start) {
        call = "Start Starwake";
        actionable = true;
      }
      if (twin) {
        actionable = twin.done && !tar.air && tar.meet == null;
        call = "Flight card";
        description = twin.describe(s);
        text("issuer", "TWIN LIGHTS / THE SKYLOOM");
        text("quest-title", twin.current?.name || "Moonrise");
      }
      if (fox) {
        actionable = fox.done && !!tar.fox && !cameraOut;
        call = "Keepsake";
        description = fox.describe(s);
        text("issuer", "FOXFIRE / NORI’S JOURNEY");
        text("quest-title", fox.done ? "Lantern Bay" : fox.current.name);
      }
      $("interact").dataset.action = fox
        ? "foxfire"
        : twin
          ? "flight"
          : net
            ? "net"
            : ferry
              ? "arrive"
              : launch
                ? "crossing"
                : canSing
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
