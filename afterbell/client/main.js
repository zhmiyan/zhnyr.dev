import { mountShelves } from "./kiosk.js";
import { portrait } from "./passenger.js";
import { tip } from "../game/rescue.js";
import { records, mountPass } from "./pass.js";
import { challenges, earned } from "../game/stamps.js";
import { rules, ruleFor, timeLimit } from "../game/rules.js";
import { multiplier, chainWindow } from "../game/score.js";
import { skillFor } from "../game/skills.js";
import { species } from "../game/bestiary.js";
import { online } from "./online.js";
import { buy, canBuy, canAffordAnother, leaveShop } from "../game/fares.js";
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
const book = records();
const shelves = mountShelves($("shelves"), $("tools"));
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
let crew = null,
  localPause = false,
  ready = null,
  directoryEpoch = 0;
try {
  muted = localStorage.getItem("afterbell:muted") === "yes";
} catch {}
function store(k, v) {
  try {
    localStorage.setItem("afterbell:" + k, v);
  } catch {}
}
for (const l of Object.values(lines)) $("line").add(new Option(l.name, l.id));
for (const l of Object.values(lines)) {
  const stop = document.createElement("li");
  stop.dataset.stop = l.id;
  stop.textContent = l.name;
  $("itinerary").append(stop);
}
for (const rule of Object.values(rules))
  $("rule").add(new Option(`${rule.name} · ×${rule.score}`, rule.id));
function ruleLabel() {
  const rule = ruleFor($("rule").value),
    limit = timeLimit(stationFor($("line").value), rule);
  set(
    "rule-hint",
    limit
      ? `Board in ${limit}s. The clock stops for gear and shopping.`
      : rule.detail,
  );
}
$("rule").onchange = ruleLabel;
function lineLabel() {
  ruleLabel();
  const l = stationFor($("line").value);
  set("line-hint", `${l.route.length} bells · ${l.brief}`);
  for (const el of $("itinerary").children) {
    if (el.dataset.stop === l.id) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
  }
  best = book.read(l.id).best;
  prefs();
}
mountPass(book, (id) => {
  $("line").value = id;
  lineLabel();
  $("start").focus();
});
$("line").onchange = lineLabel;
lineLabel();
for (const [id, r] of Object.entries(classes))
  $("role").add(new Option(r.name, id));
