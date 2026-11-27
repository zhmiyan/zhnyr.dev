import test from "node:test";
import assert from "node:assert/strict";
import { WebSocket } from "ws";
import { once } from "node:events";
import { makeServer } from "../server/app.js";

// An actual HTTP listener and two independent clients, no mocked room events.
test(
  "two sockets share a code, play a shift, swap, and release a seat",
  { timeout: 8000 },
  async (t) => {
    assert.equal(typeof makeServer, "function", "game transport exists");
    const game = makeServer({ origin: "http://night.test" });
    game.http.listen(0, "127.0.0.1");
    await once(game.http, "listening");
    const base = `http://127.0.0.1:${game.http.address().port}`;
    t.after(() => game.stop());
    assert.equal((await fetch(base + "/health")).status, 200);
    const client = async () => {
      const w = new WebSocket(base.replace("http:", "ws:") + "/socket", {
        origin: "http://night.test",
      });
      await once(w, "open");
      t.after(() => w.terminate());
      return w;
    };
    const next = (w, ok) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          w.off("message", listen);
          reject(Error("missing expected state"));
        }, 2500);
        function listen(raw) {
          const msg = JSON.parse(raw);
          if (ok(msg)) {
            clearTimeout(timer);
            w.off("message", listen);
            resolve(msg);
          }
        }
        w.on("message", listen);
      });
    const send = (w, m) => w.send(JSON.stringify(m));
    const a = await client(),
      b = await client();
    const wait = next(a, (m) => m.phase === "waiting");
    send(a, { type: "create" });
    const { code } = await wait;
    assert.match(code, /^[A-Z2-9]{8}$/);
    const joined = next(b, (m) => m.phase === "hide");
    send(b, { type: "join", code });
    assert.equal((await joined).role, "hunter");
    const hunt = next(b, (m) => m.phase === "hunt");
    send(a, { type: "choose", id: "B2" });
    send(a, { type: "lock" });
    await hunt;
    const v = [-0.5, 1.03 + 0.53 / 2 - 1.65, -3.7 - 3.85],
      win = next(b, (m) => m.phase === "result");
    send(b, { type: "tag", dir: v.map((n) => n / Math.hypot(...v)) });
    assert.equal((await win).result, "found");
    const swapped = next(b, (m) => m.round === 2);
    send(a, { type: "again" });
    send(b, { type: "again" });
    assert.equal((await swapped).role, "hider");
    const alone = next(a, (m) => m.phase === "waiting");
    b.close();
    assert.equal((await alone).players, 1);
  },
);
