// Two independent pointers: left thumb translates; right drag orbits; separate Up/Dive holds.
export function controls(stage, stick, rise, sink, { active, act }) {
  const held = new Set();
  let pad = null,
    look = null,
    axis = [0, 0],
    yaw = 0,
    pitch = -0.08;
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
  stage.addEventListener("pointerdown", (e) => {
    if (
      !active() ||
      look ||
      e.button !== 0 ||
      e.target.closest("#touch,button,a")
    )
      return;
    stage.focus({ preventScroll: true });
    stage.setPointerCapture(e.pointerId);
    look = { n: e.pointerId, x: e.clientX, y: e.clientY };
  });
  stage.addEventListener("pointermove", (e) => {
    if (look?.n !== e.pointerId) return;
    yaw -= (e.clientX - look.x) * 0.006;
    pitch = cap(pitch - (e.clientY - look.y) * 0.0045, -0.92, 0.82);
    look.x = e.clientX;
    look.y = e.clientY;
  });
  for (const evt of ["pointerup", "pointercancel", "lostpointercapture"])
    stage.addEventListener(evt, (e) => {
      if (look?.n === e.pointerId) look = null;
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
      if (e.code === "Space" && e.target.closest("button,summary")) return;
      e.preventDefault();
      held.add(e.code);
    } else if (!e.repeat && ["KeyE", "KeyF", "KeyR"].includes(e.code)) {
      e.preventDefault();
      act({ KeyE: "interact", KeyF: "ping", KeyR: "face" }[e.code]);
    }
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  function cancel() {
    held.clear();
    endPad();
    vertical.clear();
    rise.classList.remove("active");
    sink.classList.remove("active");
    look = null;
  }
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancel();
  });
  return {
    clear: cancel,
    reset() {
      cancel();
      yaw = 0;
      pitch = -0.08;
    },
    face(from, to) {
      yaw = Math.atan2(-(to[0] - from[0]), -(to[2] - from[2]));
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
