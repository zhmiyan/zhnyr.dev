// Relative mouse input and touch/drag share the same camera and normalized movement.
export function controls(
  stage,
  pad,
  { active, move, tag, pause, zoom, zoomed, flash },
) {
  const el = (id) => document.getElementById(id);
  const held = new Set();
  const focus = { x: 0, y: 0 };
  const sensitivity = el("sensitivity"),
    mouseLook = el("mouse-look");
  let yaw = 0,
    pitch = -0.095,
    lastPacket = -Infinity,
    lastSent = "";
  let drag = null,
    stick = null,
    side = 0,
    front = 0,
    running = false;
  let captureOrigin = null;
  let locked = false,
    requesting = false,
    aiming = false;
  const ownsMouse = () => document.pointerLockElement === stage;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const center = () => {
    focus.x = focus.y = 0;
  };
  function updateOptions(save = false) {
    el("gain").textContent = sensitivity.value + "%";
    el("look-tip").textContent = mouseLook.checked
      ? "Click the shop to aim · Esc for menu"
      : "Drag to look · Click to tag · Esc for menu";
    if (save)
      try {
        localStorage.setItem(
          "night-shift:aim",
          JSON.stringify({
            speed: Number(sensitivity.value),
            lock: mouseLook.checked,
          }),
        );
      } catch {
        /* private browsing: keep this session's settings */
      }
  }
  try {
    const saved = JSON.parse(localStorage.getItem("night-shift:aim"));
    if (Number.isFinite(saved?.speed)) sensitivity.value = saved.speed;
    if (saved?.lock === false) mouseLook.checked = false;
  } catch {
    /* default options */
  }
  if (!stage.requestPointerLock) {
    mouseLook.disabled = true;
    mouseLook.checked = false;
  }
  updateOptions();
  sensitivity.oninput = mouseLook.onchange = () => updateOptions(true);
  function turn(dx, dy, gain) {
    const rate =
      ((gain * Number(sensitivity.value)) / 100) * (zoomed() ? 0.52 : 1);
    yaw -= dx * rate;
    pitch = clamp(pitch - dy * rate, -1.02, 1.02);
    center();
  }
  function unlock() {
    captureOrigin = null;
    requesting = false;
    locked = false;
    document.body.classList.remove("mouse-locked");
    if (ownsMouse()) document.exitPointerLock();
  }
  function unavailable() {
    if (!requesting || ownsMouse()) return;
    requesting = false;
    mouseLook.checked = false;
    updateOptions();
    if (active()) flash("Mouse look unavailable. Drag to look, click to tag.");
  }
  document.addEventListener("pointerlockerror", unavailable);
  document.addEventListener("pointerlockchange", () => {
    if (ownsMouse()) {
      if (!active() || (!requesting && !locked)) return unlock();
      requesting = false;
      locked = true;
      drag = null;
      center();
      document.body.classList.add("mouse-locked");
      flash("Click to tag · Right-click to zoom · Esc for menu");
    } else if (locked) {
      unlock();
      if (active()) pause();
    }
  });
  // Mouse events allow a left shot while the right button is held down.
  stage.addEventListener("mousedown", (e) => {
    if (!active() || e.ctrlKey) return;
    if (e.button === 2) {
      e.preventDefault();
      aiming = true;
      zoom(true);
      return;
    }
    if (e.button !== 0 || !mouseLook.checked) return;
    e.preventDefault();
    if (ownsMouse() && locked) return tag(0, 0);
    if (requesting) return;
    stage.focus({ preventScroll: true });
    requesting = true;
    captureOrigin = { x: e.clientX, y: e.clientY };
    try {
      stage.requestPointerLock()?.catch(unavailable);
    } catch {
      unavailable();
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 2 && aiming) {
      aiming = false;
      zoom(false);
    }
  });
  stage.addEventListener("contextmenu", (e) => {
    if (active()) e.preventDefault();
  });
  document.addEventListener("mousemove", (e) => {
    if (!active() || !locked || !ownsMouse()) return;
    if (!e.movementX && !e.movementY) return;
    // Some browsers report the jump from the click to (0, 0) on capture.
    // Filter that one exact warp, never arbitrary fast turns during a hunt.
    const origin = captureOrigin;
    captureOrigin = null;
    if (origin && e.movementX === -origin.x && e.movementY === -origin.y)
      return;
    turn(e.movementX, e.movementY, 0.0026);
  });
  // Touch and the optional drag mode never try to grab the mouse. Suppress
  // compatibility mouse events so one touch can't also request a lock.
  stage.addEventListener("pointerdown", (e) => {
    if (!active() || e.button !== 0 || drag || ownsMouse()) return;
    if (e.pointerType === "mouse" && mouseLook.checked) return;
    e.preventDefault();
    stage.focus({ preventScroll: true });
    stage.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!active() || ownsMouse()) return;
    if (!drag && e.pointerType === "mouse" && !mouseLook.checked) {
      const r = stage.getBoundingClientRect();
      focus.x = (2 * (e.clientX - r.left)) / r.width - 1;
      focus.y = 1 - (2 * (e.clientY - r.top)) / r.height;
      return;
    }
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    turn(dx, dy, 0.005);
  });
  stage.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const tap = !drag.moved;
    drag = null;
    if (tap && active()) {
      const r = stage.getBoundingClientRect();
      tag(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      );
    }
  });
  stage.addEventListener("pointerleave", center);
  for (const evt of ["pointercancel", "lostpointercapture"])
    stage.addEventListener(evt, (e) => {
      if (drag?.id === e.pointerId) drag = null;
    });

  const thumb = el("thumb");
  function analog(e) {
    if (stick !== e.pointerId || !active()) return;
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2;
    const reach = r.width * 0.33,
      dist = Math.hypot(dx, dy),
      scale = Math.max(dist, reach);
    side = dist < 6 ? 0 : dx / scale;
    front = dist < 6 ? 0 : -dy / scale;
    running = dist >= reach * 0.95;
    pad.classList.toggle("sprinting", running);
    thumb.style.transform = `translate(${side * reach}px,${-front * reach}px)`;
  }
  function clearStick() {
    stick = null;
    side = front = 0;
    running = false;
    pad.classList.remove("sprinting");
    thumb.style.transform = "";
  }
  pad.addEventListener("pointerdown", (e) => {
    if (stick !== null || !active() || e.button !== 0) return;
    e.preventDefault();
    stick = e.pointerId;
    pad.setPointerCapture(stick);
    analog(e);
  });
  pad.addEventListener("pointermove", analog);
  for (const evt of ["pointerup", "pointercancel", "lostpointercapture"])
    pad.addEventListener(evt, (e) => {
      if (e.pointerId === stick) clearStick();
    });
  window.addEventListener("resize", () => {
    drag = null;
    clearStick();
  });
  el("fire").onclick = () => {
    if (active()) tag(0, 0);
  };
  const keys = new Set([
    "KeyW",
    "KeyS",
    "KeyA",
    "KeyD",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "ShiftLeft",
    "ShiftRight",
    "Space",
    "KeyZ",
  ]);
  window.addEventListener("keydown", (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Escape" || e.code === "KeyP") {
      if (!e.repeat) pause();
      return;
    }
    if (
      !keys.has(e.code) ||
      e.target.closest?.("input,textarea,select") ||
      (e.code === "Space" && e.target.closest?.("button"))
    )
      return;
    e.preventDefault();
    held.add(e.code);
    center();
    if (e.code === "Space" && !e.repeat) tag(0, 0);
    if (e.code === "KeyZ" && !e.repeat && !aiming) zoom(!zoomed());
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  function release() {
    held.clear();
    clearStick();
    drag = null;
    aiming = false;
    unlock();
    center();
    zoom(false);
    lastPacket = -Infinity;
    lastSent = "";
  }
  return {
    focus,
    release,
    reset() {
      release();
      yaw = 0;
      pitch = -0.095;
    },
    frame(dt, now) {
      const k = (key) => Number(held.has(key));
      const slow = zoomed() ? 0.52 : 1;
      yaw += (k("ArrowLeft") - k("ArrowRight")) * dt * 1.75 * slow;
      pitch = clamp(
        pitch + (k("ArrowUp") - k("ArrowDown")) * dt * 1.2 * slow,
        -1.02,
        1.02,
      );
      const f = clamp(front + k("KeyW") - k("KeyS"), -1, 1),
        s = clamp(side + k("KeyD") - k("KeyA"), -1, 1);
      const sprint = running || held.has("ShiftLeft") || held.has("ShiftRight");
      const rounded = Math.round(yaw * 1000) / 1000,
        tilt = Math.round(pitch * 1000) / 1000,
        zoom = zoomed(),
        sig = `${f},${s},${rounded},${tilt},${zoom},${sprint}`;
      if (now - lastPacket >= 75 && (sig !== lastSent || f || s)) {
        move({
          type: "move",
          front: f,
          side: s,
          yaw: rounded,
          pitch: tilt,
          zoom,
          sprint,
        });
        lastPacket = now;
        lastSent = sig;
      }
      return { yaw, pitch };
    },
  };
}
