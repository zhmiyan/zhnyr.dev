export function logbook({ stage, clearInput }) {
  const el = document.getElementById("logbook"),
    toggle = document.getElementById("log-toggle"),
    close = document.getElementById("close-log"),
    full = document.getElementById("native-full"),
    root = document.documentElement;
  let ownsFullscreen = false;
  function sync() {
    if (!document.fullscreenElement) ownsFullscreen = false;
    toggle.setAttribute("aria-expanded", String(el.open));
    full.hidden = !(document.fullscreenEnabled && root.requestFullscreen);
    full.textContent = document.fullscreenElement
      ? "Exit fullscreen"
      : "Fullscreen";
  }
  function open(workshop = false) {
    if (el.open || !document.body.classList.contains("dive")) return;
    clearInput();
    el.showModal();
    sync();
    if (workshop) {
      const gear = document.getElementById("upgrade");
      if (!gear.hidden && !gear.disabled) gear.focus();
    }
  }
  function dismiss() {
    if (!el.open) return;
    el.close();
    // Native close restores focus to the toggle before the queued close event.
    // Give the very next Space back to swimming, not to that button.
    if (document.body.classList.contains("dive"))
      stage.focus({ preventScroll: true });
  }
  function ashore() {
    dismiss();
    if (ownsFullscreen && document.fullscreenElement === root) {
      ownsFullscreen = false;
      document.exitFullscreen().catch(() => {});
    }
  }
  toggle.onclick = () => open();
  close.onclick = dismiss;
  el.addEventListener("cancel", (e) => {
    e.preventDefault();
    dismiss();
  });
  el.addEventListener("keydown", (e) => {
    if (
      e.code === "KeyJ" &&
      !e.repeat &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey
    ) {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    }
  });
  // The close event is queued: a new stroke may already have started after
  // the modal disappeared. Inputs were neutralized synchronously on open.
  el.addEventListener("close", () => {
    if (el.open) return;
    document.getElementById("log-feedback").hidden = true;
    sync();
  });
  // Keep native fullscreen explicit: browsers without the API still get the edge-to-edge dive.
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await root.requestFullscreen();
        ownsFullscreen = true;
        if (!document.body.classList.contains("dive")) ashore();
      }
    } catch {
      full.textContent = "Fullscreen unavailable";
    }
  };
  document.addEventListener("fullscreenchange", sync);
  sync();
  return {
    open,
    dismiss,
    ashore,
    get showing() {
      return el.open;
    },
  };
}
