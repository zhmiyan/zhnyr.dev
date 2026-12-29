import {
  tripLog,
  extraActions,
  extraKeys,
  keyChoices,
} from "./shared/pilot.js";
import { announce, show, text } from "./hud.js";
const $ = (id) => document.getElementById(id);
const setting = "lantern-divers/extra-keys-v1";
const touchRows = [
  ["Move", "Push the left stick. Drag the water to look."],
  ["Depth", "Hold ▲ Up or ▼ Dive. Use a second thumb while swimming."],
  [
    "Compass",
    "Tap to face the marker. Hold to swim when the compass offers it.",
  ],
  [
    "Gold button",
    "Take, recover or hand in. It appears when you’re close enough.",
  ],
  ["Pulse", "Light the reef, call your crew or use the named action."],
  ["Air", "Tap the gauge for a refill route. Tap again to cancel."],
];
const keyboardRows = [
  ["W A S D", "Swim · Shift for speed"],
  [
    "Mouse",
    "Click water to steer. Esc releases. Drag or turn with arrow keys instead.",
  ],
  ["Space / C", "Rise / dive · Q also dives"],
  ["R / hold G", "Face marker / follow a guided route"],
  [
    "E / F",
    "Gold action / lantern pulse. Left / right click also work while steering.",
  ],
  ["H", "Route to air or cancel the detour"],
  ["M / J", "Map / logbook"],
  ["V / Z / B", "Camera / zoom / photo album"],
  ["?", "Open or close this guide"],
];
export function pilotUI({ hud, input, book, guide, state }) {
  const modal = $("guidebook"),
    log = tripLog({
      getItem: (k) => localStorage.getItem(k),
      setItem: (k, v) => localStorage.setItem(k, v),
    });
  const coarse = matchMedia("(pointer:coarse)"),
    tabs = [...modal.querySelectorAll("[data-topic]")],
    selectors = new Map();
  let assignments = {},
    previous = "",
    returnTo = null;
  try {
    assignments = extraKeys(JSON.parse(localStorage.getItem(setting)));
  } catch {}
  function options() {
    for (const [name, el] of selectors) {
      el.value = assignments[name] || "";
      for (const opt of el.options)
        opt.disabled =
          !!opt.value &&
          opt.value !== el.value &&
          Object.values(assignments).includes(opt.value);
    }
  }
  function save() {
    options();
    try {
      localStorage.setItem(setting, JSON.stringify(assignments));
      text("key-status", "Saved in this browser.");
    } catch {
      text("key-status", "Changed for this tab only.");
    }
  }
  for (const [id, title] of Object.entries(extraActions)) {
    const label = document.createElement("label"),
      select = document.createElement("select");
    select.id = "bind-" + id;
    select.add(new Option("None", ""));
    for (const code of keyChoices) select.add(new Option(code.slice(3), code));
    select.onchange = () => {
      assignments = extraKeys({ ...assignments, [id]: select.value });
      save();
    };
    label.append(title, select);
    selectors.set(id, select);
    $("key-options").append(label);
  }
  $("key-reset").onclick = () => {
    assignments = {};
    save();
  };
  options();
  function topic(which) {
    for (const t of tabs) {
      const name = t.dataset.topic;
      t.setAttribute("aria-pressed", String(name === which));
      show(name, name === which);
    }
    modal.querySelector(".guide-pages").scrollTop = 0;
  }
  for (const t of tabs) t.onclick = () => topic(t.dataset.topic);
  function open(which) {
    const s = state();
    if (modal.open) return;
    if (document.querySelector("dialog[open]:not(#logbook)")) return;
    if (s?.phase === "dive" && s.crew.find((m) => m.slot === s.you).air < 25) {
      announce("Low air · follow the refill marker first.");
      return;
    }
    input.clear();
    returnTo = document.activeElement;
    const touch = coarse.matches,
      level = !$("follow-pitch").checked;
    text(
      "guide-swim",
      touch
        ? "Hold the compass to swim to a request marker. Or tap it to aim, then push the stick forward."
        : "Hold G to follow the lights. Or press R to aim, then hold W. Release to stop.",
    );
    if (level)
      text(
        "guide-swim",
        $("guide-swim").textContent +
          " Level swim is on: change depth manually unless following the lights.",
      );
    text(
      "swim-style",
      level
        ? "Level swim · forward keeps your depth. Use Up or Dive on touch, Space or C on keyboard."
        : "Swim where you look · aim down to descend. Change this in Logbook.",
    );
    const list = $("key-guide");
    list.replaceChildren();
    for (const [control, effect] of touch
      ? [...touchRows, ...keyboardRows]
      : [...keyboardRows, ...touchRows]) {
      const dt = document.createElement("dt"),
        dd = document.createElement("dd");
      dt.textContent = control;
      dd.textContent = effect;
      list.append(dt, dd);
    }
    $("key-setup").open = false;
    text("key-status", "");
    topic(which);
    modal.showModal();
    air(s);
  }
  function close() {
    if (!modal.open) return;
    modal.close();
    if (book.showing) $("log-help").focus({ preventScroll: true });
    else if (state()?.phase === "dive")
      $("stage").focus({ preventScroll: true });
    else if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
  }
  $("shore-help").onclick = () => open("begin");
  $("log-help").onclick = () => open("inputs");
  $("crew-help").onclick = $("wait-help").onclick = () => open("team");
  $("guide-close").onclick = close;
  modal.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        e.repeat ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.target.closest("input,textarea,select")
      )
        return;
      if (e.key === "?" || e.code === "Slash") {
        e.preventDefault();
        if (modal.open) close();
        else open("inputs");
      }
    },
    true,
  );
  function air(s) {
    const diving = s?.phase === "dive";
    show("guide-air", diving);
    if (!diving) return;
    const remaining = s.crew.find((m) => m.slot === s.you).air;
    text("guide-air", `Air ${remaining}% · the dive continues while you read.`);
    if (remaining < 25) {
      close();
      if (book.showing) book.dismiss();
      announce("Low air! Swim to the refill marker.");
    }
  }
  function shore() {
    const caption = log.shore();
    if (caption && !guide.ferry.arrived) text("story-mark", caption);
    text(
      "first-cue",
      caption
        ? "Dive solo to continue, or join a crew."
        : "Start here · Find Mina’s bell solo or as a crew.",
    );
  }
  function refresh(s, old, event) {
    if (old?.phase !== s?.phase || s?.id !== old?.id) {
      close();
      input.endAssist();
    }
    if (modal.open) air(s);
    if (!s) {
      shore();
      return;
    }
    if (s.phase !== "dive") {
      text(
        "boarding",
        s.you === s.host
          ? "Friends: open the game, then Join this boat under Open crews. Launch once everyone is aboard."
          : "Your host launches. One request is enough for everyone. Choose a side trip together in Map.",
      );
      return;
    }
    const me = s.crew.find((m) => m.slot === s.you);
    if (me.warp !== old?.crew?.find((m) => m.slot === s.you)?.warp)
      input.endAssist();
    log.record(s, old, event);
    const leg = hud.leg;
    text(
      "plan-name",
      `${s.mode === "crew" ? `You · D${s.you + 1} / ` : ""}${leg?.title || $("mission").textContent}`,
    );
    text("plan-text", leg?.detail || $("objective").textContent);
    const sig = log.lines.join("|");
    if (sig !== previous) {
      previous = sig;
      $("recent-log").replaceChildren(
        ...log.lines.map((message) => {
          const el = document.createElement("li");
          el.textContent = message;
          return el;
        }),
      );
      show("recap", !!sig);
      text("map-last", log.lines[0] || "");
      show("map-last", !!sig);
    }
  }
  function explain() {
    const leg = hud.leg;
    if (leg) {
      announce(leg.why);
      return;
    }
    const hint = $("steer-tip").textContent;
    announce(
      hint || $("objective").textContent || "Open Map for a destination.",
    );
  }
  return {
    open,
    refresh,
    shore,
    explain,
    binding: (key) =>
      Object.keys(assignments).find((action) => assignments[action] === key),
  };
}
