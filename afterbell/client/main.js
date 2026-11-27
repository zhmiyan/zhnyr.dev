import { buy, leaveShop } from "../game/fares.js";
import { newShift, tick, choose } from "../game/shift.js";
import { classes, roleId, upgrades } from "../game/loadout.js";
import { guide } from "../game/guide.js";
import { lines, stationFor, nextLine, limit } from "../game/station.js";
import { controls } from "./input.js";
import { stationAudio } from "./audio.js";
import { paperStage } from "./paper.js";
const $ = (id) => document.getElementById(id),
  set = (id, v) => {
    if ($(id).textContent !== v) $(id).textContent = v;
  };
const show = (id, v) => ($(id).hidden = !v);
const snd = stationAudio();
let s = null,
  view = null,
  mode = "menu",
  raf = 0,
  prev = 0,
  carry = 0,
  touch = matchMedia("(pointer:coarse)").matches,
  muted = false,
  best = 0,
  boot = false;
try {
  muted = localStorage.getItem("afterbell:muted") === "yes";
  best = Math.max(0, Number(localStorage.getItem("afterbell:best")) || 0);
} catch {}
function store(k, v) {
  try {
    localStorage.setItem("afterbell:" + k, v);
  } catch {}
}
for (const l of Object.values(lines)) $("line").add(new Option(l.name, l.id));
function lineLabel() {
  const l = stationFor($("line").value);
  set("line-hint", l.brief);
  try {
    best =
      Number(
        localStorage.getItem(
          "afterbell:best" + (l.id === "mothline" ? "" : ":" + l.id),
        ),
      ) || 0;
  } catch {
    best = 0;
  }
  prefs();
}
$("line").onchange = lineLabel;
lineLabel();
for (const [id, r] of Object.entries(classes))
  $("role").add(new Option(r.name, id));
