import { foxStatus } from "./fox-ui.js";
import { pocketUI } from "./pocket-ui.js";
import { strokeTo } from "./shared/pilot.js";
import { twinStatus } from "./twin-ui.js";
import { pilotUI } from "./pilot-ui.js";
import { bloomUI } from "./bloom-ui.js";
import { starUI } from "./star-ui.js";
import { netUI } from "./net-ui.js";
import { viewfinder } from "./viewfinder.js";
import { songUI } from "./song-ui.js";
import { bindDiveAction, controls } from "./input.js";
import { district as d, airSource } from "./shared/world.js";
import { lantern, seconds } from "./shared/lantern.js";
import { soundscape } from "./sound.js";
import { makeHud, show, text, announce } from "./hud.js";
import { logbook } from "./logbook.js";
const $ = (id) => document.getElementById(id),
  sound = soundscape($("sound"), $("sound-shore"), $("reef-sound")),
  storage = {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  },
  guide = lantern(d, storage),
  hud = makeHud(guide);
let s = null,
  ws = null,
  busy = false,
  render = null,
  sceneTask = null,
  intent = 0,
  guideOnEntry = null;
// Only debounce the same intention in the same room. A lantern pulse must
// never swallow a different click such as claiming a recovered keepsake.
const sentAt = new Map();
const send = (m) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
};
function act(type) {
  if (!s) return;
  if (s.phase === "dive" && finder.act(type)) return;
  if (type === "shutter") return;
  if (type === "guide") {
    pilot.explain();
    return;
  }
  if (type === "help") {
    pilot.open("inputs");
    return;
  }
  if (type === "air" && s.phase === "dive") {
    const me = s.crew.find((m) => m.slot === s.you);
    if (airSource(d, me.pos)) {
      announce("You can breathe here. Air refills automatically.");
      $("stage").focus({ preventScroll: true });
      return;
    }
    const on = guide.seekAir(s);
    hud.update(s);
    act("face");
    announce(
      me.air < 25
        ? "Low air · follow the compass to breathe."
        : on
          ? "Air detour · your original course will resume when you reach air."
          : "Back on course.",
    );
    return;
  }
  if (type === "map") {
    voyage.openChart();
    return;
  }
  if (type === "logbook") {
    book.open();
    return;
  }
  if (type === "interact") {
    const button = $("interact");
    if (button.hidden || button.disabled) {
      pilot.explain();
      return;
    }
    if (["flight", "foxfire"].includes(button.dataset.action)) {
      voyage.openChart();
      return;
    }
    if (button.dataset.action === "net") {
      rescue.open();
      return;
    }
    if (button.dataset.action === "crossing") {
      crossing();
      return;
    }
    if (button.dataset.action === "arrive") {
      if (guide.ferry.land(s)) arrival();
      return;
    }
    if (button.dataset.action === "sing") {
      voyage.sing();
      return;
    }
    if (button.dataset.action === "trial") {
      trial();
      return;
    }
    if (button.dataset.action === "workshop") {
      book.open(true);
      return;
    }
  }
  if (type === "face") {
    const tar = guide.target(s);
    if (tar) input.face(s.crew.find((a) => a.slot === s.you).pos, tar.at);
    $("stage").focus({ preventScroll: true });
    return;
  }
  if (type === "ping" && $("pulse").disabled) {
    announce("Lantern recharging · wait for the bar to fill.");
    return;
  }
  if (!book.showing && ["interact", "ping"].includes(type))
    $("stage").focus({ preventScroll: true });
  const now = performance.now();
  if (now - (sentAt.get(type) ?? -Infinity) < 120) return;
  sentAt.set(type, now);
  send({ type });
}
const input = controls($("stage"), $("stick"), $("rise"), $("sink"), {
  active: () =>
    s?.phase === "dive" &&
    !book.showing &&
    !$("guidebook").open &&
    !voyage.showing &&
    !finder.showing &&
    !rescue.showing &&
    !guide.sky.openNow &&
    !$("arrival").open,
  act,
  strokeTo,
  course: () => hud.leg,
  bindings: (key) => pilot.binding(key),
});
const book = logbook({ stage: $("stage"), clearInput: input.clear });
const pilot = pilotUI({ hud, input, book, guide, state: () => s });
const voyage = songUI({
  guide,
  book,
  input,
  sound,
  hud,
  state: () => s,
  face: () => act("face"),
  announce,
});
const finder = viewfinder({
  guide,
  input,
  book,
  hud,
  sound,
  state: () => s,
  face: () => act("face"),
});
const rescue = netUI({
  guide,
  input,
  hud,
  state: () => s,
  face: () => act("face"),
  sound,
  announce,
});
const skiffUI = starUI({ guide, input, sound, book, finder, state: () => s });
const coral = bloomUI({
  guide,
  state: () => s,
  face: () => act("face"),
  hud,
  sound,
  announce,
});
$("log-map").addEventListener("click", () => finder.stow(), { capture: true });
function loadScene() {
  if (!render) {
    show("loading", true);
    text("loading", "Lighting the 3D harbor…");
  }
  if (!sceneTask)
    sceneTask = import("./scene.js")
      .then(({ ocean }) => {
        render = ocean($("stage"), {
          input,
          move: send,
          skiffUI,
          guide,
          finder,
          failure: (msg) => {
            input.clear();
            show("loading", !!msg);
            text("loading", msg);
          },
        });
        show("loading", false);
        return render;
      })
      .catch((e) => {
        sceneTask = null;
        show("loading", true);
        text(
          "loading",
          e.message.includes("WebGL")
            ? e.message
            : "The 3D harbor could not load. Refresh to try again.",
        );
        throw e;
      });
  return sceneTask;
}
function working(value) {
  busy = value;
  for (const id of [
    "solo",
    "create",
    "whalesong",
    "afterglow",
    "ghost-nets",
    "starfall",
    "reef-open",
    "foxfire",
    "twin-launch",
    "bloomtide",
    "shore-album",
  ])
    $(id).disabled = value;
  for (const b of $("crews").querySelectorAll("button")) b.disabled = value;
}
function update(next) {
  const old = s;
  if (old?.id !== next?.id || old?.phase !== next?.phase) sentAt.clear();
  s = next;
  const event = guide.observe(s);
  sound.play(s?.phase === "dive");
  hud.update(s);
  pilot.refresh(s, old, event);
  reef.observe(s);
  if (s?.phase === "dive") feedback(s, old, event);
  if (s?.phase !== "dive") book.ashore();
  if (
    $("arrival").open &&
    (s?.phase !== "dive" ||
      s.quest ||
      s.crew.find((m) => m.slot === s.you).air < 30)
  )
    endArrival();
  render?.ingest(s);
  voyage.refresh(s);
  finder.refresh(s);
  rescue.refresh(s);
  skiffUI.refresh(s, event);
  coral.refresh(s, event);
  twinStatus(guide.twins, s, event, sound);
  foxStatus(guide, s, event, sound);
  if (!old && s) stopList();
  if (!s) list();
  if (next?.phase === "dive" && old?.phase !== "dive")
    $("stage").focus({ preventScroll: true });
}
async function enter(m, guided = null) {
  if (busy || s || $("pocket").open) return;
  sound.unlock();
  // A refused admission leaves a usable socket. The new button, not the
  // original socket's callback, owns the choice of solo course.
  guideOnEntry = guided;
  const token = ++intent;
  working(true);
  announce("Opening your logbook…");
  try {
    await loadScene();
    if (token !== intent) return;
    if (ws?.readyState === WebSocket.OPEN) {
      send(m);
      return;
    }
    const res = await fetch("./session", {
      method: "POST",
      credentials: "same-origin",
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) throw Error("Could not open the journal. Try again shortly.");
    if (token !== intent) return;
    const url = new URL("./socket", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    url.hash = "";
    url.search = "";
    const w = new WebSocket(url);
    ws = w;
    const timer = setTimeout(() => {
      if (w.readyState === WebSocket.CONNECTING) w.close();
    }, 9000);
    w.onopen = () => {
      clearTimeout(timer);
      if (ws === w) send(m);
    };
    w.onmessage = (e) => {
      if (ws !== w) return;
      const next = JSON.parse(e.data);
      working(false);
      if (next.error) {
        announce(next.error);
        if (!s) list();
        return;
      }
      if (next.type === "motion") {
        if (s)
          update({ ...s, crew: next.crew, beacon: next.beacon, now: next.now });
      } else {
        const first = !s && next.phase === "dive";
        update(next);
        if (first && guideOnEntry === "song") voyage.follow();
        if (first && guideOnEntry === "photo") finder.follow();
        if (first && guideOnEntry === "nets") rescue.follow();
        if (first && guideOnEntry === "stars") skiffUI.open();
        if (first && guideOnEntry === "bloom") coral.follow();
        if (first && guideOnEntry === "fox") voyage.fox();
        if (first && guideOnEntry === "twins") voyage.twins();
      }
    };
    w.onerror = () => {
      if (ws === w) announce("The harbor connection failed.");
    };
    w.onclose = () => {
      clearTimeout(timer);
      if (ws !== w) return;
      ws = null;
      working(false);
      update(null);
      announce(
        "Dive disconnected. Banked progress is saved; reopen the voyage to return.",
      );
    };
  } catch (e) {
    if (token !== intent) return;
    working(false);
    announce(e.message);
  }
}
function crossing() {
  if (guide.ferry.active) {
    guide.ferry.pause();
    announce("Crossing paused. Continue in Logbook.");
  } else {
    if (!guide.castOff(s)) return;
    finder.stow();
    sound.cue("launch");
    announce(
      guide.ferry.current
        ? "Follow the lights. Pulse within 6 m, then swim through the halo."
        : "Return to the mooring. Ring the bell to call the ferry home.",
    );
  }
  book.dismiss();
  hud.update(s);
  act("face");
}
function endArrival() {
  $("arrival").close();
  if (s?.phase === "dive") $("stage").focus({ preventScroll: true });
}
function arrival() {
  if (!guide.ferry.arrived || !s?.chapterDone || s.quest) return;
  input.clear();
  book.dismiss();
  finder.stow();
  $("arrival").showModal();
  hud.update(s);
  sound.cue("bank");
}
$("arrival").oncancel = (e) => {
  e.preventDefault();
  endArrival();
};
$("end-arrival").onclick = endArrival;
$("replay-arrival").onclick = arrival;
$("crossing").onclick = crossing;
const trailKey = "lantern-divers/guiding-lights";
try {
  $("path-lights").checked = localStorage.getItem(trailKey) !== "off";
} catch {}
$("path-lights").onchange = () => {
  try {
    localStorage.setItem(trailKey, $("path-lights").checked ? "on" : "off");
  } catch {}
};
function trial() {
  finder.stow();
  if (guide.run) {
    guide.cancel();
    announce("Starwake stopped.");
  } else if (guide.start(s)) {
    announce("Starwake · Swim to start. Light all seven gates in order.");
    sound.cue("launch");
  }
  book.dismiss();
  hud.update(s);
  act("face");
}
$("trial").onclick = trial;
$("atlas").addEventListener("toggle", () => {
  if ($("atlas").open && book.showing)
    $("atlas").scrollIntoView({ block: "nearest" });
});
$("species").onclick = (e) => {
  const button = e.target.closest("button[data-track]");
  if (!button) return;
  finder.stow();
  guide.track(
    guide.lead?.id === button.dataset.track ? null : button.dataset.track,
  );
  book.dismiss();
  hud.update(s);
  act("face");
};
let charge;
function feedback(s, old, event) {
  const me = s.crew.find((a) => a.slot === s.you),
    before =
      old?.phase === "dive" ? old.crew.find((a) => a.slot === s.you) : null;
  sound.depth(me.pos[1]);
  if (!before) {
    clearTimeout(charge);
    $("pulse").disabled = false;
    $("ping").disabled = false;
    sound.cue("launch");
    if (!s.quest && s.mode === "solo")
      announce(
        s.chapterDone
          ? guide.ferry.arrived
            ? "Welcome home. Sail again from Logbook or try Starwake."
            : "The harbor is lit. Guide the Night Ferry from the mooring."
          : s.next === d.requests[0].id
            ? "Take Mina’s request, then follow the lights."
            : "Welcome back. Your journal is safe.",
      );
    return;
  }
  if (me.warp !== before.warp) sound.cue("rescue");
  else if (s.profile.lens !== old.profile.lens) sound.cue("lens");
  else if (old.quest && !s.quest) {
    sound.cue("bank");
    const earned = s.profile.pearls - old.profile.pearls;
    announce(`${s.event.text}${earned ? `  +${earned} pearls` : ""}`);
  } else if (old.carrier === null && s.carrier !== null) sound.cue("cargo");
  else if (me.air < 25 && before.air >= 25) {
    announce("Low air! Follow the compass to breathe.");
    sound.cue("warning");
  } else if (me.air < 95 && airSource(d, me.pos) && !airSource(d, before.pos))
    sound.cue("air");
  if (event.echo) {
    if (event.recording) sound.playCall(event.recording.call);
    else sound.cue(event.discovery ? "discovery" : "echo");
    const mine = event.echo.by === s.you;
    if (mine) {
      clearTimeout(charge);
      $("pulse").disabled = $("ping").disabled = true;
      charge = setTimeout(() => {
        $("pulse").disabled = $("ping").disabled = false;
      }, 2450);
    }
    if (guide.fox.pinned && !s.quest && !finder.active) {
      if (mine && !event.fox) announce(guide.fox.describe(s));
      return;
    }
    if (guide.twins.pinned && !s.quest && !finder.active) {
      if (mine && !event.twin) announce(guide.twins.describe(s));
      return;
    }
    if (guide.ferry.active) {
      if (!event.lamp && !event.charged && mine)
        announce("Swim within 6 m of the next lantern, then pulse.");
    } else if (
      event.seed ||
      event.handoff != null ||
      (guide.bloom.pin && !s.quest)
    )
      return;
    else if (finder.active && !event.discovery && !event.recording) return;
    else if (event.recording) {
      const a = event.recording,
        who = mine ? "You" : `Diver ${event.echo.by + 1}`;
      const next = guide.song.pin;
      const tip =
        next && !s.quest
          ? `Next: ${next.name}. Tap the compass or press R.`
          : a.line;
      announce(`${who} recorded ${a.name}. ${tip}`);
    } else if (event.discovery)
      announce(
        `Field guide · ${event.discovery.name} charted! ${event.discovery.note}`,
      );
    else if (!mine) announce(`Diver ${event.echo.by + 1} sent a beacon.`);
    else if (!s.quest && guide.song.pin)
      announce("Follow the compass to the next call. Pulse within 3 m.");
    else if (!s.quest && guide.lead)
      announce(
        `${guide.lead.name} · Follow the compass. Pulse again within 3.4 m.`,
      );
    else announce("Lantern pulse · beacon lit for 8 s.");
  }
  if (event.lamp) {
    sound.cue("gate");
    announce(
      `${event.lamp.line} ${guide.ferry.current ? "Aim for the next light." : "Return to the dock."}`,
    );
  } else if (event.charged)
    announce("Light caught! Swim through the open halo.");
  else if (event.dimmed)
    announce("The lamp went dark. Pulse again — your other lights are safe.");
  if (event.finish) {
    sound.cue("bank");
    announce(
      `Starwake · ${seconds(event.finish)}${event.record ? " · New best!" : ""}`,
    );
  } else if (event.gate) sound.cue("gate");
  if (event.cancelled) announce("Back at the dock. Starwake stopped.");
}
$("foxfire").onclick = () => enter({ type: "solo" }, "fox");
$("twin-launch").onclick = () => enter({ type: "solo" }, "twins");
$("bloomtide").onclick = () => enter({ type: "solo" }, "bloom");
$("starfall").onclick = () => enter({ type: "solo" }, "stars");
$("ghost-nets").onclick = () => enter({ type: "solo" }, "nets");
$("whalesong").onclick = () => enter({ type: "solo" }, "song");
$("afterglow").onclick = () => enter({ type: "solo" }, "photo");
$("solo").onclick = () => enter({ type: "solo" });
$("create").onclick = () => enter({ type: "create" });
for (const [id, event] of [
  ["air-route", "air"],
  ["open-map", "map"],
  ["camera", "camera"],
  ["open-album", "album"],
  ["zoom", "zoom"],
  ["shutter", "shutter"],
  ["interact", "interact"],
  ["face", "face"],
  ["pulse", "ping"],
])
  bindDiveAction($(id), () => act(event));
for (const id of ["upgrade", "recall", "ping", "launch"])
  $(id).onclick = () => act(id);
$("cancel-crew").onclick = $("leave").onclick = () => {
  intent++;
  const w = ws;
  ws = null;
  w?.close();
  working(false);
  update(null);
  announce("Back ashore. Completed requests and lenses are saved.");
};
let timer, req;
const rows = new Map();
function stopList() {
  clearTimeout(timer);
  req?.abort();
  req = null;
}
async function list() {
  stopList();
  if (s || document.hidden) return;
  const c = new AbortController();
  req = c;
  let delay = 2600;
  const abort = setTimeout(() => c.abort(), 7000);
  try {
    const response = await fetch("./crews", {
      cache: "no-store",
      signal: c.signal,
    });
    if (!response.ok) throw Error();
    const { crews } = await response.json();
    if (c !== req || s) return;
    const ids = new Set(crews.map((r) => r.id));
    for (const [id, row] of rows)
      if (!ids.has(id)) {
        row.remove();
        rows.delete(id);
      }
    for (const crew of crews) {
      let row = rows.get(crew.id);
      if (!row) {
        row = document.createElement("li");
        row.className = "crew-row";
        const name = document.createElement("span"),
          n = document.createElement("small"),
          b = document.createElement("button");
        name.textContent = crew.name;
        b.textContent = "Join";
        b.setAttribute("aria-label", "Join " + crew.name);
        b.dataset.roomId = crew.id;
        b.onclick = () => enter({ type: "join", id: crew.id });
        b.disabled = busy;
        row.append(name, n, b);
        $("crews").append(row);
        rows.set(crew.id, row);
      }
      row.querySelector("small").textContent = `${crew.players}/4`;
    }
    text(
      "directory-note",
      crews.length
        ? "Pick a crew before it launches."
        : "No crews yet. Dive solo or create one.",
    );
  } catch {
    if (c === req) {
      rows.clear();
      $("crews").replaceChildren();
      text("directory-note", "The crew list could not load. Retrying…");
    }
    delay = 5500;
  } finally {
    clearTimeout(abort);
    if (c === req) {
      req = null;
      timer = setTimeout(list, delay);
    }
  }
}
const reef = pocketUI({ db: storage, guide, sound, ashore: () => !busy && !s });
window.addEventListener("storage", (event) => {
  if (s || (event.key && !event.key.startsWith("lantern-divers/"))) return;
  guide.refresh();
  pilot.shore();
  reef.refresh();
  voyage.refresh(null);
  finder.refresh(null);
  rescue.refresh(null);
  skiffUI.refresh(null);
  coral.refresh(null, {});
  twinStatus(guide.twins, null, {}, sound);
  foxStatus(guide, null, {}, sound);
});
document.addEventListener("visibilitychange", list);
update(null);
reef.arrival();
