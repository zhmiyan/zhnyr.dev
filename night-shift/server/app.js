import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { randomInt, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { WebSocketServer, WebSocket } from "ws";
import { Room } from "../core/room.js";

const root = new URL("../", import.meta.url);
const version = JSON.parse(
  readFileSync(new URL("package.json", root), "utf8"),
).version;
const assets = new Map(
  Object.entries({
    "/": "client/index.html",
    "/style.css": "client/style.css",
    "/app.js": "client/app.js",
    "/lobby.js": "client/lobby.js",
    "/scene.js": "client/scene.js",
    "/hunter.js": "client/hunter.js",
    "/camera.js": "client/camera.js",
    "/outfox.js": "core/outfox.js",
    "/store.js": "client/store.js",
    "/surfaces.js": "client/surfaces.js",
    "/art/labels.webp": "client/art/labels.webp",
    "/art/flavors.webp": "client/art/flavors.webp",
    "/art/shop.webp": "client/art/shop.webp",
    "/art/ads.webp": "client/art/ads.webp",
    "/art/rain.webp": "client/art/rain.webp",
    "/art/chilled.webp": "client/art/chilled.webp",
    "/art/pantry.webp": "client/art/pantry.webp",
    "/controls.js": "client/controls.js",
    "/ledger.js": "client/ledger.js",
    "/shop.js": "core/shop.js",
    "/solo.js": "core/solo.js",
    "/room.js": "core/room.js",
    "/space.js": "core/space.js",
    "/vendor/three.module.js": "node_modules/three/build/three.module.js",
    "/vendor/three.core.js": "node_modules/three/build/three.core.js",
  }),
);
export function makeServer({ origin }) {
  const rooms = new Map(),
    files = new Map();
  let nextTill = 1;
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
    if (path === "/rooms") {
      // Public summaries only. Never publish player views, disguises or positions.
      const open = Array.from(rooms.values())
        .filter((room) => room.joinable)
        .map(({ id, name, seats, shop }) => ({
          map: shop.id,
          id,
          name,
          players: seats.length,
          capacity: 2,
        }));
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      });
      return res.end(
        req.method === "HEAD" ? undefined : JSON.stringify({ rooms: open }),
      );
    }
    if (path === "/health") {
      res.writeHead(200, {
        "Content-Type": "text/plain",
        "X-Night-Shift-Version": version,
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
            : path.endsWith(".webp")
              ? "image/webp"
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
          r = new Room(
            randomUUID(),
            `Till ${String(nextTill++).padStart(2, "0")}`,
            randomInt,
            m.map,
          );
          rooms.set(r.id, r);
        } else if (m.type === "join") {
          r = rooms.get(m.id);
          if (r?.joinable && (m.map ?? "mart") !== r.shop.id)
            return warn(ws, "Map changed. Refresh the game to join.");
          if (!r?.joinable)
            return warn(
              ws,
              "That seat was taken or the room closed. Choose another room.",
            );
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
      if (!r.seats.length) rooms.delete(r.id);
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
