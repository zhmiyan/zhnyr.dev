import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import WS from "ws";
import { makeServer } from "../server/app.js";
test(
  "solo stays unlisted; a public four-seat party starts, plays, rematches, reopens and is cleaned up",
  { timeout: 12000 },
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
        send: (m) => w.send(JSON.stringify(m)),
        get s() {
          return last;
        },
        wait: async (ok) => {
          for (let i = 0; i < 220; i++) {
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
      const a = await seat();
      a.send({ type: "create" });
      await a.wait((s) => s.phase === "waiting");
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
