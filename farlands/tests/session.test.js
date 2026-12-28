import { test } from 'node:test';
import pkg from '../package.json' with { type: 'json' };
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import * as server from '../server/app.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function pair(t) {
  assert.ok(server.launch, 'no server connection');
  const app = await server.launch({ port: 0, file: ':memory:' });
  t.after(() => app.close());
  const base = `http://127.0.0.1:${app.port}/farlands/`,
    origin = new URL(base).origin;
  async function join(previous) {
    const post = await fetch(base + 'session', {
      method: 'POST',
      headers: { origin, cookie: previous || '' },
    });
    const cookie = post.headers.get('set-cookie')?.split(';')[0] || previous;
    assert.ok(cookie);
    const messages = [];
    const ws = new WebSocket(base.replace('http', 'ws') + 'socket', {
      headers: { origin, cookie },
    });
    ws.on('message', (raw) => messages.push(JSON.parse(raw)));
    const until = async (fn) => {
      for (let i = 0; i < 150; i++) {
        const m = messages.find(fn);
        if (m) return m;
        await wait(20);
      }
      throw Error('Timed out; last packet: ' + JSON.stringify(messages.at(-1)));
    };
    const send = (o) => ws.send(JSON.stringify(o));
    return { messages, cookie, ws, until, send };
  }
  return { base, join };
}

test('two real clients: one shared bush, authoritative grants, saved bag, refusal of concurrent tab', async (t) => {
  const { join, base } = await pair(t);
  const health = await (await fetch(base + 'health')).json();
  assert.equal(health.version, pkg.version);
  assert.equal(
    (
      await fetch(base + 'session', {
        method: 'POST',
        headers: { origin: 'https://wrong.invalid' },
      })
    ).status,
    403,
  );
  const a = await join(),
    b = await join();
  await Promise.all([a, b].map((c) => c.until((m) => m.type === 'state' && m.others.length === 1)));
  a.send({ type: 'ping', nonce: 271 });
  await a.until((m) => m.type === 'pong' && m.nonce === 271);
  const twin = await join(a.cookie);
  await twin.until((m) => m.type === 'busy');
  a.send({ type: 'pick', id: 'gate', xp: 9000 });
  await a.until((m) => m.type === 'error');
  a.messages.length = b.messages.length = 0;
  for (const c of [a, b]) c.send({ type: 'pick', id: 'brook', xp: 9999 });
  const result = await Promise.all(
    [a, b].map((c) => c.until((m) => m.type === 'notice' || m.type === 'error')),
  );
  assert.equal(result.filter((m) => m.type === 'notice').length, 1);
  const [winner, other] = result[0].type === 'notice' ? [a, b] : [b, a];
  const match = (m) => m.type === 'state' && m.delays.brook > m.now;
  const state = await winner.until(match),
    loser = await other.until(match);
  assert.deepEqual(state.me.bag, { sunberry: 1 });
  assert.equal(state.me.xp.gathering, 10);
  assert.deepEqual(loser.me.bag, {});
  assert.ok(!('bag' in loser.others[0]));
  await new Promise((r) => {
    winner.ws.once('close', r);
    winner.ws.close();
  });
  await other.until((m) => match(m) && !m.others.length);
  const back = await join(winner.cookie);
  assert.equal((await back.until(match)).me.bag.sunberry, 1);
  back.send({ type: 'eat', id: 'sunberry' });
  await back.until((m) => m.type === 'state' && !m.me.bag.sunberry && m.me.stats.hunger > 60);
  for (let seq = 1; seq <= 6; seq++) {
    await wait(44);
    back.send({ type: 'walk', seq, spans: [[0, -1, 40]], stop: false });
  }
  await back.until((m) => m.type === 'state' && m.ack === 6 && m.me.pos.z < 5);
  await wait(850);
  const last = back.messages.filter(match).at(-1);
  assert.equal(last.moving, false);
  assert.ok(last.me.pos.z > 1, 'stale movement expires');
  const peerView = await other.until(
    (m) =>
      m.type === 'state' &&
      m.others.some((p) => p.number === last.number && p.pos.z === last.me.pos.z),
  );
  assert.ok(!('ack' in peerView.others[0]));
  back.send({ type: 'walk', seq: 100, spans: [[1, 0, 99]], stop: false });
  await back.until((m) => m.type === 'resync');
  assert.equal(back.messages.filter(match).at(-1).ack, 6);
});
