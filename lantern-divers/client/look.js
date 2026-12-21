// A click on open water opts a mouse into relative look. A drag is always a drag, including on touch.
// Native pointer lock, not a hidden CSS cursor: the browser owns the escape gesture.
export function cameraControls(
  stage,
  { active, turn, use, pulse, neutral, slider, readout, hint },
) {
  const doc = stage.ownerDocument,
    can =
      typeof stage.requestPointerLock === "function" &&
      typeof doc.exitPointerLock === "function",
    owns = () => doc.pointerLockElement === stage;
  const pref = "lantern-divers/mouse-speed-v1";
  let gain = 1,
    drag = null,
    wanted = false,
    wasLocked = false,
    denied = false,
    attempt = 0,
    warp = null;
  function cursor(mode = "free") {
    stage.dataset.cursor = mode;
  }
  function keyboard() {
    if (!owns() && !drag) cursor("keyboard");
  }
  function setGain(n) {
    gain = Number.isFinite(n)
      ? Math.max(0.5, Math.min(2, Math.round(n * 10) / 10))
      : 1;
    slider.value = String(gain);
    readout.textContent = gain.toFixed(1) + "×";
  }
  try {
    const v = localStorage.getItem(pref);
    if (v !== null) setGain(Number(v));
  } catch {}
  setGain(gain);
  slider.addEventListener("input", () => setGain(slider.valueAsNumber));
  slider.addEventListener("change", () => {
    try {
      localStorage.setItem(pref, String(gain));
    } catch {}
  });
  function label() {
    const locked = owns() && wanted;
    cursor(locked ? "locked" : "free");
    hint.textContent = locked
      ? "WASD swim · Shift fast · Space up · C down · Esc cursor"
      : !can
        ? "Drag to look · Arrow keys also turn"
        : denied
          ? "Drag to look · Click water to retry mouse look"
          : "Click the water to steer · Esc releases";
  }
  function look(dx, dy, mouse) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    turn(
      dx * (mouse ? 0.0036 * gain : 0.006),
      dy * (mouse ? 0.0036 * gain : 0.0045),
    );
  }
  function reject(n) {
    if (n !== attempt || !wanted || owns()) return;
    wanted = false;
    warp = null;
    denied = true;
    label();
  }
  function engage(e) {
    if (!can || wanted || owns() || !active() || doc.hidden) return;
    const n = ++attempt;
    warp = [Math.round(e.clientX), Math.round(e.clientY)];
    wanted = true;
    try {
      stage.requestPointerLock()?.catch(() => reject(n));
    } catch {
      reject(n);
    }
  }
  function release() {
    attempt++;
    wanted = false;
    drag = null;
    warp = null;
    if (owns()) doc.exitPointerLock();
    label();
  }
  doc.addEventListener("pointerlockchange", () => {
    if (owns()) {
      if (!wanted || !active() || doc.hidden) {
        release();
        return;
      }
      drag = null;
      wasLocked = true;
      denied = false;
    } else if (wasLocked) {
      wasLocked = false;
      wanted = false;
      neutral();
    }
    label();
  });
  doc.addEventListener("pointerlockerror", () => reject(attempt));
  doc.addEventListener("mousemove", (e) => {
    if (!owns()) {
      if (stage.dataset.cursor === "keyboard" && (e.movementX || e.movementY))
        cursor();
      return;
    }
    if (!wanted || !active() || (!e.movementX && !e.movementY)) return;
    // A browser may report the jump from the press coordinates to (0,0)
    // when lock starts. Ignore only that exact first displacement.
    const first = warp;
    warp = null;
    if (first && e.movementX === -first[0] && e.movementY === -first[1]) return;
    look(e.movementX, e.movementY, true);
  });
  stage.addEventListener("contextmenu", (e) => {
    if (owns() && active()) e.preventDefault();
  });
  doc.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stage.dataset.cursor === "keyboard") cursor();
    if ((e.key === "Escape" || e.key === "Tab") && (wanted || owns()))
      release();
  });
  stage.addEventListener("pointerdown", (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (owns()) {
      if (wanted && e.pointerType === "mouse") {
        if (e.button === 0) use();
        if (e.button === 2) {
          e.preventDefault();
          pulse();
        }
      }
      return;
    }
    if (e.button !== 0) return;
    if (drag || e.target.closest("#touch,button,a,input,select,textarea"))
      return;
    stage.focus({ preventScroll: true });
    stage.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      mouse: e.pointerType === "mouse",
      x: e.clientX,
      y: e.clientY,
      x0: e.clientX,
      y0: e.clientY,
      moved: false,
    };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!active() || owns() || drag?.id !== e.pointerId) return;
    const x = e.clientX,
      y = e.clientY;
    if (drag.mouse && !drag.moved && Math.hypot(x - drag.x0, y - drag.y0) <= 4)
      return;
    if (drag.mouse && !drag.moved) cursor("drag");
    drag.moved = true;
    look(x - drag.x, y - drag.y, drag.mouse);
    drag.x = x;
    drag.y = y;
  });
  stage.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const click =
      drag.mouse &&
      !drag.moved &&
      e.isTrusted &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) <= 4;
    drag = null;
    cursor();
    if (click) engage(e);
  });
  for (const name of ["lostpointercapture", "pointercancel"])
    stage.addEventListener(name, (e) => {
      if (drag?.id === e.pointerId) {
        drag = null;
        cursor();
      }
    });
  label();
  return { release, keyboard };
}
