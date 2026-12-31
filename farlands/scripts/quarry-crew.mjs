// Two real profiles. No artificial clock, preloaded inventory or public database.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { travelers } from './travelers.mjs';
import { launch } from '../server/app.js';
const home = await mkdtemp(join(tmpdir(), 'quarry-crew-')),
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
import { current } from '../core/threads.js';
import { vale } from '../content/vale.js';
import { trace } from '../core/quarry.js';
const turnOf = (b) => ({
  type: 'quarry',
  op: 'turn',
  id: b.id,
  round: b.round,
  rev: b.rev,
  tile: trace(b).next,
});
function wheel(p, op, seam) {
  return { type: 'quarry', op, id: 'wheel', seam, rev: p.state.me.minerals.rev };
}
async function working(p, id, one = false) {
  await p.wait((s) => s.quarry?.id === id && !s.quarry.until);
  const start = trace(p.state.quarry).lit.length;
  for (let i = 0; i < 48; i++) {
    const b = p.state.quarry;
    if (b.until || (one && trace(b).lit.length > start)) return;
    await p.action(turnOf(b), 'notice');
    await p.wait((s) => s.quarry.rev > b.rev);
  }
  assert.fail('The seam did not open');
}
try {
  await start();
  const [a, b] = await Promise.all([crew.connect(), crew.connect()]);
  const owner = a.cookie,
    friend = b.cookie;
  await a.action({ type: 'quarry', op: 'turn', id: 'dawn', rev: 0, tile: 4 }, 'error');
  await Promise.all(
    [a, b].map(async (p) => {
      await p.go('z', 31.5);
      await p.go('x', -4);
    }),
  );
  await a.wait((s) => s.quarry?.id === 'dawn');
  const stale = turnOf(a.state.quarry);
  await working(a, 'dawn', true);
  await b.wait((s) => s.quarry.team.includes(a.state.number));
  await b.action(stale, 'error');
  await working(b, 'dawn');
  await a.wait((s) => s.me.bag.sunrock === 3);
  assert.equal(b.state.me.bag.sunrock, 3);
  assert.ok(!('minerals' in a.state.others[0]));
  assert.equal(a.state.me.xp.mining, 15);
  await finish();
  await start();
  const p = await crew.connect(owner),
    q = await crew.connect(friend);
  assert.deepEqual(p.state.me.bag, { sunrock: 3 });
  assert.equal(q.state.me.bag.sunrock, 3);
  await p.action(stale, 'error');
  await p.go('x', -9.5);
  await working(p, 'tide');
  await p.go('x', -8);
  await p.go('z', 38.5);
  await working(p, 'gloam');
  await p.go('z', 39.4);
  await p.go('x', -4);
  const first = wheel(p, 'cut', 'dawn');
  await p.action(first, 'notice');
  await p.action(first, 'error');
  for (const seam of ['tide', 'gloam']) await p.action(wheel(p, 'cut', seam), 'notice');
  const set = wheel(p, 'set');
  await p.action(set, 'notice');
  await p.action(set, 'error');
  assert.deepEqual(p.state.me.bag, { sunrock: 1 });
  assert.equal(p.state.me.xp.refining, 57);
  await p.action(
    {
      type: 'dress',
      name: 'Nova',
      look: { ...current(vale, p.state.me), back: 'starwings', hat: 'halo' },
    },
    'notice',
  );
  await q.wait((s) => s.others.some((o) => o.look.back === 'starwings'));
  await finish();
  await start();
  const me = (await crew.connect(owner)).state.me;
  assert.equal(me.look.back, 'starwings');
  assert.equal(me.minerals.wings, true);
  assert.deepEqual(me.bag, { sunrock: 1 });
  assert.equal(me.xp.mining, 58);
  assert.equal(me.look.hat, 'halo');
  const guest = (await crew.connect(friend)).state.me;
  assert.deepEqual(guest.bag, { sunrock: 3 });
  assert.ok(!guest.minerals.wings);
  console.log(
    'Two miners: shared turns, denied stale command, bonus to both; three seams, three cuts and Starfall wings visible to a friend and kept after two cold restarts.',
  );
} finally {
  if (app) await finish();
  await rm(home, { recursive: true, force: true });
}
