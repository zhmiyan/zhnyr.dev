import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { readFile } from "node:fs/promises";
import { WebSocketServer, WebSocket } from "ws";
import { Room } from "../core/room.js";

const root = new URL("../", import.meta.url);
const assets = new Map(
  Object.entries({
    "/": "client/index.html",
    "/style.css": "client/style.css",
    "/app.js": "client/app.js",
    "/scene.js": "client/scene.js",
    "/controls.js": "client/controls.js",
    "/ledger.js": "client/ledger.js",
    "/shop.js": "core/shop.js",
    "/vendor/three.module.js": "node_modules/three/build/three.module.js",
    "/vendor/three.core.js": "node_modules/three/build/three.core.js",
  }),
);
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const roomCode = () =>
  Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join(
    "",
  );

export function makeServer({ origin }) {
  const rooms = new Map(),
    files = new Map();
  const http = createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' ${origin.replace(/^http/, "ws")}; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`,
    );
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405, { Allow: "GET, HEAD" });
      return res.end();
    }
    if (path === "/health") {
      res.writeHead(200, {
        "Content-Type": "text/plain",
        "Cache-Control": "no-store",
      });
      return res.end("night-shift: ok");
    }
    if (!assets.has(path)) {
      res.writeHead(404);
      return res.end();
    }
    try {
      if (!files.has(path))
        files.set(path, await readFile(new URL(assets.get(path), root)));
      res.writeHead(200, {
        "Content-Type":
          path === "/"
            ? "text/html; charset=utf-8"
            : path.endsWith(".css")
              ? "text/css"
              : "text/javascript",
        // Preserve the first-party-only HTML at the proxy; other assets can still be compressed.
        "Cache-Control":
          path === "/" ? "public, no-cache, no-transform" : "no-cache",
      });
      res.end(req.method === "HEAD" ? undefined : files.get(path));
    } catch {
      res.writeHead(500);
      res.end("Shop file unavailable.");
    }
  });
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
    perMessageDeflate: false,
  });
  http.on("upgrade", (req, socket, head) => {
    if (
      req.url !== "/socket" ||
      req.headers.origin !== origin ||
      wss.clients.size >= 96
    ) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws));
  });
  const sessions = new WeakMap();
  function broadcast(room, now) {
    for (const ws of room.seats) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      if (ws.bufferedAmount > 32768) {
        ws.terminate();
        continue;
      }
      const text = JSON.stringify(room.view(ws, now)),
        s = sessions.get(ws);
      if (text !== s.previous) {
        s.previous = text;
        ws.send(text);
      }
    }
  }
  const warn = (ws, error) => ws.send(JSON.stringify({ error }));
  wss.on("connection", (ws) => {
    const s = {
      room: null,
      previous: null,
      seen: Date.now(),
      window: 0,
      count: 0,
      alive: true,
    };
    sessions.set(ws, s);
    ws.on("error", () => ws.terminate());
    ws.on("pong", () => {
      s.alive = true;
    });
    ws.on("message", (raw, binary) => {
      const now = Date.now();
      if (now - s.window >= 1000) {
        s.window = now;
        s.count = 0;
      }
      if (binary || ++s.count > 40) {
        ws.close(1008, "Please reconnect.");
        return;
      }
      let m;
      try {
        m = JSON.parse(raw);
      } catch {
        return;
      }
      if (!m || typeof m.type !== "string") return;
      s.seen = now;
      if (!s.room) {
        let r;
        if (m.type === "create") {
          if (rooms.size >= 32)
            return warn(ws, "All tills are busy. Try again shortly.");
          let code;
          do {
            code = roomCode();
          } while (rooms.has(code));
          r = new Room(code);
          rooms.set(code, r);
        } else if (m.type === "join") {
          const code =
            typeof m.code === "string" ? m.code.trim().toUpperCase() : "";
          r = rooms.get(code);
          if (!r || r.seats.length >= 2)
            return warn(ws, "That room is full or no longer open.");
        } else return;
        r.join(ws, now);
        s.room = r;
      } else s.room.act(ws, m, now);
      broadcast(s.room, now);
    });
    ws.on("close", () => {
      const r = s.room;
      if (!r) return;
      r.leave(ws);
      if (!r.seats.length) rooms.delete(r.code);
      else broadcast(r, Date.now());
    });
  });
  const clock = setInterval(() => {
    const now = Date.now();
    for (const r of rooms.values())
      if (r.phase === "hide" || r.phase === "hunt") {
        r.step(now);
        broadcast(r, now);
      }
  }, 65);
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const w of wss.clients) {
      const s = sessions.get(w);
      if (!s.alive || now - s.seen > (s.room ? 900000 : 120000)) {
        w.terminate();
        continue;
      }
      s.alive = false;
      w.ping();
    }
  }, 30000);
  function stop() {
    clearInterval(clock);
    clearInterval(sweep);
    for (const w of wss.clients) w.terminate();
    wss.close();
    http.closeAllConnections();
    return new Promise((resolve) => http.close(resolve));
  }
  return { http, stop };
}
