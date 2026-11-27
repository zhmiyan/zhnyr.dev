import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { Store } from "./store.js";
import { fleet } from "./fleet.js";
const root = new URL("../", import.meta.url);
const assets = new Map([
  ["/", "client/index.html"],
  ["/style.css", "client/style.css"],
  ["/dive.css", "client/dive.css"],
  ["/logbook.js", "client/logbook.js"],
  ["/harbor.webp", "client/harbor.webp"],
  ["/quality.js", "client/quality.js"],
  ...["main", "hud", "input", "scene", "scenery", "models"].map((m) => [
    `/${m}.js`,
    `client/${m}.js`,
  ]),
  ["/shared/world.js", "shared/world.js"],
  ["/content/tideglass.js", "content/tideglass.js"],
  ["/vendor/three.module.js", "node_modules/three/build/three.module.js"],
  ["/vendor/three.core.js", "node_modules/three/build/three.core.js"],
]);
export function makeApp({ origin, file, prefix = "/" }) {
  const store = new Store(file),
    cache = new Map();
  let budget = 80,
    budgetAt = Date.now();
  const identify = (req) => {
    const raw = (req.headers.cookie || "")
      .split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith("ld_guest="));
    return raw ? store.session(raw.slice(9)) : null;
  };
  const http = createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      `default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' ${origin.replace(/^http/, "ws")}; img-src 'self' data:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'`,
    );
    const json = (status, data) => {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(req.method === "HEAD" ? undefined : JSON.stringify(data));
    };
    if (path === "/session") {
      if (req.method !== "POST" || req.headers.origin !== origin)
        return json(403, { error: "Use the game page." });
      try {
        let guest = identify(req);
        if (!guest) {
          const now = Date.now();
          budget = Math.min(80, budget + (now - budgetAt) / 1000);
          budgetAt = now;
          if (budget < 1)
            return json(429, {
              error: "The harbor is busy. Try again in a moment.",
            });
          budget--;
          guest = store.create();
          res.setHeader(
            "Set-Cookie",
            `ld_guest=${guest.token}; Path=${prefix}; HttpOnly; SameSite=Strict; Max-Age=15552000${origin.startsWith("https:") ? "; Secure" : ""}`,
          );
        }
        return json(200, { journal: guest.profile });
      } catch {
        return json(503, { error: "Journal storage unavailable." });
      }
    }
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405, { Allow: "GET, HEAD" });
      return res.end();
    }
    if (path === "/health")
      return json(200, { game: "lantern-divers", ok: true });
    if (path === "/crews") return json(200, { crews: rooms.list() });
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
            : path.endsWith(".css")
              ? "text/css"
              : path.endsWith(".webp")
                ? "image/webp"
                : "text/javascript",
        "Cache-Control":
          path === "/" ? "public, no-cache, no-transform" : "no-cache",
      });
      res.end(req.method === "HEAD" ? undefined : cache.get(path));
    } catch {
      res.writeHead(500);
      res.end("Harbor file unavailable.");
    }
  });
  const rooms = fleet(http, { origin, identify, store });
  return {
    http,
    stop() {
      rooms.close();
      http.closeAllConnections();
      return new Promise((done) =>
        http.close(() => {
          store.close();
          done();
        }),
      );
    },
  };
}
