import { pairs, readyPair, activePairs } from "../game/workshop.js";
import { jobs, actions, currentClue } from "../game/club.js";
import { clueHeight } from "./paws.js";
import { jobReceipt } from "./club.js";
import { bank, choosing, lastStop } from "../game/overtime.js";
import { rewards } from "./purse.js";
import { clockHUD, shiftGuide, showVotes, shiftReceipt } from "./overtime.js";
import { lightHUD, lightSlip } from "./fireflies.js";
import { mailHUD, mailReceipt } from "./postbag.js";
import { mountSignals, charge } from "./signals.js";
import { masks, guardian } from "../game/duel.js";
import { depart, onward, destination, tours, parFor } from "../game/express.js";
import { comparison } from "./recap.js";
import { pathFor, receipt, paintPreview } from "./board.js";
import { favorites, preview } from "./pins.js";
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
import { tick, choose } from "../game/shift.js";
import { classes, roleId, upgrades } from "../game/loadout.js";
import { guide } from "../game/guide.js";
import { lines, stationFor, limit } from "../game/station.js";
import { controls } from "./input.js";
import { stationAudio } from "./audio.js";
import { paperStage } from "./paper.js";
const $ = (id) => document.getElementById(id),
  set = (id, v) => {
    if ($(id).textContent !== v) $(id).textContent = v;
  };
const show = (id, v) => ($(id).hidden = !v);
const snd = stationAudio();
const signals = mountSignals($, set);
const book = records();
let colors;
function updatePaint() {
  const id = book.paint();
  colors = tours[id] ?? rewards[id];
  paintPreview(id);
  view?.paint?.(colors);
  view?.trail?.(jobs[book.trail()]);
}

const pins = favorites();
const shelves = mountShelves($("shelves"), $("tools"), pins);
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
for (const [id, tour] of Object.entries(tours))
  $("tour").add(new Option(tour.name, id));
$("tour").value = "firefly";
const selectedTour = () => ($("tour").hidden ? "" : $("tour").value);
let selectedJob = "",
  overtime = false;
function service(id, job = "", extra = false) {
  overtime = extra === true;
  show("ot-start", overtime);
  for (const k of [
    "trip-label",
    "line-hint",
    "rule-label",
    "rule",
    "rule-hint",
  ])
    show(k, !overtime);
  selectedJob =
    !id && book.invited(job) && jobs[job].line === $("line").value ? job : "";
  show("line", !id && !overtime);
  show("tour", !!id);
  const rush = !!tours[id]?.duel;
  for (const key of ["local", "service", "rush", "overtime"])
    $(key).setAttribute(
      "aria-pressed",
      String(
        key ===
          (overtime ? "overtime" : !id ? "local" : rush ? "rush" : "service"),
      ),
    );
  if (id) $("tour").value = id;
  set("trip-label", !id ? "Station" : rush ? "Boss ticket" : "Ticket");
  $("trip-label").htmlFor = id ? "tour" : "line";
  lineLabel();
}
$("overtime").onclick = () => service("", "", true);
$("local").onclick = () => service("");
$("service").onclick = () =>
  service(tours[$("tour").value].duel ? "firefly" : $("tour").value);
$("rush").onclick = () => service("curtain");
$("tour").onchange = () => service($("tour").value);
for (const rule of Object.values(rules))
  $("rule").add(new Option(`${rule.name} · ×${rule.score}`, rule.id));
