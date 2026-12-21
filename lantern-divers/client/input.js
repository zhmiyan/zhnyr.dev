import { cameraControls } from "./look.js";
// Translation and heading are shared across desktop, keyboard-only and touch input.
export function controls(stage, stick, rise, sink, { active, act }) {
  const held = new Set();
  let pad = null,
    axis = [0, 0],
    yaw = 0,
    pitch = -0.18;
  const vertical = new Map(),
    cap = (v, a, b) => Math.max(a, Math.min(b, v));
  function padAt(e) {
    const r = stick.getBoundingClientRect(),
      x = (e.clientX - r.left - r.width / 2) / (r.width * 0.37),
      y = (r.top + r.height / 2 - e.clientY) / (r.height * 0.37),
      n = Math.max(1, Math.hypot(x, y));
    axis = [x / n, y / n];
    stick.firstElementChild.style.transform = `translate(${axis[0] * 15}px,${-axis[1] * 15}px)`;
  }
  const endPad = () => {
    pad = null;
    axis = [0, 0];
    stick.firstElementChild.style.transform = "";
  };
  stick.onpointerdown = (e) => {
    if (!active() || pad !== null) return;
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
    neutral: clearHeld,
    turn: (dx, dy) => {
      yaw -= dx;
      pitch = cap(pitch - dy, -0.92, 0.82);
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
    "KeyQ",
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
    if (moveKeys.has(e.code)) {
      if (
        e.code === "Space" &&
        e.target.closest("button:focus-visible,summary")
      )
        return;
      e.preventDefault();
      if (!e.repeat) held.add(e.code);
    } else if (!e.repeat && ["KeyE", "KeyF", "KeyR", "KeyJ"].includes(e.code)) {
      e.preventDefault();
      act(
        { KeyE: "interact", KeyF: "ping", KeyR: "face", KeyJ: "logbook" }[
          e.code
        ],
      );
    }
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  function clearHeld() {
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
    reset() {
      cancel();
      yaw = 0;
      pitch = -0.18;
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
        -0.92,
        0.82,
      );
    },
    read(dt) {
      const k = (s) => Number(held.has(s));
      yaw += (k("ArrowLeft") - k("ArrowRight")) * dt * 1.8;
      pitch = cap(
        pitch + (k("ArrowUp") - k("ArrowDown")) * dt * 1.2,
        -0.92,
        0.82,
      );
      return {
        yaw,
        pitch,
        f: cap(k("KeyW") - k("KeyS") + axis[1], -1, 1),
        s: cap(k("KeyD") - k("KeyA") + axis[0], -1, 1),
        v: cap(
          k("Space") -
            k("KeyQ") +
            [...vertical.values()].reduce((a, b) => a + b, 0),
          -1,
          1,
        ),
      };
    },
  };
}
