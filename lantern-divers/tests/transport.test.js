import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import WS from "ws";
import { makeApp } from "../server/app.js";
test(
  "guest session, public crew launch, shared quest/ping, bounded movement, journal privacy and departure",
  { timeout: 10000 },
  async () => {
    assert.equal(typeof makeApp, "function");
    const origin = "http://dive.test",
      app = makeApp({ origin, file: ":memory:", prefix: "/" });
    app.http.listen(0, "127.0.0.1");
    await once(app.http, "listening");
    const base = `http://127.0.0.1:${app.http.address().port}`;
    const all = [];
    const crews = async () =>
      (await (await fetch(base + "/crews")).json()).crews;
    async function player() {
      const res = await fetch(base + "/session", {
        method: "POST",
        headers: { origin },
      });
      assert.equal(res.status, 200);
      const cookie = res.headers.get("set-cookie").split(";")[0];
      assert.match(res.headers.get("set-cookie"), /HttpOnly/i);
      const w = new WS(base.replace("http:", "ws:") + "/socket", {
        origin,
        headers: { Cookie: cookie },
      });
      all.push(w);
      let s = {};
      let motion = false;
      w.on("message", (raw) => {
        const v = JSON.parse(raw);
        if (v.type === "motion") {
          assert.ok(
            !("profile" in v) && !("next" in v),
            "motion contains no journal",
          );
          motion = true;
          s = { ...s, ...v };
        } else s = v;
      });
      await once(w, "open");
      return {
        w,
        get motion() {
          return motion;
        },
        send: (m) => w.send(JSON.stringify(m)),
        until: async (f) => {
          for (let i = 0; i < 120; i++) {
            if (f(s)) return s;
            await wait(15);
          }
          throw Error("Expected game state");
        },
      };
    }
    try {
      assert.deepEqual(await crews(), []);
      const a = await player(),
        b = await player();
      a.send({ type: "create" });
      await a.until((v) => v.phase === "waiting");
      const [pub] = await crews();
      assert.deepEqual(Object.keys(pub).sort(), ["id", "name", "players"]);
      b.send({ type: "join", id: pub.id });
      await b.until((v) => v.crew?.length === 2);
      a.send({ type: "launch" });
      await b.until((v) => v.phase === "dive");
      assert.deepEqual(await crews(), []);
      a.send({ type: "interact" });
      await b.until((v) => !!v.quest);
      b.send({ type: "ping" });
      await a.until((v) => v.beacon?.by === 1);
      b.send({ type: "move", seq: 1, f: 1, s: 0, v: -1, yaw: 0 });
      const st = await a.until((v) => v.crew?.[1]?.pos[1] < -1);
      assert.ok(st.crew[1].pos[2] < 6);
      assert.ok(a.motion, "movement uses a lean shared snapshot");
      assert.ok(!JSON.stringify(st).includes("guest"));
      b.w.close();
      await a.until((v) => v.crew?.length === 1 && v.phase === "dive");
    } finally {
      for (const w of all) w.terminate();
      await app.stop();
    }
  },
);
