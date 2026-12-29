import http from "node:http";
import manifest from "../package.json" with { type: "json" };
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { WebSocketServer, WebSocket } from "ws";
import { boot } from "../core/physics.js";
import { Match } from "../core/match.js";
import { CLASSIC, TABLES, FOILS, nextLayout } from "../core/table.js";
const root = new URL("../", import.meta.url),
  assets = new Map(
    Object.entries({
      "/": "client/index.html",
      "/style.css": "client/style.css",
      "/main.js": "client/main.js",
      "/board.js": "client/board.js",
      "/art.js": "client/art.js",
      "/express.js": "client/express.js",
      "/bay.webp": "client/bay.webp",
      "/twins.webp": "client/twins.webp",
      "/metal.js": "client/metal.js",
      "/table.js": "core/table.js",
      "/sea.js": "core/sea.js",
      "/ocean.js": "client/ocean.js",
      "/hunt.js": "client/hunt.js",
      "/claw.webp": "client/claw.webp",
      "/boba.webp": "client/boba.webp",
      "/zest.webp": "client/zest.webp",
      "/sail.webp": "client/sail.webp",
      "/sea.webp": "client/sea.webp",
      "/vendor/three.module.js": "node_modules/three/build/three.module.js",
      "/vendor/three.core.js": "node_modules/three/build/three.core.js",
    }),
  );
