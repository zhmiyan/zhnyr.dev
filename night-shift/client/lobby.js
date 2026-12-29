import { getShop } from "./shop.js";
// The directory contains waiting seats, never round state. Only visible lobbies poll.
export function roomDirectory(list, status, join) {
  let visible = false,
    busy = false,
    timer,
    pending = null;
  const rows = new Map();
  function paint(rooms, message) {
    const ids = new Set(rooms.map((room) => room.id));
    for (const [id, row] of rows)
      if (!ids.has(id)) {
        row.remove();
        rows.delete(id);
      }
    // Keep existing buttons in place across refreshes (including keyboard focus).
    for (const room of rooms) {
      if (rows.has(room.id)) continue;
      const row = document.createElement("li"),
        name = document.createElement("strong"),
        seats = document.createElement("small"),
        button = document.createElement("button");
      name.textContent = room.name;
      seats.textContent = `${getShop(room.map).name} · ${room.players}/${room.capacity}`;
      button.type = "button";
      button.textContent = "Join";
      button.setAttribute("aria-label", `Join ${room.name}`);
      button.dataset.roomId = room.id;
      button.disabled = busy;
      button.onclick = () => join(room.id, room.map);
      row.append(name, seats, button);
      list.append(row);
      rows.set(room.id, row);
    }
    if (status.textContent !== message) status.textContent = message;
  }
  async function refresh() {
    clearTimeout(timer);
    pending?.abort();
    pending = null;
    if (!visible || document.hidden) return;
    const controller = new AbortController();
    pending = controller;
    const timeout = setTimeout(() => controller.abort(), 6500);
    let delay = 2500;
    try {
      const res = await fetch("./rooms", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) throw Error("directory unavailable");
      const { rooms } = await res.json();
      if (pending !== controller) return;
      paint(
        rooms,
        rooms.length
          ? "Pick a room with an open seat."
          : "No open rooms yet. Create one to play.",
      );
    } catch {
      if (pending === controller)
        paint([], "The room list couldn’t load. Retrying…");
      delay = 5000;
    } finally {
      clearTimeout(timeout);
      if (pending === controller) {
        pending = null;
        timer = setTimeout(refresh, delay);
      }
    }
  }
  document.addEventListener("visibilitychange", refresh);
  return {
    refresh,
    setVisible(on) {
      if (on !== visible) {
        visible = on;
        refresh();
      }
    },
    setBusy(value) {
      busy = value;
      for (const button of list.querySelectorAll("button"))
        button.disabled = value;
    },
  };
}
