import { counter, hud } from "./hunt.js";
import { timetable, gameName, runTip, ticket, stopNumber } from "./express.js";
import {
  FLAVORS,
  TABLES,
  starsFor,
  FOILS,
  CLASSIC,
  STOPS,
  spawn,
  score,
} from "./table.js";
import { board } from "./board.js";
const $ = (id) => document.getElementById(id);
const show = (id, yes) => {
  $(id).hidden = !yes;
};
const text = (id, t) => {
  if ($(id).textContent !== t) $(id).textContent = t;
};
let socket = null,
  state = null,
  busy = false,
  pendingTurn = "",
  stamp = 0,
  muted = false,
  sound = null,
  lastRoll = "",
  lastResult = "";
const scene = board($("board"), {
  onAim: (a, p) => {
    $("angle").value = a;
    $("power").value = p;
    text("angle-out", `${a}°`);
    text("power-out", `${p}%`);
  },
  onFlick: (v) =>
    action("flick", state?.raid ? { ...v, skill: hunt.skill } : v),
  onSpot: (pos) => send({ type: "spot", turn: state.turn, ...pos }),
  onImpact: (hit) => chime(hit.bank ? 740 : 300, 0.21),
  onPick: (e) => {
    chime(890 + e.star * 135, 0.125);
  },
});
const hunt = counter(scene);
const pass = timetable(preview, hunt.unlocked);
$("hunt").onclick = () => {
  if (state || busy) return;
  stopDirectory();
  show("lobby", false);
  show("dock", true);
  text("notice", "");
  document.body.className = "map";
  hunt.open(pass.foil);
  window.scrollTo(0, 0);
  document.querySelector(".paper").scrollTop = 0;
};
$("port-back").onclick = () => {
  if (!busy) render(null);
};
$("hunt-solo").onclick = () => enter({ type: "boss", layout: hunt.layout });
$("hunt-party").onclick = () => enter({ type: "create", layout: hunt.layout });
$("port").onclick = () => {
  $("leave").click();
  $("hunt").click();
};
function preview(layout, foil) {
  if (!$("lobby").hidden) {
    hunt.welcome(foil);
    return;
  }
  hud(null);
  const t = TABLES[layout];
  text("layout-name", t.name);
  text("board-mode", `STAR RUN · STOP ${stopNumber(layout)}`);
  text("objective", "★ Catch all three");
  scene.set({
    phase: "preview",
    layout,
    caps: spawn(1),
    foils: [foil],
    owners: [],
  });
}
let film = [],
  replayTimer = null;
function stopReplay() {
  clearTimeout(replayTimer);
  replayTimer = null;
  text("replay", "Watch replay");
}
$("replay").onclick = () => {
  if (state?.phase !== "result") return;
  const end = () => {
    stopReplay();
    scene.set(state);
    hud(state);
    text(
      "board-mode",
      "FINAL · " +
        (state.raid
          ? "BOSS HUNT"
          : state.mode === "party"
            ? gameName(state.layout).toUpperCase()
            : state.mode === "run"
              ? "STAR RUN"
              : "SOLO"),
    );
  };
  if (replayTimer !== null) return end();
  let i = 0;
  function play() {
    if (i === film.length) return end();
    const frame = film[i++];
    text("board-mode", `REPLAY · ${i}/${film.length}`);
    hud(frame);
    scene.set({ ...frame, now: frame.started });
    replayTimer = setTimeout(play, frame.trace.duration + 260);
  }
  text("replay", "Stop replay");
  play();
};
$("ticket").onclick = async () => {
  const s = state;
  try {
    await ticket(s);
  } catch {
    if (state === s) text("notice", "Could not save the ticket. Try again.");
  }
};
$("guide").onchange = () => scene.guide($("guide").checked);
$("route").onchange = () =>
  send({ type: "pick", layout: Number($("route").value) });
