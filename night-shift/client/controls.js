// Keyboard + pointer/touch share one input model; clicking uses screen aim, not a prop ID.
export function controls(stage, pad, { active, move, tag }) {
  let yaw = 0,
    pitch = -0.095,
    drag = null,
    lastPacket = -1000,
    lastSent = "";
  const held = new Set();
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  function shoot(x = 0, y = 0) {
    if (active()) tag(x, y);
  }
  stage.addEventListener("pointerdown", (e) => {
    if (!active() || e.button !== 0) return;
    stage.focus({ preventScroll: true });
    stage.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5)
      drag.moved = true;
    if (drag.moved) {
      yaw -= (e.clientX - drag.x) * 0.005;
      pitch = clamp(pitch - (e.clientY - drag.y) * 0.004, -1.02, 1.02);
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  stage.addEventListener("pointerup", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const r = stage.getBoundingClientRect();
    if (!drag.moved)
      shoot(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      );
    drag = null;
  });
  stage.addEventListener("pointercancel", () => {
    drag = null;
  });
  const keys = new Set([
    "KeyW",
    "KeyS",
    "KeyA",
    "KeyD",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "Space",
  ]);
  window.addEventListener("keydown", (e) => {
    if (
      !active() ||
      !keys.has(e.code) ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.closest("input,button,textarea")
    )
      return;
    e.preventDefault();
    held.add(e.code);
    if (e.code === "Space" && !e.repeat) shoot();
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  window.addEventListener("blur", () => held.clear());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) held.clear();
  });
  for (const b of pad.querySelectorAll("button")) {
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      held.add(b.dataset.key);
    });
    for (const evt of ["pointerup", "pointercancel", "lostpointercapture"])
      b.addEventListener(evt, () => held.delete(b.dataset.key));
  }
  return {
    reset() {
      held.clear();
      drag = null;
      yaw = 0;
      pitch = -0.095;
      lastSent = "";
    },
    frame(dt, now) {
      const k = (key) => Number(held.has(key));
      yaw += (k("ArrowLeft") - k("ArrowRight")) * dt * 1.75;
      pitch = clamp(
        pitch + (k("ArrowUp") - k("ArrowDown")) * dt * 1.2,
        -1.02,
        1.02,
      );
      const front = k("KeyW") - k("KeyS"),
        side = k("KeyD") - k("KeyA");
      const rounded = Math.round(yaw * 1000) / 1000,
        sig = `${front},${side},${rounded}`;
      if (now - lastPacket >= 75 && (sig !== lastSent || front || side)) {
        move({ type: "move", front, side, yaw: rounded });
        lastPacket = now;
        lastSent = sig;
      }
      return { yaw, pitch };
    },
  };
}
