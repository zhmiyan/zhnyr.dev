// Two independent browser profiles on a scratch server. No public resource mutations.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { launch } from '../server/app.js';
import { vale } from '../content/vale.js';
import { travelers } from './travelers.mjs';
const dir = await mkdtemp(join(tmpdir(), 'vale-crew-')),
  file = join(dir, 'friends.sqlite');
const book = structuredClone(vale);
book.market.orders.sunberry.target = 1;
let app,
  port = 0,
  crew;
const close = async () => {
  for (const p of crew.sessions)
    if (p.ws.readyState === 1) {
      const gone = once(p.ws, 'close');
      p.ws.close();
      await gone;
    }
  await app.close();
  app = null;
};
try {
  app = await launch({ book, file, port });
  port = app.port;
  crew = travelers(app);
  const [a, b] = await Promise.all([crew.connect(), crew.connect()]);
  const msg = {
    type: 'trade',
    id: 'nell',
    mode: 'deliver',
    key: 'sunberry',
    revision: 0,
    lot: 1,
    n: 1,
  };
  await a.action({ type: 'pick', id: 'brook' }, 'notice');
  await a.action(msg, 'error');
  await Promise.all([a.go('z', -1.5), b.go('z', -3.7)]);
  await b.go('x', 5.9);
  await b.action({ type: 'pick', id: 'brook-east' }, 'notice');
  await b.go('x', 0);
  await b.go('z', -2.3);
  for (const p of [a, b]) {
    assert.equal(p.state.me.bag.sunberry, 1);
    assert.equal(p.state.orders.sunberry.left, 1);
    p.events = [];
    p.send(msg);
  }
  await Promise.all(
    [a, b].map((p) => p.wait((s) => p.events.length === 1 && s.orders.sunberry.left === 0)),
  );
  assert.deepEqual([a, b].map((p) => p.events[0].type).sort(), ['error', 'notice']);
  const [winner, other] = a.events[0].type === 'notice' ? [a, b] : [b, a];
  assert.equal(winner.state.me.ledger.copper, 5);
  assert.deepEqual(winner.state.me.bag, {});
  assert.equal(other.state.me.bag.sunberry, 1);
  assert.equal(other.state.me.ledger, undefined);
  assert.ok(!('ledger' in other.state.others[0]));
  assert.ok(!('xp' in other.state.others[0]));
  await other.action({ ...msg, mode: 'deposit' }, 'notice');
  await other.action({ ...msg, mode: 'deposit' }, 'error');
  await winner.action({ ...msg, mode: 'buy', key: 'bell', revision: 1 }, 'notice');
  await winner.action({ type: 'equip', slot: 'charm', id: 'bell' }, 'notice');
  await close();
  app = await launch({ book, file, port });
  crew = travelers(app);
  const w = await crew.connect(winner.cookie),
    o = await crew.connect(other.cookie);
  assert.equal(w.state.me.xp.commerce, 10);
  assert.equal(w.state.me.ledger.copper, 0);
  assert.equal(w.state.me.gear.charm, 'bell');
  assert.deepEqual(w.state.me.ledger.bought, ['bell']);
  assert.equal(o.state.me.ledger.banks.vale.sunberry, 1);
  assert.equal(o.state.me.ledger.copper, 0);
  assert.equal(w.state.orders.sunberry.left, 0);
  await o.action({ ...msg, mode: 'withdraw', revision: 1 }, 'notice');
  assert.equal(o.state.me.bag.sunberry, 1);
  console.log(
    'Two sockets, one paid last berry. Losing stock retained; purchase, bank, order and wallet survived a cold restart.',
  );
} finally {
  if (app) await close();
  await rm(dir, { recursive: true, force: true });
}