try {
  $("role").value = roleId(localStorage.getItem("afterbell:role"));
} catch {}
function roleLabel() {
  set("role-hint", classes[$("role").value].hint);
}
roleLabel();
$("role").onchange = () => {
  roleLabel();
  store("role", $("role").value);
};
const active = () => mode === "play";
function instructions() {
  return touch
    ? "Left thumb moves. Tap Dash to catch a ring; hold Swing to shoo moths."
    : "WASD or arrows to move. Space or Shift to dash. Hold J or the left mouse button to swing.";
}
function enableTouch() {
  touch = true;
  $("field").classList.add("touch");
  if (mode === "menu") set("guide-copy", instructions());
}
const input = controls({
  surface: $("world"),
  stick: $("stick"),
  dash: $("dash"),
  swing: $("swat"),
  active,
  pause: flipPause,
  touch: enableTouch,
});
if (touch) enableTouch();
function prefs() {
  set("sound", muted ? "Sound: off" : "Sound: on");
  $("sound").setAttribute("aria-pressed", String(!muted));
  const supports = !!(
    document.fullscreenEnabled && document.documentElement.requestFullscreen
  );
  show("full", supports);
  set("full", document.fullscreenElement ? "Exit fullscreen" : "Fullscreen");
  set("record", best ? "Best " + best.toFixed(1) + "s" : "");
}
prefs();
snd.enable(
  !muted && !document.hidden && navigator.userActivation?.isActive === true,
);
$("sound").onclick = () => {
  muted = !muted;
  store("muted", muted ? "yes" : "no");
  snd.enable(!muted);
  if (!muted) snd.play("catch", 0);
  prefs();
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    set("announce", "Fullscreen is not available here.");
  }
  prefs();
};
document.addEventListener("fullscreenchange", prefs);
const titleCopy = {
  shop: [
    "SECOND BELL · KIOSK",
    "Fare shop",
    "Spend your brass fares",
    "Choose more gear or keep walking. Bells pay 2 fares; moths leave extras on the floor.",
  ],
  menu: [
    "PLATFORM KEEPER · SOLO",
    "Afterbell",
    "The last tram",
    "The night tram has lost its way. Dash through a gold sound wave to catch its note. Carry notes to three station bells to call it home.",
  ],
  paused: [
    "OFF DUTY FOR A MOMENT",
    "Paused",
    "Night shift",
    "Your shift is paused, including the moths.",
  ],
  choice: [
    "COPPER STEPS IS AWAKE",
    "Keeper’s kit",
    "Choose one upgrade",
    "A compartment opens inside the first bell. Take one tool for the rest of this shift.",
  ],
  won: [
    "SERVICE RESTORED",
    "All aboard!",
    "The last tram made it",
    "Three bells are ringing. The driver swings the doors open and saves you the warm seat.",
  ],
  lost: [
    "END OF THE LINE",
    "Shift over",
    "The platform fell silent",
    "The moths got past your fork. Their coral ring appears just before they lunge. Swing early or dash through them.",
  ],
};
function sheet(m) {
  mode = m;
  input.reset();
  carry = 0;
  cancelAnimationFrame(raf);
  raf = 0;
  const menu = m === "menu";
  show("setup", menu);
  show("cover", menu);
  show("sheet", true);
  show("hud", false);
  show("marks", false);
  $("hud").classList.remove("timing");
  const [eye, title, sub, story] = titleCopy[m];
  set(
    "eyebrow",
    m === "choice"
      ? stationFor(s.line).route[0].name.toUpperCase() + " IS AWAKE"
      : eye,
  );
  set("title", title);
  set("subtitle", sub);
  set("story", story);
  const extra =
    m === "choice"
      ? "The platform waits while you choose."
      : m === "won" || m === "lost"
        ? `${s.lit}/3 bells · ${s.swats} moths shooed · ${s.clock.toFixed(1)}s`
        : instructions();
  set("guide-copy", extra);
  for (const [id, yes] of Object.entries({
    start: menu,
    next: m === "won" && !!nextLine(s?.line),
    resume: m === "paused",
    restart: ["paused", "won", "lost"].includes(m),
    menu: ["paused", "won", "lost"].includes(m),
    tools: m === "choice" || m === "shop",
    "leave-shop": m === "shop",
  }))
    show(id, yes);
  if (m === "shop" || m === "choice") displayTools(m);
  prefs();
  if (!menu)
    $(
      m === "paused"
        ? "resume"
        : m === "choice"
          ? "stride"
          : m === "shop"
            ? "leave-shop"
            : "restart",
    ).focus({
      preventScroll: true,
    });
}
function playing() {
  mode = "play";
  input.reset();
  show("sheet", false);
  show("cover", false);
  show("marks", true);
  show("hud", true);
  $("field").tabIndex = -1;
  $("field").focus({ preventScroll: true });
  view.render(s, 0);
  paint();
  prev = performance.now();
  carry = 0;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}
