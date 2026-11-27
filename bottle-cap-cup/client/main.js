import { FLAVORS, TABLES, FLICKS } from "./table.js";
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
  onFlick: (v) => action("flick", v),
});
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
  show("hold", state?.mode === "party");
  const blocked = !mine || pendingTurn === state?.turn;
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
  $("solo").disabled = b;
  $("create").disabled = b;
  for (const item of $("tables").querySelectorAll("button")) item.disabled = b;
}
function enter(msg) {
  if (busy || state) return;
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
    label.textContent = FLAVORS[i].name + (i === s.you ? " · you" : "");
    if (i === s.active) label.className = "current";
    li.append(chip, label);
    if (s.used) {
      const small = document.createElement("small");
      small.textContent = `${FLICKS - s.used[i]} flicks left`;
      amount.textContent = `${s.scores[i]} pt`;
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
  text("clock", `${left}s on this turn · timeout holds position`);
}
setInterval(clock, 450);
function render(s) {
  const prev = state;
  state = s;
  stamp = performance.now();
  if (!s || s.turn !== prev?.turn || s.phase !== prev?.phase) pendingTurn = "";
  const phase = s?.phase || "lobby";
  document.body.className =
    phase === "aim" || phase === "rolling" ? "turn" : phase;
  show("lobby", !s);
  show("waiting", phase === "waiting");
  show("game", phase === "aim" || phase === "rolling");
  show("result", phase === "result");
  show("leave", !!s);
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
  clock();
  if (!s) {
    refresh();
    return;
  }
  if (!prev) stopDirectory();
  if (phase === "waiting") {
    text("table-name", s.name);
    text(
      "seat-note",
      `${s.players}/4 seats · you are ${FLAVORS[s.you].name}. Anyone in the lobby can join.`,
    );
    seatRows("seated", s);
    show("start", s.you === 0);
    $("start").disabled = s.players < 2;
    text(
      "wait-help",
      s.you === 0
        ? "Start with two to four caps. Everyone gets three turns."
        : "The host starts once everyone is seated.",
    );
    return;
  }
  if (phase === "result") {
    const solo = s.mode === "solo";
    const winners = s.winners.map((i) => FLAVORS[i].name);
    const points = s.scores[s.you];
    text(
      "verdict",
      solo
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
      solo
        ? `${points} points on ${TABLES[s.layout].name} · ${s.used[0]} of 3 flicks.`
        : `${winners.join(" & ")} ${winners.length === 1 ? "takes" : "share"} the table. Ring points first; closest centre breaks a tie.`,
    );
    seatRows("final-scores", s);
    text(
      "best",
      solo
        ? soloRecord(s)
        : `${s.readyCount}/${s.players} ready for a rematch.`,
    );
    text(
      "again",
      s.ready
        ? "Waiting for the table…"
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
  const mine = s.you === s.active;
  const cap = FLAVORS[s.active].name;
  text(
    "board-mode",
    phase === "aim"
      ? `${mine ? "YOUR FLICK" : "THEIR FLICK"} · P${s.active + 1} · ${Math.min(FLICKS, s.used[s.active] + 1)}/${FLICKS}`
      : `SLIDING · P${s.active + 1}`,
  );
  text(
    "eyebrow",
    `${s.mode === "solo" ? "SOLO" : s.name.toUpperCase()} / FLICK ${Math.min(3, s.used[s.active] + (phase === "aim" ? 1 : 0))} OF 3`,
  );
  text(
    "turn-title",
    phase === "rolling"
      ? `${cap} is sliding…`
      : mine
        ? "Your flick."
        : `${cap}’s turn.`,
  );
  text(
    "instruction",
    phase === "rolling"
      ? "Watch where the caps settle."
      : mine
        ? "Pull back anywhere on the table and release. Or tap to aim, set power, then flick."
        : `You are ${FLAVORS[s.you].name}. Your cap can be bumped, even on someone else’s turn.`,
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
  if (state || document.hidden) return;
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