try {
  $("role").value = roleId(localStorage.getItem("afterbell:role"));
} catch {}
function roleLabel() {
  const id = $("role").value,
    skill = skillFor(id);
  set(
    "role-hint",
    `${classes[id].hint} · ${skill.name} (${skill.cooldown}s) — ${skill.detail}`,
  );
}
roleLabel();
$("role").onchange = () => {
  roleLabel();
  store("role", $("role").value);
};
const active = () => mode === "play";
function instructions() {
  return touch
    ? "Move with the stick. Tap Dash, hold Swing or tap your skill."
    : "WASD / arrows move · Space / Shift dash · Hold J or click to swing · E skill";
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
  skill: $("skill"),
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
  set(
    "record",
    best && mode !== "lobby"
      ? (crew ? "Crew best " : "Best ") + best.toFixed(1) + "s"
      : "",
  );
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
  lobby: [
    "MOTHLINE DEPOT · ONLINE",
    "Open crews",
    "2–4 keepers",
    "Choose your class. Join a crew under its host’s rule, or create your own.",
  ],
  waiting: [
    "MOTHLINE DEPOT · WAITING",
    "Crew platform",
    "Waiting for the train",
    "The host can launch with two to four keepers.",
  ],
  shop: [
    "SECOND BELL · KIOSK",
    "Fare shop",
    "Spend your brass fares",
    "Shelf numbers show how many tools you can afford.",
  ],
  menu: [
    "WHISKER LINE · APRICOT CAFÉ",
    "Afterbell",
    "The last tram",
    "Dash through gold rings. Deliver notes to bells. Visit a kitten on the way to bring it aboard!",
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
    "Pick one free item from any shelf for this shift.",
  ],
  won: [
    "SERVICE RESTORED",
    "All aboard!",
    "The last tram made it",
    "All the bells are ringing. The driver swings the doors open and saves you the warm seat.",
  ],
  lost: [
    "END OF THE LINE",
    "Shift over",
    "The platform fell silent",
    "Step out of coral circles and lanes. Swing early to interrupt a moth, or dash through the hit.",
  ],
};
function sheet(m) {
  mode = m;
  input.reset();
  carry = 0;
  cancelAnimationFrame(raf);
  raf = 0;
  const menu = m === "menu";
  $("sheet").dataset.mode = m;
  $("sheet").scrollTop = 0;
  show("pass-open", menu);
  show("pet-ticket", false);
  if (s?.rescue?.safe && ["won", "choice", "shop"].includes(m)) {
    const pet = stationFor(s.line).stray;
    if (m === "won" || s.clock === s.rescue.at) {
      show("pet-ticket", true);
      $("pet-portrait").src = portrait(pet);
      set(
        "pet-name",
        `${pet.name} ${m === "won" ? "aboard!" : "is safe!"} · +${s.rescue.points} pts`,
      );
      set(
        "pet-note",
        m === "won"
          ? pet.story
          : `+${tip} fares · Board to save this passenger.`,
      );
    }
  }
  show("earned", m === "won");
  show("results", m === "won" || m === "lost");
  if (m === "won" || m === "lost") {
    const prior = book.read(s.line, !!crew).score,
      bonus = s.result
        ? ` · +${s.result.board} board, +${s.result.time} time`
        : "";
    set(
      "results",
      `${ruleFor(s.rule).name} · ${s.score.toLocaleString("en-US")} pts · best chain ${s.bestChain}${bonus}` +
        (m === "won" && s.score > prior ? " · new best!" : ""),
    );
  }
  if (m === "won") {
    best = book.save(s).best;
    const text = challenges(stationFor(s.line));
    set(
      "earned",
      `${crew ? "Crew" : "Solo"} stamps · ` +
        earned(s)
          .map((k) => text[k])
          .join(" · "),
    );
  }
  show("setup", menu || m === "lobby");
  show("depot", m === "lobby" || m === "waiting");
  show("create", m === "lobby");
  show("refresh", m === "lobby");
  show("launch", m === "waiting" && isHost());
  show("leave-crew", m === "waiting");
  show("rooms", m === "lobby");
  show("cover", menu || m === "lobby" || m === "waiting");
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
  set(
    "story",
    m === "paused" && crew
      ? "Your controls are paused. Your crew’s shift keeps running."
      : m === "choice" && crew
        ? "The crew gets one free upgrade. The host chooses for everyone."
        : story,
  );
  if (m === "lost" && s.expired) {
    set("subtitle", "The tram left without you");
    set(
      "story",
      `You had ${s.deadline}s to board. Try taking a shorter route or dashing again while carrying a note.`,
    );
  }
  const extra =
    m === "choice"
      ? "The platform waits while you choose."
      : m === "won" || m === "lost"
        ? `${s.lit}/${stationFor(s.line).route.length} bells · ${s.swats} moths shooed · ${s.clock.toFixed(1)}s`
        : instructions();
  if (m === "paused") {
    const skill = skillFor(s.p.role);
    set("subtitle", `${classes[s.p.role].name} · ${skill.name}`);
    set("guide-copy", `${skill.detail} ${extra}`);
    if (s.gear.length)
      set(
        "story",
        (crew ? "Crew clock running. " : "") +
          "Equipped: " +
          s.gear
            .map(
              (id) =>
                upgrades[id].title +
                (id === "nine" && !s.p.spare ? " (spent)" : ""),
            )
            .join(" · "),
      );
    set("eyebrow", `${ruleFor(s.rule).name} · ×${ruleFor(s.rule).score} score`);
  } else set("guide-copy", extra);
  for (const [id, yes] of Object.entries({
    start: menu,
    "co-op": menu,
    next: m === "won" && !!nextLine(s?.line) && (!crew || isHost()),
    resume: m === "paused",
    restart: crew
      ? ["won", "lost"].includes(m) && isHost()
      : ["paused", "won", "lost"].includes(m),
    menu:
      ["lobby", "paused", "won", "lost"].includes(m) ||
      (!!crew && ["shop", "choice"].includes(m)),
    tools: m === "choice" || m === "shop",
    shelves: m === "choice" || m === "shop",
    checkout: m === "shop",
    "leave-shop": m === "shop" && (!crew || isHost()),
  }))
    show(id, yes);
  set("menu", crew ? "Leave crew" : "Main menu");
  if (m === "waiting" && crew) {
    $("depot").dataset.room = crew.id;
    $("launch").disabled = crew.seats.length < 2;
    set("depot-note", roster());
    const rule = ruleFor(crew.rule);
    set("guide-copy", `${rule.name} · ×${rule.score} points. ${rule.detail}`);
  }
  if (m === "shop" || m === "choice") displayTools(m, null, true);
  prefs();
  if (!menu && m !== "lobby" && m !== "waiting")
    $(
      m === "paused"
        ? "resume"
        : m === "choice"
          ? "shelf-charms"
          : m === "shop"
            ? "leave-shop"
            : "restart",
    ).focus({
      preventScroll: true,
    });
}
function playing() {
  mode = "play";
  localPause = false;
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
async function ensureView() {
  if (view) return;
  if (ready) return ready;
  ready = (async () => {
    if (!view) {
      try {
        const { makeStage } = await import("./stage.js");
        view = makeStage($("world")) ?? paperStage($("world"));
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
  })();
  try {
    await ready;
  } finally {
    ready = null;
  }
}
async function start() {
  if (boot) return;
  boot = true;
  $("start").disabled = true;
  set("announce", "Opening the platform");
  try {
    snd.enable(!muted);
    await ensureView();
    s = newShift({
      role: $("role").value,
      line: $("line").value,
      rule: $("rule").value,
    });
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
$("start").onclick = start;
$("restart").onclick = () => {
  if (crew) {
    net.send({ type: "again" });
    return;
  }
  start();
};
$("next").onclick = () => {
  if (crew) {
    net.send({ type: "next" });
    return;
  }
  const id = nextLine(s?.line);
  if (s?.phase !== "won" || !id) return;
  $("line").value = id;
  lineLabel();
  start();
};
$("menu").onclick = () => exitToMenu();
$("resume").onclick = () => playing();
function flipPause(code) {
  if (mode === "shop" && code === "Escape") return continueShift();
  if (active()) {
    if (crew) {
      net.neutral();
      localPause = true;
    }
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
function displayTools(m, receipt = null, reset = false) {
  shelves(s, { reset, advance: !!receipt });
  if (m === "shop") {
    const balance = `${s.fares} ${s.fares === 1 ? "fare" : "fares"}`;
    set("guide-copy", balance + " available");
    const equipped =
      receipt && Object.hasOwn(upgrades, receipt)
        ? upgrades[receipt].title + " equipped. "
        : "";
    set(
      "shop-status",
      equipped +
        (crew && !isHost()
          ? "Waiting for the host to continue."
          : receipt
            ? balance + " left."
            : "No purchase required."),
    );
  }
  if (crew && !isHost())
    set("guide-copy", "Waiting for the host · " + s.fares + " shared fares");
  for (const [id, t] of Object.entries(upgrades)) {
    const b = $(id),
      owned = s.gear.includes(id);
    b.disabled =
      (!!crew && !isHost()) || (m === "shop" ? !canBuy(s, id) : owned);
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
    if (crew) {
      if (isHost()) net.send({ type: mode === "choice" ? "pick" : "buy", id });
      return;
    }
    if (mode === "choice" && choose(s, id)) playing();
    else if (mode === "shop" && buy(s, id)) afterPurchase(id);
  };
  $("tools").append(b);
}
// In a crew the server still owns both transactions; only a confirmed purchase can advance the host.
function continueShift() {
  if (mode !== "shop" || s?.phase !== "shop") return false;
  if (crew) return isHost() && net.send({ type: "continue" });
  if (!leaveShop(s)) return false;
  playing();
  return true;
}
function afterPurchase(id) {
  displayTools("shop", id);
  if (crew && !isHost()) return;
  if (!canAffordAnother(s)) {
    continueShift();
    return;
  }
  $("leave-shop").focus({ preventScroll: true });
}
$("leave-shop").onclick = continueShift;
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
  const skill = skillFor(s.p.role),
    left = Math.ceil(s.p.skillCool);
  show("skill", s.phase === "play");
  $("skill").disabled = !s.p.hp || left > 0;
  $("skill").title = skill.detail;
  set("skill-name", skill.name);
  set(
    "skill-state",
    !s.p.hp ? "Down" : left ? `${left}s` : touch ? "Ready" : "E · Ready",
  );
  set("line-label", stationFor(s.line).name.toUpperCase());
  set("fares", s.fares + " fares");
  const night = ruleFor(s.rule),
    leftOnClock = Math.max(0, Math.ceil(s.deadline - s.clock));
  show("night", s.rule !== "standard");
  set(
    "night",
    s.deadline
      ? `${night.name} · ${leftOnClock}s`
      : `${night.name} · ×${night.score}`,
  );
  $("night").classList.toggle("urgent", !!s.deadline && leftOnClock <= 5);
  show("crew-state", !!crew);
  if (crew) set("crew-state", crew.seats.length + " keepers · You: " + s.you);
  const boss = s.enemies.find((e) => e.boss);
  show("guardian", !!boss);
  if (boss) set("guardian", `${species[boss.kind].name} · ${boss.hp} HP`);
  set("count", `${s.lit} / ${stationFor(s.line).route.length} bells`);
  set("score", s.score.toLocaleString("en-US") + " pts");
  const running = s.chain > 0 && s.phase === "play";
  show("chain", running);
  show("track", running);
  $("hud").classList.toggle("hurt", s.clock - s.p.hitAt < 0.45);
  if (running) {
    $("decay").style.transform =
      `scaleX(${Math.max(0, s.chainLeft / chainWindow)})`;
    set("chain", `×${multiplier(s)} · ${s.chain} chain`);
    $("chain").dataset.up = multiplier(s) > 1 ? "yes" : "no";
  }
  set("hearts", "♥".repeat(s.p.hp) + "♡".repeat(s.p.stats.maxHp - s.p.hp));
  $("hearts").setAttribute("aria-label", s.p.hp + " hearts");
  set("goal", g.text);
  set(
    "detail",
    s.phase === "boarding"
      ? crew
        ? "All standing keepers to the doors"
        : "Walk to the open doors"
      : s.note
        ? "Walk into the marked bell"
        : s.p.cool > 0.05
          ? "Dash recharging…"
          : `${touch ? "Tap Dash" : "Press Space"} as the ring reaches your feet`,
  );
  if (
    !s.note &&
    !g.timing &&
    s.phase === "play" &&
    s.clock - s.p.droppedAt < 1.6
  )
    set("detail", "Note dropped · catch a new wave");
  $("hud").classList.toggle("timing", g.timing);
  $("dash").classList.toggle("ready", s.p.cool < 0.05);
  const r = s.rescue,
    pet = stationFor(s.line).stray;
  const waiting = !!(r && !r.safe && r.lead === null && s.phase === "play");
  show("cat-marker", waiting);
  if (waiting) {
    const arrow = pin("cat-marker", view.project(pet.x, pet.z, 1.8));
    set("cat-marker", arrow + pet.name + (s.note ? " ♥" : " ♪"));
  }
  if (r && s.phase === "play" && !g.timing) {
    if (r.safe && s.clock - r.at < 2)
      set("detail", `${pet.name} safe · +${r.points} pts · +${tip} fares`);
    else if (!r.safe && r.lead !== null)
      set(
        "detail",
        `${pet.name} follows ${r.lead === (s.you ?? 0) ? "you" : "keeper " + r.lead} · Ring a bell`,
      );
    else if (waiting && s.clock < r.shyUntil && !night.fragile)
      set("detail", `${pet.name} ran back · Try again`);
    else if (waiting && s.note)
      set("detail", `Optional: visit ${pet.name} first`);
  }
  if (s.clock - s.p.savedAt < 1.6 && !g.timing)
    set(
      "detail",
      s.p.droppedAt === s.p.savedAt
        ? "Nine lives! Note dropped"
        : "Nine lives! Last heart saved",
    );
  const helping = s.p.hp === 0 || s.peers?.some((a) => a.p.hp === 0);
  if (helping)
    set(
      "detail",
      s.p.hp === 0
        ? "A teammate can help you back up"
        : "Stand close for a moment",
    );
  const dir = pin("beacon", view.project(g.target.x, g.target.z, 1.8));
  set(
    "beacon",
    dir +
      (helping
        ? "♥ REVIVE"
        : s.phase === "boarding"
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
  if (crew) {
    net.input(input.sample(), now);
    view.render(net.pose(s, now), ms);
    paint();
    raf = requestAnimationFrame(frame);
    return;
  }
  carry += Math.min(ms / 1000, 0.15);
  const step = 1 / 60;
  while (carry >= step) {
    tick(s, input.sample(), step);
    carry -= step;
    for (const ev of s.events) snd.play(ev, s.lit, s.line);
    s.events.length = 0;
    if (!["play", "boarding"].includes(s.phase)) break;
  }
  view.render(s, ms);
  paint();
  if (!["play", "boarding"].includes(s.phase)) {
    sheet(s.phase);
    return;
  }
  raf = requestAnimationFrame(frame);
}
function suspend() {
  if (active()) {
    if (crew) {
      localPause = true;
      net.neutral();
    }
    sheet("paused");
  }
}
window.addEventListener("blur", suspend);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspend();
});
window.addEventListener("pagehide", () => {
  suspend();
  net.disconnect();
});
function isHost() {
  return !!crew && crew.host === crew.you;
}
function roster() {
  return crew
    ? "Crew " +
        crew.id +
        " · " +
        stationFor(crew.line).name +
        " · " +
        ruleFor(crew.rule).name +
        " · " +
        crew.seats
          .map(
            (v) =>
              classes[v.role].name +
              (v.slot === crew.you ? " (you)" : "") +
              (v.slot === crew.host ? " ★" : ""),
          )
          .join(", ")
    : "";
}
function exitToMenu(note = "") {
  directoryEpoch++;
  net.disconnect();
  crew = null;
  localPause = false;
  s = null;
  delete $("depot").dataset.room;
  lineLabel();
  sheet("menu");
  if (note) set("guide-copy", note);
}
async function refresh() {
  const n = ++directoryEpoch;
  set("depot-note", "Looking for crews…");
  try {
    const list = await net.list();
    if (n !== directoryEpoch || mode !== "lobby") return;
    $("rooms").replaceChildren();
    set(
      "depot-note",
      list.length
        ? "Waiting crews"
        : "No crew is waiting yet. Create the first one.",
    );
    for (const r of list) {
      const b = document.createElement("button");
      b.dataset.join = r.id;
      b.textContent = `Join ${stationFor(r.line).name} · ${ruleFor(r.rule).name} · ${r.count}/4 · ${r.id}`;
      b.onclick = () => enter({ type: "join", id: r.id });
      $("rooms").append(b);
    }
  } catch {
    if (n === directoryEpoch && mode === "lobby")
      set("depot-note", "Depot unavailable. Retry or play solo.");
  }
}
function enter(intent) {
  snd.enable(!muted);
  directoryEpoch++;
  set("depot-note", "Connecting…");
  net.connect({
    ...intent,
    role: $("role").value,
    line: $("line").value,
    rule: $("rule").value,
  });
}
async function receive(m) {
  if (!crew || !m.state) return;
  net.remember(s?.peers ? s : null);
  s = m.state;
  crew.host = m.host;
  try {
    await ensureView();
  } catch {
    exitToMenu("The platform could not open.");
    return;
  }
  if (!crew || !s) return;
  for (const ev of m.events || []) snd.play(ev, s.lit, s.line);
  const activePhase = s.phase === "play" || s.phase === "boarding";
  if (activePhase) {
    if (localPause && mode === "paused") return;
    if (!active()) playing();
  } else {
    localPause = false;
    if (mode !== s.phase) {
      view.render(s, 0);
      sheet(s.phase);
    } else if (mode === "choice" || mode === "shop") {
      show("leave-shop", mode === "shop" && isHost());
      if (mode === "shop" && m.events?.includes("purchase") && s === m.state)
        afterPurchase(s.gear.at(-1));
      else displayTools(mode);
    }
  }
}
const net = online({
  room(m) {
    crew = m;
    $("line").value = m.line;
    $("rule").value = m.rule;
    best = book.read(m.line, true).best;
    if (!m.playing) sheet("waiting");
    else if (!active() && mode !== "waiting") sheet(mode);
  },
  frame: receive,
  notice(text) {
    set("depot-note", text);
  },
  end: (text) => exitToMenu(text),
});
$("co-op").onclick = () => {
  sheet("lobby");
  refresh();
};
$("refresh").onclick = refresh;
$("create").onclick = () => enter({ type: "create" });
$("launch").onclick = () => net.send({ type: "launch" });
$("leave-crew").onclick = () => exitToMenu();
setInterval(() => {
  if (mode === "lobby" && !document.hidden) refresh();
}, 4500);
sheet("menu");
