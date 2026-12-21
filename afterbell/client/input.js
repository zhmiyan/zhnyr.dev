// Actions are sampled by the fixed clock. Reset on every modal, cancelled touch and focus change.
export function controls({
  surface,
  stick,
  dash,
  swing,
  skill,
  active,
  pause,
  touch,
}) {
  const held = new Set(),
    pointers = new Set();
  let drag = null,
    vx = 0,
    vz = 0,
    edge = false,
    cast = false,
    tap = false;
  function reset() {
    held.clear();
    pointers.clear();
    drag = null;
    vx = vz = 0;
    cast = tap = edge = false;
    stick.firstElementChild.style.transform = "";
    swing.classList.remove("down");
    dash.classList.remove("down");
  }
  const movement = new Set([
    "KeyW",
    "KeyS",
    "KeyA",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
  ]);
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.code === "Escape" || e.code === "KeyP") && !e.repeat) {
      if (pause(e.code)) e.preventDefault();
      return;
    }
    if (!active()) return;
    if (
      !movement.has(e.code) &&
      !["Space", "ShiftLeft", "ShiftRight", "KeyJ", "KeyE"].includes(e.code)
    )
      return;
    e.preventDefault();
    held.add(e.code);
    if (!e.repeat && ["Space", "ShiftLeft", "ShiftRight"].includes(e.code))
      edge = true;
    if (!e.repeat && e.code === "KeyJ") tap = true;
    if (!e.repeat && e.code === "KeyE") cast = true;
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  function key(...names) {
    return names.some((n) => held.has(n)) ? 1 : 0;
  }
  function stickAt(e) {
    const r = stick.getBoundingClientRect(),
      a = (e.clientX - r.left - r.width / 2) / (r.width * 0.36),
      b = (e.clientY - r.top - r.height / 2) / (r.height * 0.36),
      l = Math.max(1, Math.hypot(a, b));
    vx = a / l;
    vz = b / l;
    stick.firstElementChild.style.transform = `translate(${vx * r.width * 0.27}px,${vz * r.height * 0.27}px)`;
  }
  stick.onpointerdown = (e) => {
    if (!active() || drag !== null) return;
    drag = e.pointerId;
    stick.setPointerCapture(drag);
    stickAt(e);
  };
  stick.onpointermove = (e) => {
    if (drag === e.pointerId) stickAt(e);
  };
  const end = (e) => {
    if (drag === e.pointerId) {
      drag = null;
      vx = vz = 0;
      stick.firstElementChild.style.transform = "";
    }
  };
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    stick.addEventListener(name, end);
  function handle(el, isDash) {
    el.addEventListener("pointerdown", (e) => {
      if (
        !active() ||
        e.button !== 0 ||
        (el === surface && e.pointerType !== "mouse")
      )
        return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      if (isDash) {
        edge = true;
      } else {
        pointers.add(e.pointerId);
        tap = true;
      }
      if (el !== surface) el.classList.add("down");
    });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"])
      el.addEventListener(n, (e) => {
        pointers.delete(e.pointerId);
        if (el !== surface) el.classList.remove("down");
      });
  }
  handle(swing, false);
  handle(dash, true);
  handle(surface, false);
  // Browsers don't synthesize a click for the second finger on a joystick.
  skill.onpointerdown = (e) => {
    if (!active() || skill.disabled || e.button !== 0) return;
    e.preventDefault();
    cast = true;
  };
  skill.onclick = (e) => {
    if (!e.detail && active() && !skill.disabled) cast = true; // keyboard and assistive technology
  };
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "touch") touch();
    },
    { passive: true },
  );
  window.addEventListener("blur", reset);
  return {
    reset,
    sample() {
      const v = {
        x: key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft") + vx,
        z: key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp") + vz,
        dash: edge,
        skill: cast,
        swing: Boolean(tap || pointers.size || key("KeyJ")),
      };
      cast = edge = tap = false;
      return v;
    },
  };
}
