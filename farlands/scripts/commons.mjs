// Two independent profiles over the real socket protocol. Loopback only unless explicitly run on the origin.
import { WebSocket } from 'ws';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { launch } from '../server/app.js';
import { speed } from '../world/terrain.js';
import { current } from '../core/threads.js';
import { vale } from '../content/vale.js';
import { setTimeout as sleep } from 'node:timers/promises';
const app = process.env.ORIGIN ? null : await launch({ port: 0, file: ':memory:' });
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
  await p.wait((s) => s.protocol === 4);
  return p;
}
try {
  const [a, b] = await Promise.all([connect(), connect()]);
  const peer = (s) => s.others.find((p) => p.number === a.state.number);
  await b.wait(peer);
  assert.ok(Math.abs(a.state.skyTime - b.state.skyTime) < 500);
  await a.wait((s) => !s.delays.brook, 38000);
  await a.action({ type: 'pick', id: 'brook' }, 'notice');
  await Promise.all([a.go('z', -12.25), b.go('z', -14.3)]);
  await a.go('x', -5.2);
  await a.wait((s) => !s.delays.stones, 38000);
  await a.action({ type: 'pick', id: 'stones' }, 'notice');
  await a.go('x', -1.2);
  await a.go('z', -14.4);
  assert.equal(a.state.me.bag.sunberry, 2);
  const recipe = { recipe: 'roast', count: 2 };
  await a.use('common', 'cook', recipe);
  await b.use('common', 'rest');
  await b.wait((s) => peer(s)?.activity?.action === 'cook');
  assert.deepEqual(Object.keys(peer(b.state).activity).sort(), ['action', 'id']);
  await a.action({ type: 'cancel' }, 'cancelled');
  assert.equal(a.state.me.bag.sunberry, 2);
  await a.use('common', 'cook', recipe);
  await a.wait((s) => !s.activity && s.me.bag.roast === 2);
  assert.equal(a.state.me.bag.sunberry, undefined);
  assert.equal(a.state.me.xp.cooking, 20);
  await b.wait((s) => !s.activity && s.me.stats.sleep > 65);
  assert.deepEqual(b.state.me.bag, {});
  console.log(
    'two profiles · same clock, shared fire, canceled batch costs nothing, two cooked servings for one player, other rests',
  );
  await Promise.all(
    [a, b].map(async (p) => {
      await p.go('z', -16.1);
      await p.go('x', -7);
      await p.go('z', -21.2);
      await p.go('x', -5.1);
    }),
  );
  await a.use('iris', 'sleep');
  await b.action({ type: 'use', id: 'iris', action: 'sleep' }, 'error');
  assert.match(b.events.at(-1).message, /occupied/);
  const gone = once(a.ws, 'close');
  a.ws.close();
  await gone;
  await b.wait((s) => !peer(s));
  await b.use('iris', 'sleep');
  const c = await connect(a.cookie);
  assert.equal(c.state.me.bag.roast, 2);
  assert.equal(c.state.me.xp.cooking, 20);
  assert.equal(c.state.activity, null);
  await b.wait((s) => !s.activity && s.me.stats.sleep > 99);
  const look = { ...current(vale, c.state.me), coat: 'rose', hat: 'ears', cut: 'sailor' };
  const who = (s) => s.others.find((p) => p.number === c.state.number);
  await c.action({ type: 'dress', name: 'Lark', look, slot: 1 }, 'notice');
  await b.wait((s) => who(s)?.look.hat === 'ears');
  assert.equal(who(b.state).name, 'Lark');
  assert.ok(!('styles' in who(b.state)));
  await c.action({ type: 'emote', id: 'wave' }, 'notice');
  await b.wait((s) => who(s)?.gesture?.id === 'wave');
  await c.action({ type: 'stopGesture' }, 'notice');
  if (Math.hypot(c.state.me.pos.x - b.state.me.pos.x, c.state.me.pos.z - b.state.me.pos.z) < 0.85)
    await c.go('x', -6.95);
  await c.action({ type: 'invite', number: b.state.number }, 'notice');
  await b.wait((s) => s.invite?.incoming);
  assert.equal(b.state.gesture, null);
  await b.action({ type: 'accept', ticket: b.state.invite.ticket }, 'notice');
  await c.wait((s) => s.gesture?.id === 'duet');
  assert.equal(c.state.gesture.start, b.state.gesture.start);
  const stopped = once(c.ws, 'close');
  c.ws.close();
  await stopped;
  await b.wait((s) => !s.gesture && !who(s));
  const d = await connect(c.cookie);
  assert.equal(d.state.me.styles[1].hat, 'ears');
  assert.deepEqual(d.state.me.look, look);
  assert.equal(d.state.me.bag.roast, 2);
  assert.equal(d.state.gesture, null);
  console.log(
    'public outfit + wave, private invitation, shared beat, disconnect, outfit and food restored',
  );
  console.log(
    'exclusive bed → occupant disconnect → other guest sleeps; prior cook reconnects with exact inventory and XP',
  );
} finally {
  for (const p of sessions) p.ws.close();
  if (app) await app.close();
}
