// Real harvested currency, one home and a persistent visitor key, two independent profiles.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { travelers } from './travelers.mjs';
import { launch } from '../server/app.js';
const home = await mkdtemp(join(tmpdir(), 'cottage-crew-')),
  file = join(home, 'town.sqlite');
let crew,
  app,
  port = 0;
const start = async () => {
  app = await launch({ file, port });
  port = app.port;
  crew = travelers(app);
};
const finish = async () => {
  for (const p of crew.sessions)
    if (p.ws.readyState === 1) {
      const gone = once(p.ws, 'close');
      p.ws.close();
      await gone;
    }
  await app.close();
  app = null;
};
const plot = (p) => p.state.plots.birch;
const command = (p, op, extra = {}) => ({
  type: 'build',
  id: 'birch',
  op,
  cell: 1,
  part: 'floor',
  turn: 0,
  dye: 'lake',
  revision: p.state.me.ledger.revision,
  rev: plot(p).rev,
  ...extra,
});
try {
  await start();
  const [a, c] = await Promise.all([crew.connect(), crew.connect()]);
  await a.action({ type: 'pick', id: 'brook' }, 'notice');
  await a.go('z', -2);
  await a.action({ type: 'pick', id: 'bend' }, 'notice');
  for (const [revision, key] of ['sunberry', 'dewplum'].entries())
    await a.action(
      { type: 'trade', mode: 'deliver', key, id: 'nell', lot: 1, revision, n: 1 },
      'notice',
    );
  await Promise.all(
    [a, c].map(async (p) => {
      await p.go('z', 2.5);
      await p.go('x', 24);
      await p.go('z', 1.4);
    }),
  );
  await a.action(command(a, 'claim'), 'notice');
  await a.action(command(a, 'raise'), 'notice');
  await c.wait((s) => s.plots.birch.cottage);
  assert.equal(a.state.me.ledger.copper, 3);
  await c.go('z', -2.1);
  await a.go('z', -4.15);
  await c.wait((s) => s.others.length === 0);
  await a.action(command(a, 'spare', { guest: c.state.number }), 'notice');
  await c.wait((s) => s.plots.birch.key && s.others.length === 1);
  const ownerCookie = a.cookie,
    visitor = c.cookie;
  await finish();
  await start();
  const owner = await crew.connect(ownerCookie),
    guest = await crew.connect(visitor);
  assert.equal(plot(guest).key, true);
  assert.equal(plot(guest).mine, false);
  assert.equal(plot(guest).holder, undefined);
  assert.ok(!JSON.stringify(guest.state).includes(ownerCookie.split('=')[1]));
  await guest.go('z', -4.1);
  const id = `work:birch:${plot(guest).rev}:quilt`;
  await guest.use(id, 'sleep');
  await owner.action({ type: 'use', action: 'sleep', id }, 'error');
  await guest.wait((s) => !s.activity && s.me.stats.sleep > 98, 15000);
  await owner.action(command(owner, 'spare', { guest: 0 }), 'error');
  await guest.action({ ...command(owner, 'lower'), revision: 0 }, 'error');
  await guest.go('z', -2.2);
  await owner.action(command(owner, 'spare', { guest: 0 }), 'notice');
  await guest.wait((s) => !s.plots.birch.key && s.others.length === 0);
  await owner.go('z', 1.5);
  await guest.go('z', 1.3);
  await owner.action(command(owner, 'lower'), 'notice');
  assert.equal(owner.state.me.kit.cottage, 1);
  await owner.action(command(owner, 'raise'), 'notice');
  assert.equal(owner.state.me.ledger.copper, 3);
  assert.equal(owner.state.me.xp.construction, 30);
  console.log(
    'Two real profiles: private bedroom, persistent guest key, exclusive full rest, no eviction or ownership transfer, revoke, repack and free rebuild.',
  );
} finally {
  if (app) await finish();
  await rm(home, { recursive: true, force: true });
}
