// Real harvested currency, one contested street lot, two independent profiles.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { travelers } from './travelers.mjs';
import { launch } from '../server/app.js';
const home = await mkdtemp(join(tmpdir(), 'row-crew-')),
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
  const [a, b] = await Promise.all([crew.connect(), crew.connect()]);
  await a.action({ type: 'pick', id: 'brook' }, 'notice');
  await Promise.all([a.go('z', -1.94), b.go('z', -2.2)]);
  await b.action({ type: 'pick', id: 'bend' }, 'notice');
  for (const [p, key] of [
    [a, 'sunberry'],
    [b, 'dewplum'],
  ])
    await p.action(
      { type: 'trade', id: 'nell', key, n: 1, mode: 'deliver', lot: 1, revision: 0 },
      'notice',
    );
  await Promise.all(
    [a, b].map(async (p) => {
      await p.go('z', 2.5);
      await p.go('x', 23.85);
      await p.go('z', 1.4);
    }),
  );
  for (const p of [a, b]) {
    p.events = [];
    p.send(command(p, 'claim'));
  }
  await Promise.all([a, b].map((p) => p.wait(() => p.events.length === 1 && plot(p).rev === 1)));
  assert.deepEqual([a, b].map((p) => p.events[0].type).sort(), ['error', 'notice']);
  const [owner, guest] = plot(a).mine ? [a, b] : [b, a];
  assert.ok(!plot(guest).mine);
  await owner.action(command(owner, 'place'), 'notice');
  await owner.action(command(owner, 'place', { cell: 0 }), 'notice');
  await owner.action(
    command(owner, 'place', { cell: 0, part: 'window' }),
    owner === a ? 'error' : 'notice',
  );
  if (owner === a) await owner.action(command(owner, 'place', { cell: 0, part: 'wall' }), 'notice');
  await guest.wait(() => plot(guest).rev === 4);
  const part = plot(guest).tiles[0].piece.part;
  const style = () => command(guest, 'style', { cell: 0, part, dye: 'plum', turn: 3 });
  await guest.action(style(), 'error');
  await owner.action(command(owner, 'helper', { guest: guest.state.number }), 'notice');
  await guest.wait(() => plot(guest).helper);
  await guest.action(style(), 'notice');
  await owner.wait(() => plot(owner).tiles[0].piece.turn === 3);
  assert.equal(owner.state.me.ledger.copper, 0);
  assert.ok(!('ledger' in guest.state.others[0]));
  await guest.go('x', 24.8);
  await guest.go('x', 23.6);
  assert.equal(plot(guest).tiles[0].piece.dye, 'plum');
  const id = owner.cookie,
    key = guest.cookie;
  await finish();
  await start();
  const o = await crew.connect(id),
    g = await crew.connect(key);
  assert.ok(plot(o).mine && !plot(g).helper);
  assert.equal(plot(g).tiles[0].piece.turn, 3);
  assert.equal(o.state.me.ledger.copper, 0);
  assert.equal(plot(o).rev, 5);
  await g.action(command(g, 'remove', { cell: 0 }), 'error');
  await o.action(command(o, 'release'), 'notice');
  await g.wait(() => !plot(g).name);
  assert.equal(o.state.me.kit[part], 1);
  console.log(
    'Two real customers, one Birch deed, one payment. Decorator styling crossed x=24 and persisted; helper rights expired. Owner packed land back to vacant.',
  );
} finally {
  if (app) await finish();
  await rm(home, { force: true, recursive: true });
}
