import { cameraControls } from "./look.js";
const pitchLimit = 1.32;
// Project forward motion onto the view, not onto the surface. Manual depth
// takes precedence, so a diver can ascend even while looking at the bottom.
export function stroke({ forward, side, lift, pitch, follow, fast }) {
  const tilt = follow && !lift && Math.abs(pitch) > 0.035 ? pitch : 0;
  const rate = (fast ? 1 : 0.78) / Math.max(1, Math.hypot(forward, side, lift));
  return {
    f: forward * Math.cos(tilt) * rate,
    s: side * rate,
    v: (lift || forward * Math.sin(tilt) || 0) * rate,
  };
}
export function stickAxes(x, y) {
  const r = Math.hypot(x, y),
    dead = 0.12;
  if (r <= dead) return [0, 0];
  const gain = Math.min(1, (r - dead) / (1 - dead)) / r;
  return [x * gain, y * gain];
}
// Browsers may omit the second finger's click while the swim stick is held.
// Only that finger acts on contact. Single taps can still slide off to cancel.
export function bindDiveAction(button, fire) {
  let handled = null;
  button.addEventListener("pointerdown", (e) => {
    handled = null;
    if (e.pointerType !== "touch" || e.isPrimary || button.disabled) return;
    handled = e.pointerId;
    e.preventDefault();
    fire();
  });
  button.addEventListener("click", (e) => {
    if (
      button.disabled ||
      (e.pointerType === "touch" && e.pointerId === handled)
    )
      return;
    fire();
  });
}

