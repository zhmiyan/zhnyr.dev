import { getShop, stockName } from "./shop.js";
import { soloHunt } from "./solo.js";
import { roomDirectory } from "./lobby.js";
import { controls } from "./controls.js";
import { soloHide } from "./outfox.js";
import { stockLedger, mapPicker } from "./ledger.js";
const el = (id) => document.getElementById(id),
  show = (id, visible) => {
    el(id).hidden = !visible;
  };
const text = (id, value) => {
  const node = el(id);
  if (node.textContent !== value) node.textContent = value;
};
const pickMap = mapPicker(el("maps"), el("plan"));
let shop = pickMap(),
  practice = false,
  faking = false,
  pov = false,
  failed = false;
let socket = null,
  solo = null,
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
  if (solo) return tickSolo(m);
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(m));
}
function working(value) {
  busy = value;
  el("solo").disabled = value;
  el("hide-solo").disabled = value;
  for (const b of el("maps").children) b.disabled = value;
  el("create").disabled = value;
  directory.setBusy(value);
}
const bestKey = "night-shift:miso-ms";
const seconds = (ms) => `${(ms / 1000).toFixed(2)}s`;
let best = Infinity;
function personalBest(time = Infinity) {
  try {
    const saved = Number(localStorage.getItem(bestKey));
    if (saved > 0 && saved <= 60000) best = Math.min(saved, best);
  } catch {
    /* session only */
  }
  const record = time < best;
  if (record) {
    best = time;
    try {
      localStorage.setItem(bestKey, String(best));
    } catch {
      /* session only */
    }
  }
  show("best", Number.isFinite(best));
  if (Number.isFinite(best)) text("best", `Fastest catch · ${seconds(best)}`);
  return record;
}
personalBest();
function startSolo(round) {
  const now = performance.now();
  solo = (practice ? soloHide : soloHunt)(now, round, undefined, shop.id);
  render(solo(now));
}
function tickSolo(action) {
  const next = solo(performance.now(), action);
  // Draw motion every frame, but only touch the HUD when a reading changes.
  if (
    practice ||
    next.seconds !== state.seconds ||
    next.darts !== state.darts ||
    next.phase !== state.phase
  )
    render(next);
  else state = next;
}
el("solo").onclick = () => openSolo(false);
el("hide-solo").onclick = () => openSolo(true);
async function openSolo(hide) {
  if (busy || state) return;
  primeSound();
  working(true);
  practice = hide;
  shop = pickMap();
  // A failed join may have left an unseated connection open.
  const ws = socket;
  socket = null;
  ws?.close();
  text("notice", "Opening the shop…");
  await prepareScene();
  working(false);
  if (!world && !hide) {
    worldTask = null;
    text("notice", el("stage-note").textContent);
    return;
  }
  startSolo(1);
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
      directory.refresh();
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
    text("notice", "Connection closed. Choose an open room or create another.");
  };
}
el("create").onclick = () => connect({ type: "create", map: pickMap().id });
const directory = roomDirectory(el("room-list"), el("room-status"), (id, map) =>
  connect({ type: "join", id, map }),
);
// Old bookmarks still open the public lobby, not a separate invite flow.
if (/^#[A-Z2-9]{8}$/i.test(location.hash))
  history.replaceState(null, "", location.pathname + location.search);
directory.setVisible(true);
el("leave").onclick = () => {
  solo = null;
  practice = false;
  const ws = socket;
  socket = null;
  ws?.close();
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
  text("menu-sound", el("sound").textContent);
  el("menu-sound").setAttribute("aria-pressed", String(!muted));
};
el("lock").onclick = () => send({ type: "lock" });
el("again").onclick = () =>
  solo ? startSolo(state.round + 1) : send({ type: "again" });
const drawLedger = stockLedger(el("shelves"), el("map"), (id) => {
  if (!watching() || state.disguise === id || menu.open) return;
  const type = faking ? "bluff" : "choose";
  if (faking) faking = false;
  send({ type, id });
  if (watching()) drawStock();
});
const playing = () => state?.phase === "hunt" && state.role === "hunter";
const watching = () =>
  state?.role === "hider" && ["hide", "hunt"].includes(state.phase);
const canPause = () => playing() || (watching() && !!solo);
const paint = () =>
  !menu.open && ((watching() && (world || failed)) || (playing() && world));
el("bluff").onclick = () => {
  if (!watching() || state.phase !== "hunt" || state.bluffIn) return;
  faking = !faking;
  drawStock();
};
el("camera").onclick = () => {
  pov = !pov;
  drawStock();
};
function radar(big) {
  el("radar").setAttribute("aria-pressed", String(big));
  el("radar").setAttribute(
    "aria-label",
    big ? "Shrink shop map" : "Enlarge shop map",
  );
}
el("radar").onclick = () =>
  radar(el("radar").getAttribute("aria-pressed") !== "true");
function drawStock() {
  const v = state,
    choosing = v.phase === "hide",
    p = shop.byId(v.disguise);
  const { aim, shot, hopIn, bluffIn } = v;
  const target = solo ? "Miso" : "Hunter";
  if (bluffIn) faking = false;
  drawLedger(v, shop, faking);
  text(
    "stock-title",
    choosing ? "Choose a disguise" : faking ? "Pick a decoy" : "Your disguise",
  );
  text("where", `${p.id} · ${stockName(p)}`);
  text("hop", choosing ? "" : hopIn ? `Hop in ${hopIn}s` : "Hop ready");
  text(
    "stock-help",
    choosing
      ? "Pick a pack. Lock in or wait for the timer."
      : faking
        ? "Tap another pack to shake it. You stay put."
        : hopIn
          ? bluffIn
            ? "Watch their aim while your hop recharges."
            : "Try a fake while your hop recharges."
          : "Tap a pack to hop. It wobbles when you land.",
  );
  show("lock", choosing);
  show("bluff", !choosing);
  el("bluff").disabled = bluffIn > 0;
  el("bluff").setAttribute("aria-pressed", String(faking));
  text(
    "bluff",
    faking
      ? "Cancel fake"
      : bluffIn
        ? `Fake wobble · ${bluffIn}s`
        : "Fake wobble",
  );
  el("camera").setAttribute("aria-pressed", String(pov));
  el("lookout").classList.toggle("flat", failed);
  show("camera", !!world);
  show("watch-aim", pov && !!world);
  text(
    "feed",
    failed
      ? "RADAR · 3D OFF"
      : !world
        ? "LOADING…"
        : pov
          ? "HUNTER POV"
          : "PROP CAM",
  );
  text("camera", pov ? "Prop cam" : "Hunter POV");
  const dist = Math.hypot(v.position.x - p.x, v.position.z - p.z);
  el("danger").classList.toggle("hot", !choosing && aim === p.id);
  text(
    "danger",
    choosing
      ? `${shop.name} · Shutters down`
      : shot
        ? v.tricked
          ? `Fooled them! ${shot}`
          : `Missed! Hit ${shot}`
        : aim === p.id
          ? "In their sights!"
          : aim
            ? `${target} aiming at ${aim}`
            : `${target} · ${dist.toFixed(1)} m${v.zoom ? " · Zoom" : ""}`,
  );
  const countdown =
    v.seconds > 40 ? v.seconds - 40 : v.seconds > 20 ? v.seconds - 20 : null;
  text(
    "call",
    choosing
      ? ""
      : v.bluff
        ? `Decoy · ${v.bluff}`
        : (v.hint && v.seconds % 20 >= 17) || (v.hint && v.seconds % 20 === 0)
          ? `Meow · ${v.hint.zone}`
          : countdown
            ? `Meow in ${countdown}s`
            : "Last stretch",
  );
}
const menu = el("pause");
const inControl = () => playing() && !menu.open;
function openMenu() {
  if (!canPause() || menu.open) return;
  if (solo) tickSolo({ type: "pause" });
  else
    send({
      type: "move",
      side: 0,
      front: 0,
      yaw: state.position.yaw,
      sprint: false,
    });
  if (!canPause()) return;
  document.querySelector(".tuning").hidden = watching();
  text("menu-label", watching() ? "Prop controls" : "Hunter controls");
  text("pause-title", solo ? "Shift paused" : "Hunter menu");
  text(
    "pause-status",
    solo
      ? "Miso and the clock are on break."
      : "Online game · The clock is still running.",
  );
  text("quit", solo ? "Back to lobby" : "Leave room");
  menu.showModal();
  input.release();
  clearTimeout(noteTimer);
  text("stage-note", "");
}
el("menu").onclick = el("prop-menu").onclick = openMenu;
window.addEventListener("keydown", (e) => {
  if (!watching() || menu.open || e.repeat) return;
  if (e.code === "Escape" && faking) {
    faking = false;
    drawStock();
  } else if (solo && (e.code === "Escape" || e.code === "KeyP")) openMenu();
});
menu.addEventListener("cancel", (event) => event.preventDefault());
el("resume").onclick = () => {
  menu.close();
  if (!canPause()) return;
  if (solo) tickSolo({ type: "resume" });
  el(watching() ? "prop-menu" : "stage").focus({ preventScroll: true });
  startFrames();
};
el("quit").onclick = () => el("leave").click();
el("menu-sound").onclick = () => el("sound").click();
window.addEventListener("blur", openMenu);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) openMenu();
});
let zoom = false;
function setZoom(value) {
  zoom = value;
  text("zoom", zoom ? "Zoom out" : "Zoom");
  el("zoom").setAttribute("aria-pressed", String(zoom));
}
function flash(note) {
  text("stage-note", note);
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => text("stage-note", ""), 1400);
}
el("zoom").onclick = () => {
  setZoom(!zoom);
  el("stage").focus({ preventScroll: true });
};
show("fullscreen", document.fullscreenEnabled);
el("fullscreen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    text("pause-status", "Fullscreen unavailable here.");
  }
};
document.addEventListener("fullscreenchange", () =>
  text(
    "fullscreen",
    document.fullscreenElement ? "Exit fullscreen" : "Fullscreen",
  ),
);
const input = controls(el("stage"), el("touchpad"), {
  active: inControl,
  pause: openMenu,
  zoom: setZoom,
  zoomed: () => zoom,
  flash,
  move: send,
  tag: (x, y) => {
    if (!world) return;
    const target = world.aim(x, y);
    if (!target) return flash("Aim at a gold-pad item. Dart saved.");
    send({ type: "tag", dir: target.dir });
  },
});
function frame(now) {
  if (!paint() || document.hidden) {
    frameId = 0;
    return;
  }
  if (watching()) {
    if (solo) tickSolo();
    if (!watching()) {
      frameId = 0;
      return;
    }
    if (world) world.watch(state, el("lookout"), now, pov);
    frameId = requestAnimationFrame(frame);
    return;
  }
  const dt = Math.min(0.07, (now - lastFrame) / 1000);
  lastFrame = now;
  const look = input.frame(dt, now);
  if (solo) {
    tickSolo();
    if (!playing()) {
      frameId = 0;
      return;
    }
    const stand = shop.stands.find((s) => s.name === state.hint.zone);
    const angle =
      Math.atan2(state.position.x - stand.x, state.position.z - stand.z) -
      look.yaw;
    text(
      "bearing",
      Math.cos(angle) > 0.97
        ? "Ahead"
        : Math.sin(angle) > 0
          ? "← Left"
          : "Right →",
    );
  }
  const focus = input.focus;
  const id = world.draw(
    state,
    look.yaw,
    look.pitch,
    now,
    zoom,
    focus,
    el("stage"),
  );
  text("aim-tag", id ? `${id} · ${stockName(shop.byId(id))}` : "");
  el("reticle").classList.toggle("locked", !!id && !focus.x && !focus.y);
  frameId = requestAnimationFrame(frame);
}
function startFrames() {
  if (!frameId && paint() && !document.hidden) {
    lastFrame = performance.now();
    frameId = requestAnimationFrame(frame);
  }
}
document.addEventListener("visibilitychange", startFrames);
function prepareScene() {
  if (world) world.select(shop);
  if (worldTask) return worldTask;
  failed = false;
  worldTask = import("./scene.js")
    .then(async ({ shopScene }) => {
      world = await shopScene(shop);
      world.select(shop);
      if (watching()) drawStock();
      text("stage-note", "");
      startFrames();
    })
    .catch((error) => {
      failed = true;
      if (watching()) {
        drawStock();
        startFrames();
      }
      console.warn("3D unavailable", error);
      text(
        "stage-note",
        "Shop failed to load. Check your connection and enable WebGL 2, then retry.",
      );
    });
  return worldTask;
}
function render(next) {
  const prev = state;
  state = next;
  const phase = state?.phase || "lobby",
    role = state?.role;
  const transition = phase !== prev?.phase || role !== prev?.role;
  if (transition) {
    text("notice", "");
    clearTimeout(noteTimer);
    if (world) text("stage-note", "");
    if (!playing()) {
      if (menu.open) menu.close();
      input.release();
    }
    document.body.classList.toggle("hunting", playing());
    document.body.classList.toggle("hiding", watching());
    show("prop-menu", watching() && !!solo);
    if (state) shop = getShop(state.map);
    if (!playing() && document.fullscreenElement === document.documentElement)
      document.exitFullscreen().catch(() => {});
    setZoom(false);
    text("aim-tag", "");
    text("leave", solo ? "Back to lobby" : "Leave room");
    show("tracker", !!solo && playing());
    show("receipt", phase === "result");
  }
  if (!state || prev?.round !== state.round || prev?.id !== state.id) {
    faking = pov = false;
    radar(false);
    input.reset();
    lastHint = "";
  }
  show("lobby", !state);
  directory.setVisible(!state);
  show("waiting", phase === "waiting");
  show("leave", !!state);
  show("shift", !!state && phase !== "waiting");
  show("stock", role === "hider" && (phase === "hide" || phase === "hunt"));
  show("shutter", role === "hunter" && phase === "hide");
  show("hunt", playing());
  show("result", phase === "result");
  if (!state) return;
  if (phase === "waiting") {
    // Warm the 3D feed in our own waiting room, not in browsing tabs.
    prepareScene();
    text("room-name", state.name);
    text("branch-name", `${shop.name} / 1 OF 2`);
    if (prev?.phase && prev.phase !== "waiting")
      text("notice", "The other player left. Your room is listed again.");
    return;
  }
  text(
    "round",
    `${solo ? "SOLO" : "SHIFT"} ${String(state.round).padStart(2, "0")}`,
  );
  text("role", role === "hunter" ? "Hunter" : "Prop");
  text("time", phase === "result" ? "—" : `${state.seconds}s`);
  text("darts", String(state.darts));
  if (transition && (phase === "hide" || phase === "hunt")) prepareScene();
  if (watching()) {
    drawStock();
    startFrames();
  }
  if (playing()) {
    if (transition) {
      if (!world && !el("stage-note").textContent)
        text("stage-note", "Stocking the shelves…");
      el("stage").focus({ preventScroll: true });
    }
    if (prev?.phase === "hunt" && prev.darts > state.darts) {
      flash(
        `Wrong item. ${state.darts} dart${state.darts === 1 ? "" : "s"} left.`,
      );
    }
    startFrames();
  }
  const hint = state.hint;
  show("hint", !solo && playing());
  if (solo && playing()) {
    text("aisle", `Meow! ${hint.zone}`);
    text("next-hop", state.hopIn ? `Hop in ${state.hopIn}s` : "Last aisle");
  } else
    text("hint", hint ? `Meow ${hint.n} · heard at the ${hint.zone}.` : "");
  if (phase === "hunt" && hint && lastHint !== `${state.round}:${hint.n}`) {
    lastHint = `${state.round}:${hint.n}`;
    meow();
  }
  if (phase === "result") {
    const p = shop.byId(state.reveal);
    text("receipt-title", `${shop.name} / END OF SHIFT`);
    text(
      "receipt",
      state.fooled ? `Darts spent on decoys: ${state.fooled}` : "",
    );
    if (solo && practice) {
      text(
        "verdict",
        state.result === "found" ? "Miso caught you!" : "You outfoxed Miso!",
      );
      text(
        "reveal",
        `${stockName(p)} · ${p.id} at the ${p.zone}. ${state.result === "out" ? "Miso ran out of darts." : state.result === "survived" ? "You survived the shift." : ""}`,
      );
      text("again", "Hide again");
      el("again").disabled = false;
      return;
    }
    if (solo) {
      const caught = state.result === "found";
      const record = personalBest(caught ? state.elapsedMs : Infinity);
      text(
        "verdict",
        caught
          ? "Caught Miso!"
          : state.result === "out"
            ? "Out of darts."
            : "Closing time.",
      );
      text(
        "reveal",
        `Miso was hiding in the ${stockName(p).toLowerCase()} at the ${p.zone} (${p.id}).`,
      );
      text(
        "receipt",
        caught
          ? `${seconds(state.elapsedMs)} · ${record ? "New fastest catch!" : `Best ${seconds(best)}`}`
          : "Watch for the ears. Tag them before Miso hops!",
      );
      el("again").disabled = false;
      text("again", "Hunt again");
      return;
    }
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
      `${state.result === "found" ? "Hunter wins" : "Prop wins"} · ${stockName(p)}, ${p.id} at the ${p.zone}.`,
    );
    el("again").disabled = !!state.ready;
    text(
      "again",
      state.ready ? "Waiting for the other player…" : "Swap roles & play again",
    );
  }
}
