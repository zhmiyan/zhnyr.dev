import http from "node:http";
import pkg from "../package.json" with { type: "json" };
import { randomBytes } from "node:crypto";
import { performance } from "node:perf_hooks";
import { WebSocketServer, WebSocket } from "ws";
import { jobs, knownJob } from "../game/club.js";
import { bank, signal, choosing, offer, firstStop } from "../game/overtime.js";
import { depart, onward, knownTour, tours } from "../game/express.js";
import { tickCrew, seatView, choose } from "../game/shift.js";
import { lines, limit } from "../game/station.js";
import { knownRule } from "../game/rules.js";
import { dropMail } from "../game/post.js";
import { protocol } from "../game/protocol.js";
import { roleId } from "../game/loadout.js";
import { buy, leaveShop } from "../game/fares.js";
const cap = { rooms: 12, sockets: 48, seats: 4, queue: 49152 };
const blank = () => ({ x: 0, z: 0, swing: false, dash: false, skill: false });
// The public directory contains waiting crews only. No account, private save or device identity is transmitted.
export function makeDepot({ origin = "", fallback } = {}) {
  const rooms = new Map(),
    clients = new Set(),
    ws = new WebSocketServer({
      noServer: true,
      maxPayload: 512,
      perMessageDeflate: false,
    });
  const api = http.createServer((req, res) => {
    const path = req.url.split("?")[0];
    if (req.method === "GET" && (path === "/crews" || path === "/health")) {
      res.writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(
        JSON.stringify(
          path === "/health"
            ? { ok: true, game: "afterbell", protocol, version: pkg.version }
            : [...rooms.values()]
                .filter((r) => !r.state && r.seats.size < cap.seats)
                .map((r) => ({
                  id: r.id,
                  line: r.line,
                  rule: r.rule,
                  tour: r.tour,
                  ...(r.overtime ? { overtime: true } : {}),
                  ...(r.job ? { job: r.job } : {}),
                  count: r.seats.size,
                })),
        ),
      );
    } else if (fallback) fallback(req, res);
    else res.writeHead(404).end();
  });
  const expected = () => origin || "http://127.0.0.1:" + api.address().port;
  api.on("upgrade", (req, socket, head) => {
    if (
      req.url !== "/socket" ||
      req.headers.origin !== expected() ||
      clients.size >= cap.sockets
    ) {
      socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      return;
    }
    ws.handleUpgrade(req, socket, head, (s) => ws.emit("connection", s));
  });
  function send(c, msg) {
    const sock = c.sock;
    if (sock.readyState !== WebSocket.OPEN) return;
    if (sock.bufferedAmount > cap.queue) {
      sock.terminate();
      return;
    }
    sock.send(
      JSON.stringify(msg, (_k, v) =>
        typeof v === "number" && !Number.isInteger(v)
          ? Math.round(v * 1000) / 1000
          : v,
      ),
    );
  }
  function info(r) {
    for (const c of r.seats.values())
      send(c, {
        type: "room",
        id: r.id,
        line: r.line,
        rule: r.rule,
        tour: r.tour,
        job: r.job,
        overtime: r.overtime,
        host: r.host,
        you: c.slot,
        playing: !!r.state,
        seats: [...r.seats.values()].map((v) => ({
          slot: v.slot,
          role: v.role,
        })),
      });
  }
  function frame(r) {
    if (!r.state) return;
    const events = r.state.events.splice(0);
    for (const c of r.seats.values())
      send(c, {
        type: "frame",
        host: r.host,
        you: c.slot,
        state: seatView(r.state, c.slot),
        events,
      });
  }
  function leave(c) {
    const r = c.room;
    if (!r) return;
    c.room = null;
    r.seats.delete(c.slot);
    if (!r.seats.size) {
      rooms.delete(r.id);
      return;
    }
    if (r.host === c.slot) r.host = r.seats.keys().next().value;
    if (r.state) {
      dropMail(r.state, c.slot);
      if (r.state.run) {
        delete r.state.run.votes[c.slot];
        delete r.state.run.votes[r.host];
      }
      r.state.crew = r.state.crew.filter((a) => a.slot !== c.slot);
      r.state.p = r.state.crew[0].p;
    }
    info(r);
    frame(r);
  }
  function join(c, r, role) {
    let slot = 1;
    while (r.seats.has(slot)) slot++;
    c.slot = slot;
    c.room = r;
    c.role = roleId(role);
    c.input = blank();
    c.inputTime = 0;
    r.seats.set(slot, c);
    r.last = Date.now();
    info(r);
  }
  function launch(r, connection = false, choice) {
    const shift = connection
      ? onward(r.state, choice)
      : depart({
          line: r.line,
          rule: r.rule,
          tour: r.tour,
          job: r.job,
          overtime: r.overtime,
          seats: [...r.seats.values()].map((c) => ({
            slot: c.slot,
            role: c.role,
          })),
        });
    if (!shift) return;
    r.state = shift;
    r.line = shift.line;
    r.rule = shift.rule;
    r.job = shift.job?.id ?? "";
    for (const c of r.seats.values()) c.input = blank();
    info(r);
    frame(r);
  }
  ws.on("connection", (sock) => {
    const c = {
      sock,
      room: null,
      live: true,
      born: Date.now(),
      credit: 60,
      window: Date.now(),
    };
    clients.add(c);
    sock.on("pong", () => {
      c.live = true;
    });
    sock.on("error", () => {});
    sock.on("close", () => {
      clients.delete(c);
      leave(c);
    });
    sock.on("message", (data, bin) => {
      const now = Date.now();
      c.credit = Math.min(60, c.credit + (now - c.window) * 0.055);
      c.window = now;
      if (--c.credit < 0 || bin) {
        sock.close(1008, "Input limit");
        return;
      }
      let m;
      try {
        m = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (!m || typeof m !== "object" || Array.isArray(m)) return;
      // Only scalar catalogue IDs cross the wire; all resulting game values come from the host catalogue.
      if (
        typeof m.type !== "string" ||
        ["role", "line", "id"].some(
          (k) =>
            m[k] !== undefined &&
            (typeof m[k] !== "string" || m[k].length > 32),
        )
      )
        return;
      const r = c.room;
      const fail = (text) => send(c, { type: "notice", text });
      if (!r) {
        if (m.protocol !== protocol)
          return fail("Reload Afterbell for the new Night Line, then rejoin.");
        if (m.type === "create") {
          const rule = m.rule === undefined ? "standard" : m.rule;
          if (!knownRule(rule))
            return fail("Unknown night rule. Choose another.");
          const tour = m.tour === undefined ? "" : m.tour;
          if (tour !== "" && !knownTour(tour))
            return fail("Unknown express ticket.");
          const job = m.job === undefined ? "" : m.job;
          if (job !== "" && (!knownJob(job) || tour))
            return fail(
              "Unknown job or conflicting ticket. Choose a local job.",
            );
          const overtime = m.overtime === undefined ? false : m.overtime;
          if (typeof overtime !== "boolean" || (overtime && (tour || job)))
            return fail("Choose Overtime on its own.");
          if (rooms.size >= cap.rooms)
            return fail("The depot is full. Try another crew or play solo.");
          const n = {
            id: randomBytes(4).toString("hex"),
            tour,
            job,
            overtime,
            line: overtime
              ? firstStop
              : job
                ? jobs[job].line
                : tour
                  ? tours[tour].stops[0]
                  : Object.hasOwn(lines, m.line)
                    ? m.line
                    : "mothline",
            rule: overtime ? "standard" : rule,
            host: 1,
            seats: new Map(),
            state: null,
            last: now,
            born: now,
          };
          rooms.set(n.id, n);
          join(c, n, m.role);
        } else if (m.type === "join") {
          const n = rooms.get(m.id);
          if (!n || n.state || n.seats.size >= cap.seats)
            return fail("That crew is no longer waiting.");
          join(c, n, m.role);
        }
        return;
      }
      if (m.type === "leave") {
        leave(c);
        sock.close(1000, "Left crew");
        return;
      }
      if (m.type === "input") {
        if (!r.state || !["play", "boarding"].includes(r.state.phase)) return;
        const x = m.x,
          z = m.z;
        if (!Number.isFinite(x) || !Number.isFinite(z)) return;
        c.input.x = limit(x, -1, 1);
        c.input.z = limit(z, -1, 1);
        c.input.swing = m.swing === true;
        c.input.dash ||= m.dash === true;
        c.input.skill ||= m.skill === true;
        c.inputTime = now;
        if (x || z || c.input.dash || c.input.swing || c.input.skill)
          r.last = now;
        return;
      }
      if (c.slot !== r.host) {
        if (m.type === "signal" && signal(r.state, c.slot, m.id, m.stop)) {
          r.last = now;
          frame(r);
        }
        return;
      }
      if (m.type === "launch" && !r.state && r.seats.size >= 2) {
        r.last = now;
        launch(r);
        return;
      }
      if (!r.state) return;
      let changed = false;
      if (m.type === "pick") changed = choose(r.state, m.id);
      else if (m.type === "buy") changed = buy(r.state, m.id);
      else if (m.type === "continue") changed = leaveShop(r.state);
      else if (
        m.type === "bank" &&
        choosing(r.state) &&
        m.stop === r.state.run.log.length
      )
        changed = bank(r.state);
      else if (m.type === "next" && r.state.phase === "won") {
        if (
          r.state.run &&
          (m.stop !== r.state.run.log.length || !offer(r.state, m.id))
        )
          return;
        r.last = now;
        launch(r, true, m.id);
        return;
      } else if (
        m.type === "again" &&
        !choosing(r.state) &&
        ["won", "lost"].includes(r.state.phase)
      ) {
        r.last = now;
        launch(r);
        return;
      }
      if (changed) {
        r.last = now;
        for (const k of r.seats.values()) k.input = blank();
        frame(r);
      }
    });
  });
  let last = performance.now(),
    acc = 0,
    display = 0;
  const scheduler = setInterval(() => {
    const n = performance.now(),
      now = Date.now();
    acc += Math.min(0.15, (n - last) / 1000);
    last = n;
    display += 1;
    const paint = display % 3 === 0;
    while (acc >= 1 / 60) {
      acc -= 1 / 60;
      for (const r of rooms.values()) {
        const s = r.state;
        if (!s || !["play", "boarding"].includes(s.phase)) continue;
        const inputs = {};
        for (const c of r.seats.values())
          inputs[c.slot] = now - c.inputTime < 420 ? c.input : {};
        const old = s.phase;
        tickCrew(s, inputs, 1 / 60);
        for (const c of r.seats.values()) {
          c.input.dash = false;
          c.input.skill = false;
        }
        if (old !== s.phase) {
          for (const c of r.seats.values()) c.input = blank();
          frame(r);
        }
      }
    }
    if (paint)
      for (const r of rooms.values())
        if (r.state && ["play", "boarding"].includes(r.state.phase)) frame(r);
  }, 25);
  const heartbeat = setInterval(() => {
    const now = Date.now();
    for (const c of clients) {
      if (
        !c.live ||
        (!c.room && now - c.born > 30000) ||
        (c.room &&
          (now - c.room.last > 8 * 60000 || now - c.room.born > 45 * 60000))
      ) {
        c.sock.terminate();
        continue;
      }
      c.live = false;
      c.sock.ping();
    }
  }, 15000);
  return {
    http: api,
    async stop() {
      clearInterval(scheduler);
      clearInterval(heartbeat);
      for (const c of clients) c.sock.terminate();
      ws.close();
      if (api.listening) await new Promise((ok) => api.close(ok));
    },
  };
}
