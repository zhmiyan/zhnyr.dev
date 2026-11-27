import { byId, GOODS } from "./shop.js";
import { controls } from "./controls.js";
import { stockLedger } from "./ledger.js";
const el = (id) => document.getElementById(id),
  show = (id, visible) => {
    el(id).hidden = !visible;
  };
const text = (id, value) => {
  const node = el(id);
  if (node.textContent !== value) node.textContent = value;
};
let socket = null,
  state = null,
  busy = false,
  world = null,
  worldTask = null,
  frameId = 0,
  lastFrame = 0,
  lastHint = "",
  noteTimer = 0;
let sound = null,
  muted = false;
function primeSound() {
  try {
    sound ??= new AudioContext();
    if (sound.state === "suspended") sound.resume().catch(() => {});
  } catch {
    /* captions remain available */
  }
}
function meow() {
  if (!sound || muted || sound.state !== "running") return;
  const t = sound.currentTime,
    o = sound.createOscillator(),
    g = sound.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(480, t);
  o.frequency.exponentialRampToValueAtTime(850, t + 0.1);
  o.frequency.exponentialRampToValueAtTime(360, t + 0.36);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.1, t + 0.065);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
  o.connect(g).connect(sound.destination);
  o.start(t);
  o.stop(t + 0.4);
  o.onended = () => {
    o.disconnect();
    g.disconnect();
  };
}
function send(m) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(m));
}
function working(value) {
  busy = value;
  el("create").disabled = value;
  el("join").querySelector("button").disabled = value;
}
function connect(action) {
  if (busy) return;
  primeSound();
  working(true);
  text("notice", "Connecting to the shop…");
  if (socket?.readyState === WebSocket.OPEN) {
    send(action);
    return;
  }
  const url = new URL("./socket", location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  url.hash = "";
  url.search = "";
  const ws = new WebSocket(url);
  socket = ws;
  const timer = setTimeout(() => {
    if (ws.readyState === WebSocket.CONNECTING) ws.close();
  }, 8000);
  ws.onopen = () => {
    clearTimeout(timer);
    if (ws === socket) send(action);
  };
  ws.onmessage = (e) => {
    if (ws !== socket) return;
    const next = JSON.parse(e.data);
    working(false);
    if (next.error) {
      text("notice", next.error);
      return;
    }
    render(next);
  };
  ws.onerror = () => {
    if (ws === socket) text("notice", "Could not reach the shop. Try again.");
  };
  ws.onclose = () => {
    clearTimeout(timer);
    if (ws !== socket) return;
    socket = null;
    working(false);
    render(null);
    text(
      "notice",
      "Connection closed. Rejoin with your code to start a new shift.",
    );
  };
}
el("create").onclick = () => connect({ type: "create" });
el("join").onsubmit = (e) => {
  e.preventDefault();
  connect({ type: "join", code: el("code").value.trim().toUpperCase() });
};
if (/^#[A-Z2-9]{8}$/i.test(location.hash))
  el("code").value = location.hash.slice(1).toUpperCase();
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    text("notice", "Invite link copied. Your friend taps Join.");
  } catch {
    text("notice", `Send this code to your friend: ${state.code}`);
  }
};
el("leave").onclick = () => {
  const ws = socket;
  socket = null;
  ws?.close();
  history.replaceState(null, "", location.pathname);
  el("code").value = "";
  working(false);
  render(null);
  text("notice", "You clocked out.");
};
el("sound").setAttribute("aria-pressed", "true");
el("sound").onclick = () => {
  primeSound();
  muted = !muted;
  el("sound").setAttribute("aria-pressed", String(!muted));
  text("sound", muted ? "Sound off" : "Sound on");
};
el("lock").onclick = () => send({ type: "lock" });
el("again").onclick = () => send({ type: "again" });
const drawLedger = stockLedger(el("shelves"), el("map"), (id) =>
  send({ type: "choose", id }),
);
const playing = () => state?.phase === "hunt" && state.role === "hunter";
const input = controls(el("stage"), el("touchpad"), {
  active: playing,
  move: send,
  tag: (x, y) => {
    if (world) send({ type: "tag", dir: world.direction(x, y) });
  },
});
function frame(now) {
  frameId = 0;
  if (!world || !playing() || document.hidden) return;
  const dt = Math.min(0.07, (now - lastFrame) / 1000);
  lastFrame = now;
  const look = input.frame(dt, now);
  world.draw(state, look.yaw, look.pitch, now);
  frameId = requestAnimationFrame(frame);
}
function startFrames() {
  if (!frameId && world && playing() && !document.hidden) {
    lastFrame = performance.now();
    frameId = requestAnimationFrame(frame);
  }
}
document.addEventListener("visibilitychange", startFrames);
function prepareScene() {
  if (worldTask) return;
  worldTask = import("./scene.js")
    .then(({ shopScene }) => {
      world = shopScene(el("stage"));
      startFrames();
    })
    .catch(() => {
      text(
        "stage-note",
        "3D needs WebGL 2. Enable graphics acceleration or try another browser.",
      );
    });
}
function render(next) {
  const prev = state;
  state = next;
  const phase = state?.phase || "lobby",
    role = state?.role;
  const transition = phase !== prev?.phase || role !== prev?.role;
  if (transition) text("notice", "");
  if (!state || prev?.round !== state.round || prev?.code !== state.code) {
    input.reset();
    lastHint = "";
  }
  show("lobby", !state);
  show("waiting", phase === "waiting");
  show("leave", !!state);
  show("shift", !!state && phase !== "waiting");
  show("stock", role === "hider" && (phase === "hide" || phase === "hunt"));
  show("shutter", role === "hunter" && phase === "hide");
  show("hunt", playing());
  show("result", phase === "result");
  if (!state) return;
  if (location.hash !== `#${state.code}`) {
    history.replaceState(null, "", `#${state.code}`);
    el("code").value = state.code;
  }
  if (phase === "waiting") {
    text("room-code", state.code);
    if (prev?.phase && prev.phase !== "waiting")
      text("notice", "Your friend left. Share this same code to play again.");
    return;
  }
  text("round", `SHIFT ${String(state.round).padStart(2, "0")}`);
  text("role", role === "hunter" ? "Hunter" : "Prop");
  text("time", phase === "result" ? "—" : `${state.seconds}s`);
  text("darts", String(state.darts));
  if (role === "hunter" && (phase === "hide" || phase === "hunt"))
    prepareScene();
  if (role === "hider" && phase !== "result") {
    const p = byId(state.disguise);
    drawLedger(state);
    text(
      "where",
      `You: ${p.id} — ${GOODS[p.kind].name} · ${p.zone}. Triangle = hunter.`,
    );
    text(
      "stock-title",
      phase === "hide" ? "Pick your disguise." : "Stay on the shelf.",
    );
    text(
      "stock-help",
      phase === "hide"
        ? "Pick a product, then lock in. The hunt also starts when this timer ends."
        : state.hopIn
          ? `Disguise hop recharges in ${state.hopIn}s.`
          : "Tap a different item to hop. It wobbles briefly, so watch the hunter.",
    );
    show("lock", phase === "hide");
  }
  if (playing()) {
    if (transition) {
      if (world) text("stage-note", "");
      el("stage").focus({ preventScroll: true });
    }
    if (prev?.phase === "hunt" && prev.darts > state.darts) {
      text(
        "stage-note",
        `Miss. ${state.darts} dart${state.darts === 1 ? "" : "s"} left.`,
      );
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => text("stage-note", ""), 1300);
    }
    startFrames();
  }
  const hint = state.hint;
  show("hint", phase === "hunt");
  text("hint", hint ? `Meow ${hint.n} · heard at the ${hint.zone}.` : "");
  if (phase === "hunt" && hint && lastHint !== `${state.round}:${hint.n}`) {
    lastHint = `${state.round}:${hint.n}`;
    meow();
  }
  if (phase === "result") {
    const p = byId(state.reveal);
    text(
      "verdict",
      state.result === "found"
        ? "Prop spotted!"
        : state.result === "out"
          ? "Out of darts."
          : "Closing time.",
    );
    text(
      "reveal",
      `${state.result === "found" ? "Hunter wins" : "Prop wins"} · ${GOODS[p.kind].name}, ${p.id} at the ${p.zone}.`,
    );
    el("again").disabled = state.ready;
    text(
      "again",
      state.ready ? "Waiting for the other player…" : "Swap roles & play again",
    );
  }
}
