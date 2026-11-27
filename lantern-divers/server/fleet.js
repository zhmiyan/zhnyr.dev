import { randomUUID } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import { Expedition } from "../domain/expedition.js";
import { district } from "../shared/world.js";
// Owns ephemeral membership only; no player-supplied position, journal or reward is accepted.
export function fleet(http, { origin, identify, store }) {
  const wss = new WebSocketServer({
      noServer: true,
      maxPayload: 768,
      perMessageDeflate: false,
    }),
    rooms = new Map(),
    active = new Set(),
    peers = new WeakMap();
  let serial = 1,
    closing = false;
  const open = (r) =>
    r.e.mode === "crew" && r.e.phase === "waiting" && r.seats.size < 4;
  const list = () =>
    [...rooms.values()]
      .filter(open)
      .map((r) => ({ id: r.id, name: r.name, players: r.seats.size }));
  http.on("upgrade", (req, socket, head) => {
    if (
      req.url !== "/socket" ||
      req.headers.origin !== origin ||
      wss.clients.size >= 96
    ) {
      socket.destroy();
      return;
    }
    let user;
    try {
      user = identify(req);
    } catch {}
    if (!user) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (w) =>
      wss.emit("connection", w, user),
    );
  });
  function publish(r, now) {
    r.lastMotion = null;
    for (const [slot, w] of r.seats) {
      if (w.readyState !== WebSocket.OPEN) continue;
      if (w.bufferedAmount > 49152) {
        w.terminate();
        continue;
      }
      w.send(
        JSON.stringify({ ...r.e.view(slot, now), id: r.id, name: r.name }),
      );
    }
  }
  function movement(r, now) {
    const m = r.e.motion(now),
      packed = JSON.stringify(m);
    if (packed === r.lastMotion) return;
    r.lastMotion = packed;
    const msg = JSON.stringify({ type: "motion", now, ...m });
    for (const w of r.seats.values()) {
      if (w.readyState !== WebSocket.OPEN) continue;
      if (w.bufferedAmount > 49152) w.terminate();
      else w.send(msg);
    }
  }
  const warn = (w, error) => w.send(JSON.stringify({ error }));
  wss.on("connection", (w, user) => {
    const p = {
      room: null,
      slot: null,
      seen: Date.now(),
      alive: true,
      window: 0,
      count: 0,
    };
    peers.set(w, p);
    w.on("error", () => w.terminate());
    w.on("pong", () => (p.alive = true));
    w.on("message", (raw, binary) => {
      const now = Date.now();
      if (now - p.window >= 1000) {
        p.window = now;
        p.count = 0;
      }
      if (binary || ++p.count > 40) {
        w.close(1008, "Reconnect to the harbor.");
        return;
      }
      let m;
      try {
        m = JSON.parse(raw);
      } catch {
        return;
      }
      if (!m || typeof m.type !== "string") return;
      p.seen = now;
      try {
        let r = p.room;
        if (!r) {
          if (active.has(user.key))
            return warn(
              w,
              "This journal is diving in another tab. Leave that dive first.",
            );
          if (m.type === "solo" || m.type === "create") {
            if (rooms.size >= 48)
              return warn(w, "The harbor is busy. Try again shortly.");
            const mode = m.type === "solo" ? "solo" : "crew";
            r = {
              id: randomUUID(),
              name:
                mode === "solo"
                  ? "Solo voyage"
                  : `Lantern crew ${String(serial++).padStart(2, "0")}`,
              seats: new Map(),
              e: new Expedition(district, mode, (rows) => store.commit(rows)),
            };
            rooms.set(r.id, r);
          } else if (m.type === "join") {
            r = rooms.get(m.id);
            if (!r || !open(r))
              return warn(w, "That crew has launched or filled up.");
          } else return;
          // Refresh the journal at admission too: a previously opened idle socket may hold an older snapshot.
          const session = store.byKey(user.key);
          if (!session) throw Error("Missing journal");
          p.slot = r.e.add(user.key, session.profile);
          p.room = r;
          r.seats.set(p.slot, w);
          active.add(user.key);
          publish(r, now);
          return;
        }
        if (m.type === "move") {
          r.e.move(p.slot, m, now);
          return;
        }
        const verdict = r.e.act(p.slot, m.type, now);
        if (verdict.ok) publish(r, now);
        else warn(w, verdict.why);
      } catch {
        warn(
          w,
          "The harbor could not confirm that action. Your banked journal was not reset.",
        );
      }
    });
    w.on("close", () => {
      const r = p.room;
      if (!r) return;
      active.delete(user.key);
      r.e.leave(p.slot);
      r.seats.delete(p.slot);
      if (!r.seats.size) rooms.delete(r.id);
      else if (!closing) publish(r, Date.now());
    });
  });
  let ticks = 0,
    last = performance.now();
  const clock = setInterval(() => {
    const t = performance.now(),
      dt = Math.min(0.08, (t - last) / 1000);
    last = t;
    ticks++;
    const now = Date.now();
    for (const r of rooms.values())
      if (r.e.phase === "dive") {
        const before = r.e.event.n;
        r.e.tick(dt, now);
        if (r.e.event.n !== before) publish(r, now);
        else if (ticks % 2 === 0) movement(r, now);
      }
  }, 50);
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const w of wss.clients) {
      const p = peers.get(w);
      if (!p.alive || now - p.seen > (p.room ? 1200000 : 90000)) {
        w.terminate();
        continue;
      }
      p.alive = false;
      w.ping();
    }
  }, 30000);
  return {
    list,
    close() {
      closing = true;
      clearInterval(clock);
      clearInterval(sweep);
      for (const w of wss.clients) w.terminate();
      wss.close();
    },
  };
}
