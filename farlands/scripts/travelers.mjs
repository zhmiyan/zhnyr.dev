import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { speed } from '../world/terrain.js';
import { setTimeout as sleep } from 'node:timers/promises';
export function travelers(app, protocol = 10) {
  const origin = app ? `http://127.0.0.1:${app.port}` : 'https://zhnyr.dev';
  const prefix = app ? origin + '/farlands/' : 'http://127.0.0.1/farlands/';
  const sessions = [];
  async function connect(existing) {
    const res = await fetch(prefix + 'session', {
      method: 'POST',
      headers: { origin, cookie: existing || '' },
    });
    assert.ok(res.ok);
    const cookie = res.headers.get('set-cookie').split(';')[0];
    const ws = new WebSocket(prefix.replace('http:', 'ws:') + 'socket', {
      origin,
      headers: { cookie },
    });
    const p = { ws, cookie, events: [], seq: 0 };
    sessions.push(p);
    ws.on('message', (data) => {
      const msg = JSON.parse(data);
      if (msg.type === 'state') p.state = msg;
      else p.events.push(msg);
    });
    p.wait = async (predicate, ms = 10000) => {
      const start = Date.now();
      while (!p.state || !predicate(p.state)) {
        if (Date.now() - start > ms)
          throw Error(
            `Timed out at ${JSON.stringify(p.state?.me.pos)}: ${JSON.stringify(p.events.at(-1))}`,
          );
        await sleep(20);
      }
      return p.state;
    };
    p.send = (msg) => ws.send(JSON.stringify(msg));
    p.action = async (msg, type) => {
      const prev = p.events.length;
      p.send(msg);
      await p.wait(() => p.events.length > prev);
      assert.equal(p.events.at(-1).type, type, JSON.stringify(p.events.at(-1)));
    };
    p.use = (id, action, more = {}) =>
      p.action({ type: 'use', id, action, ...more }, action === 'drink' ? 'notice' : 'started');
    p.go = async (axis, target) => {
      const start = p.state.me.pos[axis],
        sign = Math.sign(target - start);
      let left = Math.round((Math.abs(target - start) / speed) * 1000);
      while (left > 0) {
        const ms = Math.min(left, 80);
        left -= ms;
        await sleep(ms + 2);
        p.send({
          type: 'walk',
          seq: ++p.seq,
          spans: [[axis === 'x' ? sign : 0, axis === 'z' ? sign : 0, ms]],
          stop: !left,
        });
      }
      await p.wait((s) => s.ack === p.seq && !s.moving);
      assert.ok(Math.abs(p.state.me.pos[axis] - target) < 0.15, JSON.stringify(p.state.me.pos));
    };
    await p.wait((s) => s.protocol === protocol);
    return p;
  }
  return { connect, sessions };
}