$("star-run").onclick = () => {
  if (state || busy) return;
  stopDirectory();
  show("lobby", false);
  show("map", true);
  text("notice", "");
  document.body.className = "map";
  pass.refresh();
  pass.list();
  window.scrollTo(0, 0);
};
$("back").onclick = () => {
  if (!busy) render(null);
};
$("depart").onclick = () => enter({ type: "run", layout: pass.layout });
$("retry").onclick = () => send({ type: "again", retry: true });
$("schedule").onclick = () => {
  $("leave").click();
  $("star-run").click();
};
function audio() {
  try {
    sound ??= new AudioContext();
    if (sound.state === "suspended") sound.resume().catch(() => {});
  } catch {
    /* silent mode */
  }
}
function chime(freq = 340, length = 0.075) {
  if (muted || sound?.state !== "running") return;
  const o = sound.createOscillator(),
    gain = sound.createGain(),
    t = sound.currentTime;
  o.type = "triangle";
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 0.53, t + length);
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  o.connect(gain).connect(sound.destination);
  o.start(t);
  o.stop(t + length + 0.01);
  o.onended = () => {
    o.disconnect();
    gain.disconnect();
  };
}
function send(m) {
  if (socket?.readyState !== WebSocket.OPEN) return false;
  socket.send(JSON.stringify(m));
  return true;
}
function action(type, val = {}) {
  if (
    !state ||
    state.phase !== "aim" ||
    state.active !== state.you ||
    pendingTurn === state.turn
  )
    return;
  if (send({ type, turn: state.turn, ...val })) {
    pendingTurn = state.turn;
    controls();
  }
}
function controls() {
  const mine = state?.phase === "aim" && state.active === state.you;
  show("turn-tools", !!mine);
  show("hold", state?.mode === "party" && !state.raid);
  const blocked = !mine || pendingTurn === state?.turn;
  hunt.power(state, blocked);
  for (const id of ["launch", "hold", "power", "angle"])
    $(id).disabled = blocked;
}
for (const id of ["angle", "power"])
  $(id).addEventListener("input", () => {
    scene.aim(Number($("angle").value), Number($("power").value) / 100);
  });
