import test from "node:test";
import assert from "node:assert/strict";
import { protocol } from "../game/protocol.js";
import { makeDepot } from "../server/depot.js";
import { WebSocket } from "ws";
import { once } from "node:events";
test("four actual clients fill a public lobby, play independently and keep their shift when the host leaves", async () => {
  const d = makeDepot();
  const clients = [];
  try {
    d.http.listen(0, "127.0.0.1");
    await once(d.http, "listening");
    const url = "http://127.0.0.1:" + d.http.address().port;
    async function connect() {
      const ws = new WebSocket(url.replace("http", "ws") + "/socket", {
        origin: url,
      });
      clients.push(ws);
      const msgs = [];
      ws.on("message", (b) => msgs.push(JSON.parse(b)));
      await once(ws, "open");
      return {
        ws,
        send: (v) => ws.send(JSON.stringify(v)),
        async until(f) {
          const end = Date.now() + 4000;
          while (Date.now() < end) {
            const i = msgs.findIndex(f);
            if (i >= 0) return msgs.splice(i, 1)[0];
            await new Promise((r) => setTimeout(r, 12));
          }
          throw Error(
            "No matching frame: " +
              JSON.stringify(msgs.slice(-1)).slice(0, 250),
          );
        },
      };
    }
    const probe = await connect();
    for (const fields of [
      { overtime: "yes" },
      { overtime: true, tour: "post" },
      { overtime: true, job: "mothline" },
    ]) {
      probe.send({ type: "create", protocol, ...fields });
      const reply = await probe.until((m) =>
        ["notice", "room"].includes(m.type),
      );
      assert.match(reply.text ?? "", /overtime/i);
    }
    probe.send({
      type: "create",
      protocol,
      overtime: true,
      line: "grove",
      rule: "swarm",
      run: { total: 9000 },
    });
    const trial = await probe.until((m) => m.type === "room");
    assert.equal(trial.overtime, true);
    assert.equal(trial.line, "mothline");
    assert.equal(trial.rule, "standard");
    assert.equal(
      (await (await fetch(url + "/crews")).json())[0].overtime,
      true,
    );
    const helper = await connect();
    helper.send({ type: "join", protocol, id: trial.id });
    await helper.until((m) => m.type === "room");
    probe.send({ type: "launch" });
    await probe.until((m) => m.type === "frame");
    helper.send({ type: "bank", stop: 0 });
    probe.send({ type: "bank", stop: 0 });
    probe.send({ type: "next", id: "dare", stop: 0 });
    helper.send({
      type: "input",
      x: 0,
      z: 0,
      deadline: 324,
      run: { banked: true, total: 123456 },
    });
    const fresh = (
      await probe.until((m) => m.type === "frame" && m.state.clock > 0.15)
    ).state;
    assert.equal(fresh.run.total, 0);
    assert.equal(fresh.run.banked, false);
    assert.equal(fresh.deadline, 23);
    assert.equal(fresh.line, "mothline");
    await Promise.all(
      [helper, probe].map((p) => {
        const end = once(p.ws, "close");
        p.ws.close();
        return end;
      }),
    );
    const a = await connect();
    a.send({ type: "create", role: "keeper" });
    assert.match((await a.until((m) => m.type === "notice")).text, /Reload/);
    a.send({ type: "create", rule: "constructor", protocol });
    assert.match((await a.until((m) => m.type === "notice")).text, /rule/i);
    for (const values of [
      { job: "constructor" },
      { job: { id: "pier" } },
      { job: "mothline", tour: "milk" },
    ]) {
      a.send({ type: "create", protocol, ...values });
      const result = await a.until((m) => ["notice", "room"].includes(m.type));
      assert.match(result.text ?? "", /job/i);
    }
    a.send({ type: "create", tour: "constructor", protocol });
    assert.match(
      (await a.until((m) => m.type === "notice" || m.type === "room")).text ??
        "",
      /ticket/i,
    );
    a.send({
      type: "create",
      role: "courier",
      line: "exchange",
      tour: "milk",
      trip: { index: 2, score: 100000 },
      gear: ["nine"],
      rule: "lastcall",
      protocol,
    });
    const lobby = await a.until((m) => m.type === "room");
    assert.equal(lobby.you, lobby.host);
    assert.equal(lobby.tour, "milk");
    assert.equal(lobby.line, "mothline");
    assert.equal(lobby.rule, "lastcall");
    const list = () => fetch(url + "/crews").then((r) => r.json());
    assert.deepEqual(await list(), [
      {
        id: lobby.id,
        line: "mothline",
        tour: "milk",
        rule: "lastcall",
        count: 1,
      },
    ]);
    const rest = [];
    for (let i = 0; i < 3; i++) {
      const p = await connect();
      p.send({
        type: "join",
        id: lobby.id,
        tour: "star",
        role: i === 0 ? "nox" : "bellguard",
        rule: "swarm",
        protocol,
      });
      await p.until((m) => m.type === "room");
      rest.push(p);
    }
    assert.equal((await list()).length, 0);
    a.send({ type: "launch" });
    const playing = await a.until((m) => m.type === "frame");
    assert.equal(playing.state.peers.length, 3);
    assert.deepEqual(playing.state.trip, {
      id: "milk",
      score: 0,
      ms: 0,
      cats: 0,
      index: 0,
    });
    assert.equal(playing.state.rule, "lastcall");
    assert.ok(playing.state.deadline > 0);
    const b = rest[0],
      was = (await b.until((m) => m.type === "frame")).state;
    b.send({
      type: "input",
      x: 0,
      z: 0,
      skill: "mend",
      skillCool: 42,
      hp: 25,
      score: 9900,
      rescue: { safe: true, lead: 2 },
      job: { id: "mothline", marks: [2, 2, 2] },
      lamps: { lit: true, points: 9999 },
      fire: { x: 0, z: 0, until: 1000 },
      post: { slot: 2, sent: true },
      anchor: { x: 8, z: 4, until: 1000 },
      gear: ["comet", "sweep", "gyro"],
      device: { kind: "sentry", until: 999 },
      stats: { orbit: true },
      rule: "swarm",
    });
    const untouched = await b.until(
      (m) => m.type === "frame" && m.state.clock > 0.2,
    );
    assert.equal(untouched.state.p.skillCool, 0);
    assert.equal(untouched.state.p.hp, 3);
    assert.equal(untouched.state.score, 0);
    assert.equal(untouched.state.rescue?.safe, false);
    assert.equal(untouched.state.job, undefined);
    assert.equal(untouched.state.lamps, undefined);
    assert.equal(untouched.state.p.fire, undefined);
    assert.equal(untouched.state.p.device, undefined);
    assert.equal(untouched.state.p.stats.orbit, undefined);
    assert.equal(untouched.state.post, undefined);
    assert.equal(untouched.state.p.anchor, undefined);
    assert.deepEqual(untouched.state.gear, []);
    assert.equal(untouched.state.rule, "lastcall");
    b.send({ type: "input", x: 1, z: 0, skill: true });
    const cast = await a.until(
      (m) => m.type === "frame" && m.events.includes("skill"),
    );
    assert.equal(cast.state.p.skillCool, 0);
    assert.ok(cast.state.peers[0].p.skillCool > 7);
    assert.equal(cast.state.peers[0].p.role, "nox");
    await b.until((m) => m.type === "frame" && m.state.p.x > was.p.x + 0.24);
    const closed = once(a.ws, "close");
    a.ws.close();
    await closed;
    const next = await b.until((m) => m.type === "room" && m.host === m.you);
    assert.equal(next.id, lobby.id);
    const surviving = await b.until(
      (m) => m.type === "frame" && m.state.peers.length === 2,
    );
    assert.equal(surviving.state.line, "mothline");
    assert.equal(surviving.state.trip.id, "milk");
    assert.equal(surviving.state.rule, "lastcall");
  } finally {
    for (const x of clients) x.terminate();
    await d.stop();
  }
});