async function start() {
  if (boot) return;
  boot = true;
  $("start").disabled = true;
  set("announce", "Opening the platform");
  try {
    snd.enable(!muted);
    if (!view) {
      try {
        const { makeStage } = await import("./stage.js");
        view = makeStage($("world"));
      } catch {
        view = paperStage($("world"));
      }
      const c = $("world").querySelector("canvas");
      c.setAttribute(
        "aria-label",
        view.mode === "3D" ? "3D tram platform" : "Illustrated tram platform",
      );
      if (view.mode === "3D")
        c.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          if (active()) sheet("paused");
          view = paperStage($("world"));
          set(
            "announce",
            "Switched to the illustrated platform. Your shift is safe.",
          );
        });
    }
    s = newShift({ role: $("role").value, line: $("line").value });
    playing();
    set(
      "announce",
      view.mode === "paper"
        ? "Playing in illustrated mode."
        : "Night shift started.",
    );
  } catch {
    sheet("menu");
    set("guide-copy", "The platform could not open. Reload to try again.");
  } finally {
    boot = false;
    $("start").disabled = false;
  }
}
$("start").onclick = $("restart").onclick = start;
$("next").onclick = () => {
  const id = nextLine(s?.line);
  if (s?.phase !== "won" || !id) return;
  $("line").value = id;
  lineLabel();
  start();
};
$("menu").onclick = () => sheet("menu");
$("resume").onclick = () => playing();
function flipPause() {
  if (active()) {
    sheet("paused");
    return true;
  }
  if (mode === "paused") {
    playing();
    return true;
  }
  return false;
}
$("pause").onclick = flipPause;
function displayTools(m) {
  if (m === "shop") set("guide-copy", s.fares + " fares available");
  for (const [id, t] of Object.entries(upgrades)) {
    const b = $(id),
      owned = s.gear.includes(id);
    b.disabled = owned || (m === "shop" && s.fares < t.price);
    b.querySelector("small").textContent =
      (m === "shop" ? (owned ? "Owned · " : t.price + " fares · ") : "") +
      t.detail;
  }
}
for (const [id, t] of Object.entries(upgrades)) {
  const b = document.createElement("button"),
    d = document.createElement("small");
  b.id = id;
  b.className = "option";
  b.textContent = t.title + " ";
  b.append(d);
  b.onclick = () => {
    if (mode === "choice" && choose(s, id)) playing();
    else if (mode === "shop" && buy(s, id)) displayTools("shop");
  };
  $("tools").append(b);
}
$("leave-shop").onclick = () => {
  if (leaveShop(s)) playing();
};
function pin(id, v) {
  const e = $(id),
    w = innerWidth,
    h = innerHeight;
  const x = limit(v.x, 38, w - 38),
    y = limit(v.y, 35, h - 26);
  e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
  return v.x < 38 ? "← " : v.x > w - 38 ? "→ " : "";
}
function paint() {
  const g = guide(s),
    b = stationFor(s.line).route[s.lit];
  set("line-label", stationFor(s.line).name.toUpperCase());
  set("fares", s.fares + " fares");
  set("count", `${s.lit} / 3 bells`);
  set("hearts", "♥".repeat(s.p.hp) + "♡".repeat(s.p.stats.maxHp - s.p.hp));
  $("hearts").setAttribute("aria-label", s.p.hp + " hearts");
  set("goal", g.text);
  set(
    "detail",
    s.phase === "boarding"
      ? "Walk to the open doors"
      : s.note
        ? "Walk into the marked bell"
        : s.p.cool > 0.05
          ? "Dash recharging…"
          : `${touch ? "Tap Dash" : "Press Space"} as the ring reaches your feet`,
  );
  $("hud").classList.toggle("timing", g.timing);
  $("dash").classList.toggle("ready", s.p.cool < 0.05);
  const dir = pin("beacon", view.project(g.target.x, g.target.z, 1.8));
  set(
    "beacon",
    dir +
      (s.phase === "boarding"
        ? "▼ BOARD"
        : s.note
          ? "▼ " + b.short.toUpperCase()
          : "♪ WAVE SOURCE"),
  );
  pin("keeper", view.project(s.p.x, s.p.z, 1.8));
}
function frame(now) {
  raf = 0;
  if (!active()) return;
  const ms = Math.max(0, now - prev);
  prev = now;
  carry += Math.min(ms / 1000, 0.15);
  const step = 1 / 60;
  while (carry >= step) {
    tick(s, input.sample(), step);
    carry -= step;
    for (const ev of s.events) snd.play(ev, s.lit);
    s.events.length = 0;
    if (!["play", "boarding"].includes(s.phase)) break;
  }
  view.render(s, ms);
  paint();
  if (!["play", "boarding"].includes(s.phase)) {
    if (s.phase === "won" && (!best || s.clock < best)) {
      best = s.clock;
      store("best" + (s.line === "mothline" ? "" : ":" + s.line), best);
    }
    sheet(s.phase);
    return;
  }
  raf = requestAnimationFrame(frame);
}
function suspend() {
  if (active()) sheet("paused");
}
window.addEventListener("blur", suspend);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspend();
});
window.addEventListener("pagehide", suspend);
sheet("menu");