function ruleLabel() {
  const rule = ruleFor($("rule").value),
    tour = tours[selectedTour()],
    limit = timeLimit(stationFor(tour?.stops[0] ?? $("line").value), rule);
  set(
    "rule-hint",
    limit
      ? tour
        ? `Board in ${tour.stops.map((k) => timeLimit(stationFor(k), rule)).join(" / ")}s. Shops pause time.`
        : `Board in ${limit}s. The clock stops for gear and shopping.`
      : rule.detail,
  );
}
$("rule").onchange = ruleLabel;
function lineLabel() {
  ruleLabel();
  const tour = tours[selectedTour()],
    l = stationFor($("line").value);
  show("job-stub", !!selectedJob);
  if (selectedJob) {
    const j = jobs[selectedJob];
    set("job-label", `${lines[selectedJob].stray.name} · ${j.title}`);
    set(
      "job-help",
      `Follow the mint circles before the last bell. Board for ${j.trail} prints.`,
    );
  }
  show("itinerary", !tour && !selectedJob && !overtime);
  if (overtime) shiftGuide($, book);
  set(
    "line-hint",
    tour
      ? pathFor(tour) + ` · ${parFor(tour)}s`
      : `${l.route.length} bells · ${l.brief}`,
  );
  if (mode === "menu") serviceStory();
  for (const el of $("itinerary").children) {
    if (el.dataset.stop === l.id) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
  }
  best = overtime
    ? 0
    : tour
      ? book.ticket(selectedTour()).ms / 1000
      : book.read(l.id).best;
  prefs();
}
function serviceStory() {
  const tour = tours[selectedTour()];
  if (overtime) {
    set("subtitle", "Overtime · One more stop");
    set(
      "story",
      "Bank after any stop or risk your points on the next route. Beat the clock six times to bank automatically.",
    );
    return;
  }
  set("subtitle", tour ? tour.name : "The last tram");
  if (tour?.festival) {
    set(
      "story",
      "Touch A and B within 4s of leaving the first lantern, or split up. Board all three stops for Honeydew paint.",
    );
    return;
  }
  if (!tour && lines[$("line").value]?.lanterns) {
    set(
      "story",
      "Dash through gold rings to carry notes to bells. For a shield, light both violet lanterns within 4s of leaving the first.",
    );
    return;
  }
  if (tour?.duel) {
    set(
      "story",
      `Ring a bell to break each mask. Hold Swing to strike the guardian. Win three duels for ${tour.paint} paint.`,
    );
    return;
  }
  set(
    "story",
    tour
      ? `Keep gear and up to 4 fares between stops. Board all three to earn ${tour.paint} tram paint.`
      : titleCopy.menu[3],
  );
}
mountPass(
  book,
  pins,
  (id, job) => {
    $("line").value = id;
    service("", job);
    $("start").focus();
  },
  (id) => {
    service(id);
    $("start").focus();
  },
);
$("line").onchange = () => service("");
$("club-drop").onclick = () => {
  service("");
  $("line").focus();
};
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
    : "WASD / arrows move · Space dash · Hold J to swing · E skill";
}
function enableTouch() {
  touch = true;
  signals.touch();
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
    !overtime && best && mode !== "lobby"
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
    "CLOCKWORK WORKSHOP · NIGHT LINE",
    "Afterbell",
    "The last tram",
    "Dash through gold rings and bring notes to bells. Find gear pairs in Plan kit → Blueprints.",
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
  show("plan-open", menu);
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
  const priorTrip =
    m === "won" && s.trip ? book.ticket(s.trip.id, !!crew) : null;
  show("earned", m === "won");
  show("results", m === "won" || m === "lost");
  if (m === "won" || m === "lost") {
    const prior = book.read(s.line, !!crew),
      bonus = s.result
        ? ` · +${s.result.board} board, +${s.result.time} time`
        : "";
    const delta =
      m === "won" && !s.trip && !s.run
        ? comparison(
            { score: s.score, ms: Math.round(s.clock * 1000) },
            { score: prior.score, ms: Math.round(prior.best * 1000) },
          )
        : "";
    const label = s.trip ? "This stop" : ruleFor(s.rule).name;
    set(
      "results",
      `${label} · ${s.score.toLocaleString("en-US")} pts · best chain ${s.bestChain}${s.trip ? "" : bonus}${delta ? " · " + delta : ""}`,
    );
  }
  if (m === "won") {
    const saved = book.save(s);
    best = s.trip ? book.ticket(s.trip.id, !!crew).ms / 1000 : saved.best;
    const text = challenges(stationFor(s.line));
    set(
      "earned",
      `${crew ? "Crew" : "Solo"} stamps · ` +
        earned(s)
          .map((k) => text[k])
          .join(" · "),
    );
  }
  const completed =
    s && ["won", "paused"].includes(m) ? activePairs(s.gear) : [];
  show("pair-receipt", completed.length > 0);
  if (completed.length)
    set(
      "pair-receipt",
      m === "won"
        ? `✓ ${s.you ? "Crew" : "Solo"} blueprints · ${completed.map((id) => pairs[id].name).join(" / ")}`
        : completed
            .map((id) => `${pairs[id].name}: ${pairs[id].detail}`)
            .join(" · "),
    );
  receipt(s, m, book, priorTrip, updatePaint);
  lightSlip(s, m, $);
  mailReceipt(s, m);
  jobReceipt($, s, m, book, (id) => {
    exitToMenu();
    $("line").value = jobs[id].line;
    service("", id);
    $("start").focus();
  });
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
  if (menu) {
    updatePaint();
    lineLabel();
  }
  if (overtime && m === "lobby")
    set(
      "story",
      "Create an Overtime crew or join another shift. Guests signal a route, the host decides.",
    );
  if (m === "lobby" && selectedTour())
    set(
      "story",
      "Create a three-stop crew with the selected ticket, or join a host’s route.",
    );
  if (m === "won" && s.trip) {
    set(
      "eyebrow",
      destination(s) ? "EXPRESS · CONNECTION" : "EXPRESS · TICKET COMPLETE",
    );
    set(
      "subtitle",
      destination(s)
        ? `Next: ${stationFor(destination(s)).name}`
        : tours[s.trip.id].name + " · ticket complete",
    );
    set(
      "story",
      destination(s)
        ? "Your gear travels with you. Everyone starts the next stop at full health."
        : `All three stops aboard · ${ruleFor(s.rule).name}`,
    );
  }
  if (s?.duel && ["choice", "shop"].includes(m)) {
    set(
      "eyebrow",
      `MASK ${s.lit} BROKEN · ${species[guardian(s).kind].name.toUpperCase()}`,
    );
    set(
      "subtitle",
      m === "choice"
        ? "One free item · then strike"
        : "Last mask off · finish the fight",
    );
    set(
      "story",
      (crew ? "Host chooses. " : "") +
        "The guardian is exposed. Close in and hold Swing.",
    );
  }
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
        ? (s.duel
            ? `${s.lit} masks broken · ${s.guardianDefeated ? "Guardian down" : "Duel lost"}`
            : `${s.lit}/${stationFor(s.line).route.length} bells · ${s.swats} moths shooed`) +
          ` · ${s.clock.toFixed(1)}s`
        : instructions();
  if (m === "paused") {
    const skill = skillFor(s.p.role);
    set("subtitle", `${classes[s.p.role].name} · ${skill.name}`);
    set(
      "guide-copy",
      `${skill.detail} ${extra}` +
        (s.duel ? " Ring a bell for each mask. Strike when open." : ""),
    );
    if (s.gear.length)
      set(
        "story",
        (crew ? "Crew clock running. " : "") +
          "Equipped: " +
          s.gear
            .map(
              (id) =>
                upgrades[id].title +
                ((id === "nine" && !s.p.spare) || (id === "hare" && !s.p.hare)
                  ? " (spent)"
                  : ""),
            )
            .join(" · "),
      );
    set("eyebrow", `${ruleFor(s.rule).name} · ×${ruleFor(s.rule).score} score`);
  } else set("guide-copy", extra);
  for (const [id, yes] of Object.entries({
    start: menu,
    "co-op": menu,
    next: m === "won" && !!destination(s) && (!crew || isHost()),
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
  set("restart", s?.trip ? "Restart ticket" : "Restart shift");
  if (m === "waiting" && crew) {
    $("depot").dataset.room = crew.id;
    $("launch").disabled = crew.seats.length < 2;
    set("depot-note", roster());
    const rule = ruleFor(crew.rule);
    set("guide-copy", `${rule.name} · ×${rule.score} points. ${rule.detail}`);
  }
  if (m === "paused" && s.job) {
    const clue = currentClue(s);
    set(
      "story",
      `${lines[s.job.id].stray.name} · ${s.job.marks.length}/3 · ` +
        (clue
          ? s.phase === "boarding"
            ? "The tram is here. Try again next shift."
            : `${actions[clue.action]} at the mint circle before the last bell.`
          : "Board to collect your trail.") +
        " " +
        $("story").textContent,
    );
  }
  shiftReceipt($, s, m, book, !!crew && !isHost(), updatePaint);
  if (s?.run) {
    set("restart", "Restart run");
    if (choosing(s)) {
      show("restart", false);
      show("menu", !!crew);
    }
    if (m === "paused") {
      set(
        "story",
        `${s.run.total.toLocaleString("en-US")} pts at risk · +3s per bell, +5s for the hourglass. ${crew ? "The crew clock keeps running." : "Leaving forfeits unbanked points."}`,
      );
      show("restart", false);
      if (!crew) set("menu", "Abandon run");
    }
  }
  if (m === "shop" || m === "choice") displayTools(m, null, true);
  prefs();
  if (!menu && m !== "lobby" && m !== "waiting")
    $(
      m === "paused"
        ? "resume"
        : m === "choice"
          ? $("shelves").querySelector("[aria-pressed=true]").id
          : m === "shop"
            ? "leave-shop"
            : choosing(s)
              ? "ot-bank"
              : $("restart").hidden
                ? "menu"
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
  updatePaint();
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
    s = depart({
      overtime,
      job: selectedJob,
      tour: selectedTour(),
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
for (const id of ["bank", "cruise", "dare"])
  $("ot-" + id).onclick = () => {
    if (!choosing(s)) return;
    if (crew) {
      net.send({
        type: !isHost() ? "signal" : id === "bank" ? "bank" : "next",
        id,
        stop: s.run.log.length,
      });
      return;
    }
    if (id === "bank") {
      if (bank(s)) sheet("won");
      return;
    }
    const next = onward(s, id);
    if (next) {
      s = next;
      playing();
    }
  };
$("next").onclick = () => {
  if (crew) {
    net.send({ type: "next" });
    return;
  }
  if (s?.phase !== "won") return;
  const next = onward(s);
  if (!next) return;
  s = next;
  if (!s.trip) {
    $("line").value = s.line;
    service("");
  }
  playing();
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
    const locked =
      (!!crew && !isHost()) || (m === "shop" ? !canBuy(s, id) : owned);
    if (locked && document.activeElement === b)
      $("shelves")
        .querySelector("[aria-pressed=true]")
        .focus({ preventScroll: true });
    b.disabled = locked;
    const cost = owned ? "Owned · " : m === "shop" ? t.price + " fares · " : "";
    const pair = readyPair(s.gear, id);
    b.classList.toggle("pair-ready", !!pair);
    const info =
      cost +
      (owned ? t.detail : preview(s.p, id)) +
      (pair ? ` · + ${pairs[pair].name}: ${pairs[pair].detail}` : "");
    const note = b.querySelector("small");
    if (note.textContent !== info) note.textContent = info;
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
function pin(id, v, margin = 38) {
  const e = $(id),
    w = innerWidth,
    h = innerHeight;
  const x = limit(v.x, margin, w - margin),
    y = limit(v.y, 35, h - 26);
  e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
  return v.x < margin ? "← " : v.x > w - margin ? "→ " : "";
}
function paint() {
  const g = guide(s),
    b = stationFor(s.line).route[s.lit];
  const skill = skillFor(s.p.role),
    left = s.p.skillCool,
    returning = s.p.anchor && s.phase === "play";
  signals.draw(s, skill);
  mailHUD(s, view, pin, set);
  lightHUD(s, view, pin, set, $);
  const clue = currentClue(s),
    marks = s.job?.marks.length;
  show("job-marker", !!clue && s.phase === "play");
  if (clue && s.phase === "play") {
    const arrow = pin(
      "job-marker",
      view.project(clue.x, clue.z, clueHeight(view.mode)),
      69,
    );
    set("job-marker", `${arrow}${marks + 1}/3 · ${actions[clue.action]}`);
  }
  show("skill", s.phase === "play");
  $("skill").disabled = !s.p.hp || (!returning && left > 0);
  $("skill").classList.toggle("returning", !!returning);
  $("skill").classList.toggle("glowing", !!s.p.fire && !!s.p.hp);
  const device = s.phase === "play" && s.p.device;
  $("skill").classList.toggle("deployed", !!device);
  $("skill").title = skill.detail;
  $("skill").classList.toggle("parry", s.p.riposte > 0);
  set("skill-name", returning ? "Return" : skill.name);
  set(
    "skill-state",
    !s.p.hp
      ? "Down"
      : device
        ? left > 0
          ? `Out · ${Math.ceil(Math.max(0, device.until - s.clock))}s`
          : "Recast"
        : returning
          ? `${Math.max(0.1, Math.ceil((s.p.anchor.until - s.clock) * 10) / 10).toFixed(1)}s`
          : s.p.fire && s.p.hp
            ? `Lit · ${Math.ceil(Math.max(0, s.p.fire.until - s.clock))}s`
            : s.p.riposte > 0
              ? "Parrying"
              : left
                ? charge(left, skill.cooldown).text
                : touch
                  ? "Ready"
                  : "E · Ready",
  );
  set(
    "line-label",
    (s.run
      ? `OT ${Math.min(lastStop, s.run.log.length + 1)}/${lastStop} · `
      : s.trip
        ? `★ ${s.trip.index + 1}/${tours[s.trip.id].stops.length} · `
        : "") +
      stationFor(s.line).name.toUpperCase() +
      (s.job
        ? ` · ${lines[s.job.id].stray.name} ${marks}/3${clue ? "" : " ✓"}`
        : ""),
  );
  set("fares", s.fares + " fares");
  const night = ruleFor(s.rule),
    leftOnClock = Math.max(0, Math.ceil(s.deadline - s.clock));
  show("night", !!s.run || s.rule !== "standard");
  set(
    "night",
    s.deadline
      ? `${night.name} · ${leftOnClock}s`
      : `${night.name} · ×${night.score}`,
  );
  $("night").classList.toggle("urgent", !!s.deadline && leftOnClock <= 5);
  show("crew-state", !!crew);
  if (crew) set("crew-state", crew.seats.length + " keepers · You: " + s.you);
  const boss = guardian(s);
  show("guardian", !!boss);
  const fight = !!(s.duel && boss);
  show("boss-bar", fight);
  if (boss) {
    const state = fight ? (boss.masked ? "Masked" : "Open") : "";
    set(
      "guardian",
      `${species[boss.kind].name} · ${state ? state + " · " : ""}${boss.hp} HP`,
    );
    if (fight) {
      $("boss-bar").classList.toggle("open", !boss.masked);
      $("boss-bar").firstElementChild.style.transform =
        `scaleX(${boss.hp / boss.maxHp})`;
    }
  }
  set(
    "count",
    s.duel
      ? `${s.lit} / ${masks} masks`
      : `${s.lit} / ${stationFor(s.line).route.length} bells`,
  );
  if (!s.run) set("score", s.score.toLocaleString("en-US") + " pts");
  clockHUD(s, view, pin, set, show);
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
  if (g.attack)
    set(
      "detail",
      touch ? "Move close and hold Swing" : "Move close · hold J or left click",
    );
  else if (fight && boss.masked && s.note && !(r && r.lead !== null))
    set("detail", "The marked bell breaks the mask");
  $("beacon").classList.toggle("attack", !!g.attack);
  if (s.clock - s.p.savedChainAt < 1 && !g.timing)
    set("detail", "Hare mask · chain saved!");
  if (s.clock - s.p.counterAt < 0.9 && !g.timing)
    set("detail", "Riposte · parried!");
  if (
    s.lastPair &&
    s.clock - s.lastPair.at < 2.5 &&
    !g.timing &&
    !g.attack &&
    s.phase === "play"
  )
    set(
      "detail",
      `${pairs[s.lastPair.id].name} active · ${pairs[s.lastPair.id].detail}`,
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
          : g.attack
            ? "▼ STRIKE"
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
        (crew.overtime
          ? "Overtime"
          : (tours[crew.tour]?.name ?? stationFor(crew.line).name)) +
        (crew.job
          ? ` · ${lines[crew.job].stray.name}: ${jobs[crew.job].title}`
          : "") +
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
      b.textContent = `Join ${r.overtime ? "Overtime" : (tours[r.tour]?.name ?? stationFor(r.line).name)}${r.job ? ` · ${lines[r.job].stray.name}’s job` : ""} · ${ruleFor(r.rule).name} · ${r.count}/4 · ${r.id}`;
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
    overtime,
    job: selectedJob,
    tour: selectedTour(),
    role: $("role").value,
    line: $("line").value,
    rule: $("rule").value,
  });
}
async function receive(m) {
  if (!crew || !m.state) return;
  const wasBanked = s?.run?.banked;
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
    if (mode !== s.phase || (s.run?.banked && !wasBanked)) {
      view.render(s, 0);
      sheet(s.phase);
    } else if (choosing(s)) {
      showVotes($, s, !isHost());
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
    service(m.tour, m.job, m.overtime);
    $("rule").value = m.rule;
    best = m.tour
      ? book.ticket(m.tour, true).ms / 1000
      : book.read(m.line, true).best;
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