// Keep the complete module graph under one fresh path. The edge may cache
// .js for hours, including relative imports of a newly loaded entry module.
for (const [path, file] of [...assets]) {
  if (path !== "/") assets.set(`/v${manifest.version}${path}`, file);
}
const CAPACITY = 4;
export async function makeServer({ origin }) {
  await boot();
  const tables = new Map(),
    peers = new WeakMap(),
    cache = new Map();
  let next = 1;
  const joinable = (t) =>
    t.mode === "party" && !t.game && t.seats.length < CAPACITY;
  const server = http.createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      `default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' ${origin.replace(/^http/, "ws")}; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`,
    );
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405, { Allow: "GET, HEAD" });
      return res.end();
    }
    if (path === "/health" || path === "/tables") {
      const health = path === "/health";
      res.writeHead(200, {
        "Content-Type": health ? "text/plain" : "application/json",
        "Cache-Control": "no-store",
      });
      return res.end(
        req.method === "HEAD"
          ? undefined
          : health
            ? `bottle-cap-cup: ok v${manifest.version}`
            : JSON.stringify({
                tables: [...tables.values()].filter(joinable).map((t) => ({
                  id: t.id,
                  name: t.name,
                  layout: t.layout,
                  players: t.seats.length,
                  open: CAPACITY - t.seats.length,
                })),
              }),
      );
    }
    if (!assets.has(path)) {
      res.writeHead(404);
      return res.end();
    }
    try {
      if (!cache.has(path))
        cache.set(path, await readFile(new URL(assets.get(path), root)));
      res.writeHead(200, {
        "Content-Type":
          path === "/"
            ? "text/html; charset=utf-8"
            : path.endsWith(".webp")
              ? "image/webp"
              : path.endsWith(".css")
                ? "text/css"
                : "text/javascript",
        "Cache-Control":
          path === "/" ? "public, no-cache, no-transform" : "no-cache",
      });
      res.end(req.method === "HEAD" ? undefined : cache.get(path));
    } catch {
      res.writeHead(500);
      res.end("Table asset unavailable.");
    }
  });
  const wsServer = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
    perMessageDeflate: false,
  });
  server.on("upgrade", (req, socket, head) => {
    if (
      req.url !== "/socket" ||
      req.headers.origin !== origin ||
      wsServer.clients.size >= 104
    ) {
      socket.destroy();
      return;
    }
    wsServer.handleUpgrade(req, socket, head, (w) =>
      wsServer.emit("connection", w),
    );
  });
  function publish(t, now) {
    const game = t.game?.view(now) || {
      phase: "waiting",
      mode: t.mode,
      layout: t.layout,
      now,
    };
    t.seats.forEach((w, you) => {
      if (w.readyState !== WebSocket.OPEN) return;
      if (w.bufferedAmount > 65536) {
        w.terminate();
        return;
      }
      w.send(
        JSON.stringify({
          ...game,
          id: t.id,
          name: t.name,
          you,
          players: t.seats.length,
          foils: t.seats.map((peer) => peers.get(peer).foil),
          ready: t.votes.has(w),
          readyCount: t.votes.size,
          note: t.note,
        }),
      );
    });
  }
  const begin = (t, now) => {
    t.game = new Match(
      t.seats.length,
      t.mode,
      now,
      t.layout,
      t.round % t.seats.length,
    );
    t.round++;
    t.layout = nextLayout(t.layout);
    t.votes.clear();
    t.note = "";
  };
  const warn = (w, error) => w.send(JSON.stringify({ error }));
  wsServer.on("connection", (w) => {
    const s = {
      table: null,
      seen: Date.now(),
      count: 0,
      window: 0,
      alive: true,
    };
    peers.set(w, s);
    w.on("error", () => w.terminate());
    w.on("pong", () => (s.alive = true));
    w.on("message", (raw, binary) => {
      const now = Date.now();
      if (now - s.window >= 1000) {
        s.window = now;
        s.count = 0;
      }
      if (binary || ++s.count > 24) {
        w.close(1008, "Please reconnect.");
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
      let t = s.table;
      if (!t) {
        if (m.type !== "solo" && m.version !== manifest.version)
          return warn(w, "A new train has arrived. Please reload to play.");
        s.foil = Number.isInteger(m.foil) && FOILS[m.foil] ? m.foil : 0;
        if (["create", "solo", "run", "boss"].includes(m.type)) {
          if (
            (m.type === "boss" ||
              (m.type === "create" && m.layout !== undefined)) &&
            (!Number.isInteger(m.layout) || !TABLES[m.layout]?.boss)
          )
            return warn(w, "Choose a Soda Sea boss.");
          if (
            m.type === "run" &&
            (!Number.isInteger(m.layout) ||
              m.layout < CLASSIC.length ||
              !TABLES[m.layout]?.stars)
          )
            return warn(w, "Pick a Star Run stop.");
          if (tables.size >= 64)
            return warn(w, "All tables are busy. Try again soon.");
          const mode = m.type === "create" ? "party" : m.type;
          t = {
            id: randomUUID(),
            mode,
            layout: mode === "solo" ? 0 : (m.layout ?? 0),
            name:
              mode === "boss"
                ? "Soda Sea"
                : mode === "run"
                  ? "Star Run"
                  : mode === "solo"
                    ? "Solo practice"
                    : `Café table ${String(next++).padStart(2, "0")}`,
            seats: [],
            round: 0,
            votes: new Set(),
            game: null,
            note: "",
          };
          tables.set(t.id, t);
        } else if (m.type === "join") {
          t = tables.get(m.id);
          if (!t || !joinable(t))
            return warn(
              w,
              "That party is full or already playing. Pick another table.",
            );
        } else return;
        t.seats.push(w);
        s.table = t;
        if (t.mode !== "party") begin(t, now);
        publish(t, now);
        return;
      }
      let dirty = t.game?.advance(now) || false;
      if (m.type === "spot" && t.game) {
        // Out-of-band: never reset an in-progress drag, selected skill or clock.
        const spot = t.game.spot(t.seats.indexOf(w), m);
        if (spot)
          for (const peer of t.seats) {
            if (
              peer.readyState === WebSocket.OPEN &&
              peer.bufferedAmount <= 65536
            )
              peer.send(JSON.stringify({ spot }));
          }
      } else if (m.type === "pick" && !t.game) {
        if (
          t.seats[0] !== w ||
          !Number.isInteger(m.layout) ||
          !TABLES[m.layout]
        )
          return warn(w, "Only the host can pick a table.");
        t.layout = m.layout;
        dirty = true;
      } else if (m.type === "start" && !t.game) {
        if (t.seats[0] !== w || t.seats.length < 2)
          return warn(w, "The host starts when at least two caps are seated.");
        begin(t, now);
        dirty = true;
      } else if (m.type === "again" && t.game?.phase === "result") {
        if (!t.votes.has(w)) {
          if ((t.mode !== "party" && m.retry === true) || t.game.raid?.hp > 0)
            t.layout = t.game.layout;
          t.votes.add(w);
          if (t.votes.size === t.seats.length) begin(t, now);
          dirty = true;
        }
      } else if (t.game)
        dirty = t.game.play(t.seats.indexOf(w), m, now) || dirty;
      if (dirty) publish(t, now);
    });
    w.on("close", () => {
      const t = s.table;
      if (!t) return;
      t.seats = t.seats.filter((x) => x !== w);
      if (!t.seats.length) {
        tables.delete(t.id);
        return;
      }
      t.game = null;
      t.votes.clear();
      t.note = "A player left. Your table is open again.";
      publish(t, Date.now());
    });
  });
  const clock = setInterval(() => {
    const now = Date.now();
    for (const t of tables.values()) if (t.game?.advance(now)) publish(t, now);
  }, 90);
  const clean = setInterval(() => {
    const now = Date.now();
    for (const w of wsServer.clients) {
      const p = peers.get(w);
      if (!p.alive || now - p.seen > (p.table ? 900000 : 90000)) w.terminate();
      else {
        p.alive = false;
        w.ping();
      }
    }
  }, 30000);
  return {
    http: server,
    stop() {
      clearInterval(clock);
      clearInterval(clean);
      for (const w of wsServer.clients) w.terminate();
      wsServer.close();
      server.closeAllConnections();
      return new Promise((done) => server.close(done));
    },
  };
}
