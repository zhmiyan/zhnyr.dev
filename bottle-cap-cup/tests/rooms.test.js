import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import WS from "ws";
import { makeServer } from "../server/app.js";
test(
  "solo stays unlisted; a public four-seat party starts, plays, rematches, reopens and is cleaned up",
  { timeout: 32000 },
  async () => {
    assert.equal(typeof makeServer, "function");
    const origin = "http://cap.test";
    const game = await makeServer({ origin });
    game.http.listen(0, "127.0.0.1");
    await once(game.http, "listening");
    const base = `http://127.0.0.1:${game.http.address().port}`;
    const clients = [];
    const directory = async () => {
      const res = await fetch(base + "/tables");
      assert.equal(res.headers.get("cache-control"), "no-store");
      return (await res.json()).tables;
    };
    async function seat() {
      const w = new WS(base.replace("http:", "ws:") + "/socket", { origin });
      clients.push(w);
      let last = {};
      w.on("message", (raw) => (last = JSON.parse(raw)));
      await once(w, "open");
      return {
        w,
        send: (m) => w.send(JSON.stringify({ version: "1.1.0", ...m })),
        get s() {
          return last;
        },
        wait: async (ok) => {
          for (let i = 0; i < 600; i++) {
            if (ok(last)) return last;
            await sleep(10);
          }
          throw Error("missing expected seat update");
        },
      };
    }
    try {
      assert.equal((await fetch(base + "/health")).status, 200);
      const solo = await seat();
      solo.send({ type: "solo" });
      await solo.wait((s) => s.phase === "aim");
      assert.deepEqual(await directory(), []);
      solo.send({ type: "flick", turn: solo.s.turn, x: 0, y: -0.72 });
      await solo.wait((s) => s.phase === "result");
      assert.deepEqual(solo.s.winners, [0]);
      // Legacy clients can still practice. Versioned players can travel,
      // replay or board the next departure without publishing a private seat.
      const run = await seat();
      run.send({ type: "run", layout: 0 });
      await run.wait((s) => !!s.error);
      run.send({ type: "run", layout: 3, foil: -1 });
      await run.wait((s) => s.phase === "aim");
      assert.deepEqual(run.s.foils, [0]);
      assert.deepEqual(await directory(), []);
      run.send({ type: "flick", turn: run.s.turn, x: 0, y: -0.72 });
      await run.wait((s) => s.phase === "result");
      assert.deepEqual(run.s.owners, [0, 0, 0]);
      run.send({ type: "again", retry: true });
      await run.wait((s) => s.phase === "aim");
      assert.equal(run.s.layout, 3);
      run.send({ type: "flick", turn: run.s.turn, x: 0, y: -0.72 });
      await run.wait((s) => s.phase === "result");
      run.send({ type: "again" });
      await run.wait((s) => s.phase === "aim");
      assert.equal(run.s.layout, 4);
      assert.deepEqual(run.s.owners, [-1, -1, -1]);
      run.w.close();
      // An already open 1.0 tab cannot render a star table.
      const stale = await seat();
      stale.w.send(JSON.stringify({ type: "create" }));
      await stale.wait((s) => !!s.error || s.phase === "waiting");
      assert.match(stale.s.error || "", /reload/i);
      assert.deepEqual(await directory(), []);
      const a = await seat();
      a.send({ type: "create", foil: 1 });
      await a.wait((s) => s.phase === "waiting");
      a.send({ type: "pick", layout: 8 });
      await a.wait((s) => s.layout === 8);
      assert.equal((await directory())[0].layout, 8);
      assert.deepEqual(a.s.foils, [1]);
      const [listing] = await directory();
      assert.equal(listing.open, 3);
      const seats = [a];
      for (let i = 1; i < 4; i++) {
        const p = await seat();
        p.send({ type: "join", id: listing.id });
        await p.wait((s) => s.phase === "waiting");
        seats.push(p);
      }
      assert.deepEqual(await directory(), []);
      const late = await seat();
      late.send({ type: "join", id: listing.id });
      await late.wait((s) => !!s.error);
      seats[1].send({ type: "pick", layout: 4 });
      await seats[1].wait((s) => !!s.error);
      assert.deepEqual(await directory(), []);
      assert.equal(a.s.layout, 8);
      a.send({ type: "pick", layout: 0 });
      await seats[1].wait((s) => s.layout === 0);
      seats[1].send({ type: "start" });
      await seats[1].wait((s) => !!s.error);
      a.send({ type: "start" });
      await a.wait((s) => s.phase === "aim");
      for (let i = 0; i < 12; i++) {
        const p = seats[i % 4];
        const s = await p.wait(
          (st) =>
            st.phase === "aim" && st.used.reduce((a, b) => a + b, 0) === i,
        );
        p.send(
          i === 0
            ? { type: "flick", turn: s.turn, x: 0, y: -0.15 }
            : { type: "hold", turn: s.turn },
        );
      }
      await a.wait((s) => s.phase === "result");
      assert.deepEqual(a.s.used, [3, 3, 3, 3]);
      for (const p of seats) p.send({ type: "again" });
      await a.wait((s) => s.phase === "aim");
      assert.equal(a.s.layout, 1);
      assert.equal(a.s.active, 1);
      seats[3].w.close();
      await a.wait((s) => s.phase === "waiting" && s.players === 3);
      assert.equal((await directory())[0].open, 1);
      for (const p of seats.slice(0, 3)) p.w.close();
      for (let i = 0; i < 40 && (await directory()).length; i++)
        await sleep(15);
      assert.deepEqual(await directory(), []);
    } finally {
      for (const w of clients) w.terminate();
      await game.stop();
    }
  },
);
