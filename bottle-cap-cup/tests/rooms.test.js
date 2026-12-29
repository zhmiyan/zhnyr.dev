import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import WS from "ws";
import { makeServer } from "../server/app.js";
test(
  "solo stays unlisted; four seats play classic, reopen, beat Captain Boba and rematch",
  { timeout: 52000 },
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
        send: (m) => w.send(JSON.stringify({ version: "1.2.0", ...m })),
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
      const bad = await seat();
      bad.send({ type: "run", layout: 9 });
      await bad.wait((s) => s.error || s.phase);
      assert.match(bad.s.error || "", /Star Run/);
      const hunt = await seat();
      hunt.send({ type: "boss", layout: 9 });
      await hunt.wait((s) => s.phase === "aim");
      assert.equal(hunt.s.raid.hp, 7);
      assert.deepEqual(await directory(), []);
      hunt.w.close();
      const co = await seat();
      co.send({ type: "create", layout: 10 });
      await co.wait((s) => s.phase === "waiting");
      assert.equal((await directory())[0].layout, 10);
      co.w.close();
      for (let i = 0; i < 50 && (await directory()).length; i++)
        await sleep(15);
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
      // Refill the same reopened table and switch the host from classic to a
      // hunt. The next opener is P3 after the two classic starts above.
      const fourth = await seat();
      seats[3] = fourth;
      fourth.send({ type: "join", id: listing.id });
      await fourth.wait((s) => s.phase === "waiting");
      a.send({ type: "pick", layout: 10 });
      await fourth.wait((s) => s.layout === 10);
      a.send({ type: "start" });
      for (const [i, angle] of [18, -18, 0, 19, -19].entries()) {
        const n = (i + 2) % 4,
          p = seats[n];
        const s = await p.wait((s) => s.phase === "aim" && s.raid?.shots === i);
        assert.equal(s.active, n);
        const rad = (angle * Math.PI) / 180;
        p.send({
          type: "flick",
          turn: s.turn,
          skill: i === 2 ? "burst" : "plain",
          x: Math.sin(rad) * 0.86,
          y: -Math.cos(rad) * 0.86,
        });
      }
      for (const p of seats) {
        const v = await p.wait((s) => s.phase === "result");
        assert.deepEqual(v.winners, [0, 1, 2, 3]);
        assert.equal(v.raid.hp, 0);
        assert.deepEqual(v.scores, [4, 2, 3, 2]);
      }
      for (const p of seats) p.send({ type: "again" });
      await fourth.wait((s) => s.phase === "aim" && s.layout === 11);
      assert.equal(fourth.s.active, 3);
      for (const p of seats) p.w.close();
      for (let i = 0; i < 40 && (await directory()).length; i++)
        await sleep(15);
      assert.deepEqual(await directory(), []);
    } finally {
      for (const w of clients) w.terminate();
      await game.stop();
    }
  },
);