// Translation and heading are shared across desktop, keyboard-only and touch input.
export function controls(
  stage,
  stick,
  rise,
  sink,
  { active, act, course, bindings, strokeTo },
) {
  const held = new Set();
  const compass = document.getElementById("face");
  let assist = null,
    finger = null,
    timer = null;
  function endAssist() {
    clearTimeout(timer);
    timer = null;
    finger = null;
    if (assist) {
      assist = null;
      delete compass.dataset.sailing;
    }
  }
  function startAssist(key, route) {
    if (
      !active() ||
      !route ||
      course()?.hold !== route ||
      held.size ||
      pad !== null ||
      vertical.size
    )
      return;
    assist = { key, route };
    compass.dataset.sailing = "true";
  }
  // Tap still aims. A hold affects normal movement only while the same
  // request leg is live. Don't inherit a press across a crew pickup or warp.
  compass.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || !active()) return;
    const route = course()?.hold;
    if (!route) return;
    endAssist();
    finger = e.pointerId;
    compass.setPointerCapture(finger);
    timer = setTimeout(() => startAssist("pointer", route), 260);
  });
  for (const name of ["pointerup", "lostpointercapture", "pointercancel"])
    compass.addEventListener(name, (e) => {
      if (e.pointerId === finger) endAssist();
    });
  compass.addEventListener("contextmenu", (e) => e.preventDefault());
  const follow = document.getElementById("follow-pitch"),
    pref = "lantern-divers/aim-swim-v1";
  try {
    follow.checked = localStorage.getItem(pref) !== "off";
  } catch {}
  follow.onchange = () => {
    try {
      localStorage.setItem(pref, follow.checked ? "on" : "off");
    } catch {}
  };
  let pad = null,
    axis = [0, 0],
    yaw = 0,
    pitch = 0;
  const vertical = new Map(),
    cap = (v, a, b) => Math.max(a, Math.min(b, v));
  function padAt(e) {
    const r = stick.getBoundingClientRect(),
      x = (e.clientX - r.left - r.width / 2) / (r.width * 0.37),
      y = (r.top + r.height / 2 - e.clientY) / (r.height * 0.37);
    axis = stickAxes(x, y);
    stick.firstElementChild.style.transform = `translate(${axis[0] * 15}px,${-axis[1] * 15}px)`;
  }
  const endPad = () => {
    pad = null;
    axis = [0, 0];
    stick.firstElementChild.style.transform = "";
  };
  stick.onpointerdown = (e) => {
    if (!active() || pad !== null) return;
    endAssist();
    e.preventDefault();
    e.stopPropagation();
    stick.setPointerCapture(e.pointerId);
    pad = e.pointerId;
    padAt(e);
  };
  stick.onpointermove = (e) => {
    if (e.pointerId === pad) padAt(e);
  };
  for (const evt of ["pointerup", "pointercancel", "lostpointercapture"])
    stick.addEventListener(evt, (e) => {
      if (e.pointerId === pad) endPad();
    });
  const look = cameraControls(stage, {
    active,
    use: () => act("interact"),
    pulse: () => act("ping"),
    neutral: clearHeld,
    turn: (dx, dy) => {
      endAssist();
      yaw -= dx;
      pitch = cap(pitch - dy, -pitchLimit, pitchLimit);
    },
    slider: document.getElementById("mouse-sensitivity"),
    readout: document.getElementById("mouse-speed-label"),
    hint: document.getElementById("mouse-hint"),
  });
  for (const [btn, value] of [
    [rise, 1],
    [sink, -1],
  ]) {
    btn.onpointerdown = (e) => {
      if (!active()) return;
      e.preventDefault();
      e.stopPropagation();
      endAssist();
      btn.setPointerCapture(e.pointerId);
      vertical.set(e.pointerId, value);
      btn.classList.add("active");
    };
    for (const evt of ["pointerup", "pointercancel", "lostpointercapture"])
      btn.addEventListener(evt, (e) => {
        vertical.delete(e.pointerId);
        btn.classList.remove("active");
      });
  }
  const moveKeys = new Set([
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "KeyC",
    "KeyQ",
    "ShiftLeft",
    "ShiftRight",
    "Space",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
  ]);
  window.addEventListener("keydown", (e) => {
    if (
      !active() ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.closest("input,textarea,select")
    )
      return;
    const extra = bindings(e.code);
    if (e.code === "KeyG" || extra === "guide") {
      e.preventDefault();
      if (!e.repeat) {
        const route = course()?.hold;
        if (route) startAssist(e.code, route);
        else act("guide");
      }
      return;
    }
    if (extra && extra !== "rise" && extra !== "sink") {
      e.preventDefault();
      if (!e.repeat) act(extra);
      return;
    }
    if (moveKeys.has(e.code) || extra === "rise" || extra === "sink") {
      endAssist();
      if (
        e.code === "Space" &&
        e.target.closest("button:focus-visible,summary")
      )
        return;
      if (!e.code.startsWith("Shift")) e.preventDefault();
      if (!e.repeat) {
        held.add(e.code);
        if (!e.code.startsWith("Shift")) look.keyboard();
      }
    } else if (
      !e.repeat &&
      [
        "KeyE",
        "KeyF",
        "KeyR",
        "KeyJ",
        "KeyM",
        "KeyH",
        "KeyV",
        "KeyB",
        "KeyZ",
      ].includes(e.code)
    ) {
      e.preventDefault();
      act(
        {
          KeyE: "interact",
          KeyF: "ping",
          KeyR: "face",
          KeyJ: "logbook",
          KeyH: "air",
          KeyM: "map",
          KeyV: "camera",
          KeyB: "album",
          KeyZ: "zoom",
        }[e.code],
      );
    }
  });
  window.addEventListener("keyup", (e) => {
    held.delete(e.code);
    if (assist?.key === e.code) endAssist();
  });
  function clearHeld() {
    endAssist();
    held.clear();
    endPad();
    vertical.clear();
    rise.classList.remove("active");
    sink.classList.remove("active");
  }
  function cancel() {
    clearHeld();
    look.release();
  }
  window.addEventListener("pagehide", cancel);
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancel();
  });
  return {
    clear: cancel,
    endAssist,
    reset() {
      cancel();
      yaw = 0;
      pitch = 0;
    },
    face(from, to) {
      const flat = Math.hypot(to[0] - from[0], to[2] - from[2]);
      if (Math.hypot(flat, to[1] - from[1]) < 0.1) return;
      if (flat > 0.08) yaw = Math.atan2(-(to[0] - from[0]), -(to[2] - from[2]));
      pitch = cap(
        Math.atan2(
          to[1] - from[1],
          Math.max(0.1, Math.hypot(to[0] - from[0], to[2] - from[2])),
        ),
        -pitchLimit,
        pitchLimit,
      );
    },
    read(dt, from) {
      const path = assist && course();
      if (assist && (!active() || path?.hold !== assist.route)) endAssist();
      if (assist) {
        const u = strokeTo(from, path.at, yaw);
        yaw = u.yaw;
        pitch = u.pitch;
        return u;
      }
      const k = (s) => Number(held.has(s));
      yaw += (k("ArrowLeft") - k("ArrowRight")) * dt * 1.8;
      pitch = cap(
        pitch + (k("ArrowUp") - k("ArrowDown")) * dt * 1.2,
        -pitchLimit,
        pitchLimit,
      );
      const down =
        held.has("KeyC") ||
        held.has("KeyQ") ||
        [...held].some((code) => bindings(code) === "sink") ||
        [...vertical.values()].includes(-1);
      const up =
        held.has("Space") ||
        [...held].some((code) => bindings(code) === "rise") ||
        [...vertical.values()].includes(1);
      const motion = stroke({
        forward: cap(k("KeyW") - k("KeyS") + axis[1], -1, 1),
        side: cap(k("KeyD") - k("KeyA") + axis[0], -1, 1),
        lift: Number(up) - Number(down),
        pitch,
        follow: follow.checked,
        fast:
          held.has("ShiftLeft") ||
          held.has("ShiftRight") ||
          pad !== null ||
          vertical.size > 0,
      });
      return { yaw, pitch, ...motion };
    },
  };
}
