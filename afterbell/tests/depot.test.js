import test from "node:test";
import assert from "node:assert/strict";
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
    const a = await connect();
    a.send({ type: "create", role: "courier", line: "exchange" });
    const lobby = await a.until((m) => m.type === "room");
    assert.equal(lobby.you, lobby.host);
    const list = () => fetch(url + "/crews").then((r) => r.json());
    assert.equal((await list())[0].id, lobby.id);
    const rest = [];
    for (let i = 0; i < 3; i++) {
      const p = await connect();
      p.send({ type: "join", id: lobby.id, role: "bellguard" });
      await p.until((m) => m.type === "room");
      rest.push(p);
    }
    assert.equal((await list()).length, 0);
    a.send({ type: "launch" });
    const playing = await a.until((m) => m.type === "frame");
    assert.equal(playing.state.peers.length, 3);
    const b = rest[0],
      was = (await b.until((m) => m.type === "frame")).state;
    b.send({ type: "input", x: 1, z: 0 });
    await b.until((m) => m.type === "frame" && m.state.p.x > was.p.x + 0.24);
    const closed = once(a.ws, "close");
    a.ws.close();
    await closed;
    const next = await b.until((m) => m.type === "room" && m.host === m.you);
    assert.equal(next.id, lobby.id);
    const surviving = await b.until(
      (m) => m.type === "frame" && m.state.peers.length === 2,
    );
    assert.equal(surviving.state.line, "exchange");
  } finally {
    for (const x of clients) x.terminate();
    await d.stop();
  }
});
