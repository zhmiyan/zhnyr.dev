// Share a pier and bring real catches back to a restarted valley.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { travelers } from './travelers.mjs';
import { launch } from '../server/app.js';
const home = await mkdtemp(join(tmpdir(), 'pond-crew-')),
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
async function land(p, fish, id = 'reed', ease = false) {
  await p.action({ type: 'cast', id, fish, ease }, 'started');
  const first = p.state.activity;
  for (let stage = 0; stage <= first.pulls; stage++) {
    await p.wait((s) => s.activity?.stage === stage && s.activity.ready);
    await p.action(
      { type: 'reel', ticket: first.ticket, stage },
      stage === first.pulls ? 'notice' : 'started',
    );
  }
  assert.ok(p.state.me.angles[fish].count > 0);
}
try {
  await start();
  const [a, b] = await Promise.all([crew.connect(), crew.connect()]);
  for (const p of [a, b]) await p.action({ type: 'cast', id: 'reed', fish: 'sprat' }, 'error');
  await Promise.all(
    [a, b].map(async (p, i) => {
      await p.go('z', 4.45 + i * 1.12);
      await p.go('x', -13.4);
    }),
  );
  await b.action({ type: 'cast', id: 'reed', fish: 'sprat', ease: true }, 'started');
  await a.wait((s) => s.others[0]?.activity?.action === 'fish');
  assert.deepEqual(Object.keys(a.state.others[0].activity).sort(), ['action', 'id', 'ready']);
  await b.action({ type: 'cancel' }, 'cancelled');
  await Promise.all([land(a, 'sprat'), land(b, 'sprat', 'reed', true)]);
  assert.equal(a.state.me.angles.sprat.count, 1);
  assert.equal(b.state.me.angles.sprat.count, 1);
  assert.ok(!('angles' in a.state.others[0]));
  await land(a, 'sprat');
  await land(a, 'trout');
  await land(a, 'trout');
  await a.go('x', -9.8);
  await a.go('z', 15.65);
  await a.go('x', -20);
  await a.go('z', 11.5);
  await land(a, 'perch', 'lily');
  await land(a, 'koi', 'lily');
  const { current } = await import('../core/threads.js');
  const { vale } = await import('../content/vale.js');
  const look = { ...current(vale, a.state.me), hat: 'angler', back: 'fin' };
  await a.action({ type: 'dress', name: 'Brook', look, slot: 2 }, 'notice');
  await b.wait((s) => s.others[0]?.look.back === 'fin');
  const journal = a.state.me.angles,
    alice = a.cookie,
    bee = b.cookie;
  assert.equal(Object.keys(journal).length, 4);
  await b.action({ type: 'cast', id: 'reed', fish: 'sprat' }, 'started');
  await finish();
  await start();
  const aa = await crew.connect(alice),
    bb = await crew.connect(bee);
  assert.equal(bb.state.activity, null);
  assert.equal(bb.state.me.xp.fishing, 15);
  assert.equal(bb.state.me.bag.sprat, 1);
  assert.deepEqual(aa.state.me.angles, journal);
  assert.deepEqual(aa.state.me.look, look);
  assert.equal(aa.state.me.styles[2].back, 'fin');
  assert.equal(aa.state.me.bag.koi, 1);
  console.log(
    'Two anglers shared Reed Pier, both hooked fish. Both piers, all four species, multi-pulls, visible outfit, interrupted cast and private bests survived restart.',
  );
} finally {
  if (app) await finish();
  await rm(home, { recursive: true, force: true });
}
