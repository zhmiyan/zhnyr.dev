import test from "node:test";
import assert from "node:assert/strict";
import { WebSocket } from "ws";
import { once } from "node:events";
import { makeServer } from "../server/app.js";

// An actual HTTP listener and two independent clients, no mocked room events.
test(
  "public rooms: discovery, contested seat, role swap, reopening and cleanup",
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
    const directory = async () => {
      const response = await fetch(base + "/rooms");
      assert.equal(
        response.status,
        200,
        "a visitor can list rooms without an invite",
      );
      assert.match(response.headers.get("cache-control"), /no-store/);
      return (await response.json()).rooms;
    };
    assert.deepEqual(await directory(), []);
    const a = await client(),
      contenders = [await client(), await client()];
    const wait = next(a, (m) => m.phase === "waiting");
    send(a, { type: "create", map: "lantern" });
    const host = await wait;
    const rows = await directory();
    assert.equal(rows.length, 1);
    const [row] = rows;
    assert.ok(row.id);
    assert.match(row.name, /^Till \d+$/);
    assert.deepEqual(row, {
      id: host.id,
      name: host.name,
      map: "lantern",
      players: 1,
      capacity: 2,
    });
    const stale = next(contenders[0], (m) => m.error);
    send(contenders[0], { type: "join", id: row.id });
    assert.match((await stale).error, /refresh/i);
    const decisions = await Promise.all(
      contenders.map((w) => {
        const decision = next(
          w,
          (m) => m.phase === "hide" || typeof m.error === "string",
        );
        send(w, { type: "join", id: row.id, map: row.map });
        return decision;
      }),
    );
    assert.equal(decisions.filter((d) => d.role === "hunter").length, 1);
    assert.equal(decisions.filter((d) => d.error).length, 1);
    const b = contenders[decisions.findIndex((d) => d.role === "hunter")];
    assert.deepEqual(await directory(), [], "full rooms are not advertised");
    const hunt = next(b, (m) => m.phase === "hunt");
    send(a, { type: "choose", id: "B4" });
    send(a, { type: "lock" });
    assert.equal((await hunt).map, "lantern");
    const v = [0, 1.03 + 0.45 / 2 - 1.65, 0.12 - 3.85],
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
    assert.deepEqual(await directory(), [row]);
    const other = contenders.find((w) => w !== b);
    const waiting = next(other, (m) => m.phase === "waiting");
    send(other, { type: "create" });
    await waiting;
    const both = await directory();
    assert.equal(both.length, 2);
    assert.equal(new Set(both.map((r) => r.name)).size, 2);
    const closed = once(a, "close");
    a.close();
    await closed;
    assert.deepEqual(
      (await directory()).map((r) => r.id),
      [both[1].id],
    );
  },
);
