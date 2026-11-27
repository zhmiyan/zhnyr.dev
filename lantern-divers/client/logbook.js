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
      ? "Show browser bars"
      : "Hide browser bars";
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
    if (el.open) el.close();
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
  el.addEventListener("close", () => {
    clearInput();
    sync();
    if (document.body.classList.contains("dive"))
      stage.focus({ preventScroll: true });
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
    ashore,
    get showing() {
      return el.open;
    },
  };
}