$("launch").onclick = () => scene.fire();
$("hold").onclick = () => action("hold");
$("start").onclick = () => send({ type: "start" });
$("again").onclick = () => send({ type: "again" });
$("sound").onclick = () => {
  audio();
  muted = !muted;
  $("sound").setAttribute("aria-pressed", String(!muted));
  text("sound", muted ? "Sound off" : "Sound on");
  if (!muted) chime(520);
};
function setBusy(b) {
  busy = b;
  for (const bt of $("monsters").children) bt.disabled = b;
  for (const id of [
    "hunt",
    "hunt-solo",
    "hunt-party",
    "port-back",
    "star-run",
    "foils",
    "depart",
    "back",
  ])
    $(id).disabled = b;
  for (const bttn of $("stops").children) bttn.disabled = b;
  $("solo").disabled = b;
  $("create").disabled = b;
  for (const item of $("tables").querySelectorAll("button")) item.disabled = b;
}
function enter(msg) {
  if (busy || state) return;
  msg = { ...msg, foil: pass.foil, version: $("version").textContent.slice(1) };
  audio();
  setBusy(true);
  text("notice", "Setting the table…");
  if (send(msg)) return;
  const url = new URL("./socket", location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  url.search = "";
  url.hash = "";
  const ws = new WebSocket(url);
  socket = ws;
  const timer = setTimeout(() => {
    if (ws.readyState === WebSocket.CONNECTING) ws.close();
  }, 8000);
  ws.onopen = () => {
    clearTimeout(timer);
    if (ws === socket) send(msg);
  };
  ws.onmessage = (e) => {
    if (ws !== socket) return;
    const v = JSON.parse(e.data);
    if (v.spot) {
      const spot = v.spot;
      if (state?.phase === "aim" && state.turn === spot.turn) {
        scene.spot(spot);
        show("spot-message", true);
        text(
          "spot-message",
          spot.seat === state.you
            ? "You marked a spot for the crew."
            : `P${spot.seat + 1} marked a spot on the board.`,
        );
      }
      return;
    }
    setBusy(false);
    if (v.error) {
      pendingTurn = "";
      text("notice", v.error);
      controls();
      if (!state) refresh();
      return;
    }
    text("notice", v.note || "");
    render(v);
  };
  ws.onclose = () => {
    clearTimeout(timer);
    if (ws !== socket) return;
    socket = null;
    setBusy(false);
    render(null);
    text(
      "notice",
      "Connection closed. You can start solo or pick an open table again.",
    );
  };
  ws.onerror = () => {
    if (ws === socket) text("notice", "Could not reach the café.");
  };
}
$("solo").onclick = () => enter({ type: "solo" });
$("create").onclick = () => enter({ type: "create" });
$("leave").onclick = () => {
  const ws = socket;
  socket = null;
  ws?.close();
  setBusy(false);
  render(null);
  text("notice", "You left the table.");
};
const records = () => {
  try {
    return JSON.parse(localStorage.getItem("bottle-cap-cup:solo-v1")) || {};
  } catch {
    return {};
  }
};
function soloRecord(s) {
  const a = records(),
    mark = { score: s.scores[0], shots: s.used[0] },
    prev = a[s.layout];
  if (
    mark.score &&
    (!prev ||
      mark.score > prev.score ||
      (mark.score === prev.score && mark.shots < prev.shots))
  ) {
    a[s.layout] = mark;
    try {
      localStorage.setItem("bottle-cap-cup:solo-v1", JSON.stringify(a));
    } catch {}
  }
  const best = a[s.layout];
  return best
    ? `Your best here: ${best.score} pts in ${best.shots} flick${best.shots === 1 ? "" : "s"}.`
    : "";
}
function seatRows(id, s) {
  const rows = [];
  for (let i = 0; i < s.players; i++) {
    const li = document.createElement("li"),
      chip = document.createElement("b"),
      label = document.createElement("span"),
      amount = document.createElement("b");
    li.className = "score-row";
    chip.className = "chip";
    chip.dataset.slot = i;
    chip.textContent = `P${i + 1}`;
    const finish = FOILS[s.foils[i]];
    label.textContent =
      FLAVORS[i].name +
      (i === s.you ? " · you" : "") +
      (finish?.mark ? ` ${finish.mark}` : "");
    if (i === s.active) label.className = "current";
    li.append(chip, label);
    if (s.used) {
      const small = document.createElement("small");
      const n = s.limit - s.used[i];
      small.textContent =
        s.phase === "result" ? `${s.used[i]} used` : `${n} left`;
      if (s.mode === "party" && s.owners.length) {
        const stars = s.owners.filter((k) => k === i).length;
        small.textContent = `${stars}★ + ${score(s.caps[i], s.layout)} ring${s.phase === "result" ? "" : ` · ${n} left`}`;
      }
      if (s.raid) small.textContent = `${s.used[i]} used`;
      amount.textContent = `${s.scores[i]} ${s.raid ? "dmg" : "pt"}`;
      li.append(small, amount);
    } else if (i === 0) {
      amount.textContent = "HOST";
      li.append(amount);
    }
    rows.push(li);
  }
  $(id).replaceChildren(...rows);
}
function clock() {
  if (!state || state.phase !== "aim" || state.mode !== "party") {
    text("clock", "");
    return;
  }
  const left = Math.max(
    0,
    Math.ceil(
      (state.deadline - state.now - (performance.now() - stamp)) / 1000,
    ),
  );
  text(
    "clock",
    `${left}s on this turn · ${state.raid ? "timeout costs a life" : "timeout holds position"}`,
  );
}
setInterval(clock, 450);
function render(s) {
  const prev = state;
  state = s;
  stamp = performance.now();
  if (!s || s.turn !== prev?.turn || s.phase !== prev?.phase) pendingTurn = "";
  const phase = s?.phase || "lobby";
  const run = s?.mode === "run",
    sky = !!TABLES[s?.layout]?.stars,
    party = s?.mode === "party";
  const stop = run ? s.layout - CLASSIC.length : 0;
  const got = s?.owners?.filter((x) => x >= 0).length || 0;
  const mode = run
    ? "STAR RUN"
    : party
      ? gameName(s.layout).toUpperCase()
      : "SOLO";
  stopReplay();
  if (!s || phase === "waiting" || (s.turn?.endsWith(":0") && phase === "aim"))
    film = [];
  if (phase === "rolling" && film.at(-1)?.turn !== s.turn) film.push(s);
  show("spot-message", false);
  show("map", false);
  show("dock", false);
  if (
    !prev ||
    !s ||
    (phase !== prev.phase && ["waiting", "result"].includes(phase)) ||
    (phase === "aim" && prev.phase !== "aim")
  ) {
    window.scrollTo(0, 0);
    document.querySelector(".paper").scrollTop = 0;
  }
  document.body.className =
    phase === "aim" || phase === "rolling" ? "turn" : phase;
  show("lobby", !s);
  show("waiting", phase === "waiting");
  show("game", phase === "aim" || phase === "rolling");
  show("result", phase === "result");
  show("leave", !!s);
  hud(s);
  for (const id of ["catch", "trophy", "port"]) show(id, false);
  text("launch", "Flick cap");
  text("scores-name", s?.raid ? "Crew damage" : "Score slip");
  text(
    "objective",
    sky
      ? run
        ? got === 3
          ? phase === "result"
            ? "★ 3/3 stars"
            : "★ Land on a ring"
          : `★ ${got}/3 stars`
        : `★ +2 each · ${starsFor(s.layout, true).length - got} left`
      : "Coaster rings",
  );
  text("layout-name", TABLES[s?.layout || 0].name);
  text(
    "board-mode",
    s
      ? s.mode === "solo"
        ? "SOLO / PRACTICE"
        : s.name.toUpperCase()
      : "PRACTICE TABLE",
  );
  scene.set(s);
  controls();
  hunt.arm("plain");
  clock();
  if (!s) {
    pass.refresh();
    hunt.welcome(pass.foil);
    refresh();
    return;
  }
  if (!prev) stopDirectory();
  if (phase === "waiting") {
    text("table-name", s.name);
    show("choose", s.you === 0);
    $("route").value = String(s.layout);
    text(
      "rules",
      `${gameName(s.layout)} · ${TABLES[s.layout].name}. ` +
        (sky
          ? "Five stars! Each gives 2 points to the cap that touches it, even if bumped. Add your final ring."
          : "Bump rivals away. Highest final ring wins."),
    );
    text(
      "seat-note",
      `${s.players}/4 seats · you are ${FLAVORS[s.you].name}. Anyone in the lobby can join.`,
    );
    if (TABLES[s.layout].boss)
      text(
        "rules",
        `${TABLES[s.layout].name} · Co-op. Take turns firing one cap. Share three lives, Fizz and ${TABLES[s.layout].shots} flicks. Everyone wins together.`,
      );
    seatRows("seated", s);
    show("start", s.you === 0);
    $("start").disabled = s.players < 2;
    text(
      "wait-help",
      s.you === 0
        ? TABLES[s.layout].boss
          ? "Start once your crew is aboard."
          : "Start with two to four caps. Everyone gets three turns."
        : "The host starts once everyone is seated.",
    );
    return;
  }
  if (phase === "result") {
    const solo = s.mode === "solo";
    text(
      "receipt",
      run
        ? `STAR RUN / STOP ${stopNumber(s.layout)}`
        : mode + " / FINAL RECEIPT",
    );
    show("stamp-art", run && !!s.winners.length);
    show("ticket", run && !!s.winners.length);
    show("schedule", run);
    show("retry", !party);
    show("replay", film.length > 0);
    if (s.raid) {
      hunt.result(s);
      seatRows("final-scores", s);
      if (lastResult !== s.turn) {
        lastResult = s.turn;
        chime(s.winners.length ? 810 : 145, 0.24);
      }
      return;
    }
    text("board-mode", "FINAL · " + mode);
    const winners = s.winners.map((i) => FLAVORS[i].name);
    const points = s.scores[s.you];
    text(
      "verdict",
      run
        ? !points
          ? got === 3
            ? "Just missed!"
            : "Stars left behind."
          : points === 5
            ? "Star bullseye!"
            : "Delivered!"
        : solo
          ? points === 5
            ? "Bullseye!"
            : points
              ? "On the coaster!"
              : "Just off the mat."
          : s.winners.length > 1
            ? "Shared cup!"
            : s.winners[0] === s.you
              ? "You take the cup!"
              : `${winners[0]} wins!`,
    );
    text(
      "summary",
      run
        ? `${TABLES[s.layout].name} · ${got}/3 stars · ${s.used[0]} flick${s.used[0] === 1 ? "" : "s"}. ` +
            (points
              ? `${points} ring point${points === 1 ? "" : "s"}.`
              : got === 3
                ? "Stop on any ring after collecting the stars."
                : "Collect every star before docking.")
        : solo
          ? `${points} points on ${TABLES[s.layout].name} · ${s.used[0]} of 3 flicks.`
          : `${winners.join(" & ")} ${winners.length === 1 ? "takes" : "share"} the table. ${sky ? "Stars × 2 plus final ring" : "Ring points first"}; closest centre breaks a tie.`,
    );
    seatRows("final-scores", s);
    text(
      "best",
      run
        ? pass.receipt(s)
        : solo
          ? soloRecord(s)
          : `${s.readyCount}/${s.players} ready for a rematch.`,
    );
    text(
      "again",
      s.ready
        ? "Waiting for the table…"
        : run
          ? stop === STOPS.length - 1
            ? "Back to stop 01"
            : "Next stop ↗"
          : solo
            ? "Play next coaster ↗"
            : "Ready for rematch",
    );
    $("again").disabled = s.ready;
    if (lastResult !== s.turn) {
      lastResult = s.turn;
      chime(s.winners.includes(s.you) ? 740 : 240, 0.16);
    }
    return;
  }
  if (s.raid) {
    hunt.announce(s);
    show("scores-name", party);
    show("scores", party);
    seatRows("scores", s);
    if (phase === "rolling" && lastRoll !== s.turn) {
      lastRoll = s.turn;
      chime(s.trace.skill === "plain" ? 380 : 690);
    }
    return;
  }
  const mine = s.you === s.active;
  const cap = FLAVORS[s.active].name;
  text(
    "board-mode",
    phase === "aim"
      ? `${mine ? "YOUR FLICK" : "THEIR FLICK"} · P${s.active + 1} · ${Math.min(s.limit, s.used[s.active] + 1)}/${s.limit}`
      : `SLIDING · P${s.active + 1}`,
  );
  text(
    "eyebrow",
    `${mode}${run ? ` ${stopNumber(s.layout)}` : ""} / FLICK ${Math.min(s.limit, s.used[s.active] + (phase === "aim" ? 1 : 0))} OF ${s.limit}`,
  );
  text(
    "turn-title",
    phase === "rolling"
      ? `${cap} is sliding…`
      : mine
        ? run
          ? got === 3
            ? "Land on a ring!"
            : "Catch the stars!"
          : "Your flick."
        : `${cap}’s turn.`,
  );
  text(
    "instruction",
    phase === "rolling"
      ? "Watch where the caps settle."
      : mine
        ? run
          ? `Pull back and release, or tap to aim. ${got}/3 stars · ${s.limit - s.used[0]} flick${s.limit - s.used[0] === 1 ? "" : "s"} left.`
          : sky
            ? "Grab stars (+2) and bump your rivals off the rings. Pull back to shoot."
            : "Pull back anywhere on the table and release. Or tap to aim, set power, then flick."
        : `You are ${FLAVORS[s.you].name}. Your cap can be bumped, even on someone else’s turn.`,
  );
  show("scores-name", !run);
  show("scores", !run);
  text(
    "tip",
    run
      ? runTip[stop]
      : sky
        ? "Stars stay with the cap that touched them. A bump can help a rival!"
        : "",
  );
  seatRows("scores", s);
  if (phase === "rolling" && lastRoll !== s.turn) {
    lastRoll = s.turn;
    chime(420);
  }
}
let directoryTimer,
  pending = null;
const tableRows = new Map();
function stopDirectory() {
  clearTimeout(directoryTimer);
  pending?.abort();
  pending = null;
}
async function refresh() {
  stopDirectory();
  if (state || document.hidden || !$("map").hidden || !$("dock").hidden) return;
  const req = new AbortController();
  pending = req;
  const timeout = setTimeout(() => req.abort(), 6000);
  let wait = 2400;
  try {
    const res = await fetch("./tables", {
      cache: "no-store",
      signal: req.signal,
    });
    if (!res.ok) throw Error("directory unavailable");
    const { tables } = await res.json();
    if (pending !== req || state) return;
    const ids = new Set(tables.map((x) => x.id));
    for (const [id, item] of tableRows)
      if (!ids.has(id)) {
        item.remove();
        tableRows.delete(id);
      }
    for (const t of tables) {
      let row = tableRows.get(t.id);
      if (!row) {
        row = document.createElement("li");
        row.className = "lobby-row";
        const name = document.createElement("span"),
          count = document.createElement("small"),
          b = document.createElement("button");
        name.textContent = t.name;
        b.textContent = "Join";
        b.setAttribute("aria-label", `Join ${t.name}`);
        b.dataset.tableId = t.id;
        b.onclick = () => enter({ type: "join", id: t.id });
        b.disabled = busy;
        row.append(name, count, b);
        $("tables").append(row);
        tableRows.set(t.id, row);
      }
      row.querySelector("span").textContent =
        `${t.name} · ${gameName(t.layout)} / ${TABLES[t.layout].name}`;
      row.querySelector("small").textContent = `${t.players}/4`;
    }
    text(
      "room-note",
      tables.length
        ? "Tap Join. The host starts when everyone is in."
        : "No open tables. Create one, or play solo right away.",
    );
  } catch {
    if (pending === req) {
      $("tables").replaceChildren();
      tableRows.clear();
      text("room-note", "Couldn’t load the table list. Retrying…");
    }
    wait = 5000;
  } finally {
    clearTimeout(timeout);
    if (pending === req) {
      pending = null;
      directoryTimer = setTimeout(refresh, wait);
    }
  }
}
document.addEventListener("visibilitychange", refresh);
render(null);
